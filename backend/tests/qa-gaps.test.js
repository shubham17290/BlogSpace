import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { errorHandler } from '../src/middleware/error.middleware.js';
import { createBlogService } from '../src/services/blog.service.js';
import { createFileStorage } from '../src/utils/fileStorage.js';

// Phase 08 QA gap coverage: characterization tests for edge inputs the
// earlier suites did not pin down. Written against the Phase 06/07
// behaviour contract; any failure here is a real bug to fix, not a
// test to bend (except where the contract itself is wrong).

const AUTH = { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' };

describe('production error responses (Phase 09)', () => {
  test('500s are generic in production — internal details never leak', () => {
    const res = {
      headersSent: false,
      statusCode: null,
      body: null,
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.body = payload; return this; },
    };
    const req = { app: { locals: { nodeEnv: 'production' } } };
    errorHandler(new Error('postgres connection string leaked here'), req, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { success: false, message: 'Internal Server Error' });
  });
});

describe('QA gap cases (Phase 08)', () => {
  let server;
  let base;
  let blogService;
  let tempDir;

  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'blogspace-qagaps-'));
    blogService = createBlogService(createFileStorage(join(tempDir, 'data.json')));
    const app = createApp({
      blogService,
      frontendOrigins: ['http://localhost:5173'],
      nodeEnv: 'test',
      authVerifier: async (token) => {
        if (token !== 'test-token') {
          const err = new Error('Invalid or expired token');
          err.statusCode = 401;
          throw err;
        }
        return { id: 'user-1', email: 'ada@example.com', name: 'Ada Lovelace' };
      },
    });
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    server.close();
    await rm(tempDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await blogService.reset();
  });

  async function postBlog(payload) {
    const res = await fetch(`${base}/api/blogs`, {
      method: 'POST',
      headers: AUTH,
      body: JSON.stringify(payload),
    });
    return { res, body: await res.json() };
  }

  const VALID = { title: 'Gap Post', content: 'Body text', category: 'Programming' };

  test('POST with no JSON body at all is a 400 envelope, not a crash', async () => {
    const res = await fetch(`${base}/api/blogs`, {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token' },
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /title/);
  });

  test('POST with non-array tags is a 400', async () => {
    const { res, body } = await postBlog({ ...VALID, tags: 'not-an-array' });
    assert.equal(res.status, 400);
    assert.match(body.message, /tags must be an array of strings/);
  });

  test('POST with a non-string title is a 400', async () => {
    const { res, body } = await postBlog({ ...VALID, title: 123 });
    assert.equal(res.status, 400);
    assert.equal(body.success, false);
  });

  test('PUT with invalid tags is a 400 and leaves the blog unchanged', async () => {
    const created = (await postBlog(VALID)).body.data;
    const res = await fetch(`${base}/api/blogs/${created.id}`, {
      method: 'PUT',
      headers: AUTH,
      body: JSON.stringify({ tags: [1, 2] }),
    });
    assert.equal(res.status, 400);
    const after = await (await fetch(`${base}/api/blogs/${created.id}`)).json();
    assert.deepEqual(after.data.tags, []);
  });

  test('search and category filters combine (AND semantics)', async () => {
    await postBlog({ title: 'Node Streams Guide', content: 'All about pipes', category: 'Programming' });
    await postBlog({ title: 'Node Design Basics', content: 'All about layout', category: 'Design' });
    await postBlog({ title: 'Python Streams', content: 'All about pipes', category: 'Programming' });

    const both = await (await fetch(`${base}/api/blogs?search=node&category=Programming`)).json();
    assert.deepEqual(both.data.map((b) => b.title), ['Node Streams Guide']);

    const searchOnly = await (await fetch(`${base}/api/blogs?search=streams`)).json();
    assert.deepEqual(
      searchOnly.data.map((b) => b.title).sort(),
      ['Node Streams Guide', 'Python Streams'],
    );
  });

  test('PUT after DELETE is a 404', async () => {
    const created = (await postBlog(VALID)).body.data;
    const del = await fetch(`${base}/api/blogs/${created.id}`, { method: 'DELETE', headers: AUTH });
    assert.equal(del.status, 200);

    const putRes = await fetch(`${base}/api/blogs/${created.id}`, {
      method: 'PUT',
      headers: AUTH,
      body: JSON.stringify({ title: 'Ghost Edit' }),
    });
    assert.equal(putRes.status, 404);
    assert.match((await putRes.json()).message, /Blog not found/);
  });

  test('GET with repeated/unknown query params still returns the list envelope', async () => {
    await postBlog(VALID);
    const res = await fetch(`${base}/api/blogs?bogus=1&search=&category=`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.length, 1);
  });
});
