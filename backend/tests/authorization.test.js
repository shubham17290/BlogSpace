import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { createBlogService } from '../src/services/blog.service.js';
import { createFileStorage } from '../src/utils/fileStorage.js';

const USERS_BY_TOKEN = {
  'token-user-1': { id: 'user-1', email: 'ada@example.com', name: 'Ada Lovelace' },
  'token-user-2': { id: 'user-2', email: 'bob@example.com', name: 'Bob Builder' },
};

async function fakeVerifyToken(token) {
  const user = USERS_BY_TOKEN[token];
  if (!user) {
    const err = new Error('Invalid or expired token');
    err.statusCode = 401;
    throw err;
  }
  return user;
}

const SAMPLE = {
  title: 'Protected Post',
  content: 'Owned by user-1 once created.',
  category: 'Programming',
};

async function startApp(authVerifier) {
  const tempDir = await mkdtemp(join(tmpdir(), 'blogspace-authz-'));
  const blogService = createBlogService(createFileStorage(join(tempDir, 'data.json')));
  const app = createApp({
    blogService,
    frontendOrigins: ['http://localhost:5173'],
    nodeEnv: 'test',
    authVerifier,
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    blogService,
    close: async () => {
      server.close();
      await rm(tempDir, { recursive: true, force: true });
    },
  };
}

function authHeaders(token) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

describe('protected blog mutations (Phase 06)', () => {
  let base;
  let blogService;
  let close;

  before(async () => {
    ({ base, blogService, close } = await startApp(fakeVerifyToken));
  });

  after(async () => {
    await close();
  });

  beforeEach(async () => {
    await blogService.reset();
  });

  async function createAsUser1(extra = {}) {
    const res = await fetch(`${base}/api/blogs`, {
      method: 'POST',
      headers: authHeaders('token-user-1'),
      body: JSON.stringify({ ...SAMPLE, ...extra }),
    });
    assert.equal(res.status, 201);
    return (await res.json()).data;
  }

  test('public reads need no token', async () => {
    const blog = await createAsUser1();

    const listRes = await fetch(`${base}/api/blogs`);
    assert.equal(listRes.status, 200);
    assert.equal((await listRes.json()).data.length, 1);

    const oneRes = await fetch(`${base}/api/blogs/${blog.id}`);
    assert.equal(oneRes.status, 200);
    assert.equal((await oneRes.json()).data.id, blog.id);
  });

  test('POST without a token is 401 and creates nothing', async () => {
    const res = await fetch(`${base}/api/blogs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(SAMPLE),
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /authentication required/i);
    assert.deepEqual((await (await fetch(`${base}/api/blogs`)).json()).data, []);
  });

  test('POST with a bogus token is 401', async () => {
    const res = await fetch(`${base}/api/blogs`, {
      method: 'POST',
      headers: authHeaders('not-a-real-token'),
      body: JSON.stringify(SAMPLE),
    });
    assert.equal(res.status, 401);
    assert.equal((await res.json()).success, false);
  });

  test('POST derives author from the verified token and ignores a spoofed body author', async () => {
    const res = await fetch(`${base}/api/blogs`, {
      method: 'POST',
      headers: authHeaders('token-user-1'),
      body: JSON.stringify({
        ...SAMPLE,
        author: { id: 'user-2', name: 'Mallory Spoof' },
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.deepEqual(body.data.author, { id: 'user-1', name: 'Ada Lovelace' });
  });

  test('PUT: owner succeeds, other user gets 403, anonymous gets 401', async () => {
    const blog = await createAsUser1();

    const anonRes = await fetch(`${base}/api/blogs/${blog.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Anon Edit' }),
    });
    assert.equal(anonRes.status, 401);

    const otherRes = await fetch(`${base}/api/blogs/${blog.id}`, {
      method: 'PUT',
      headers: authHeaders('token-user-2'),
      body: JSON.stringify({ title: 'Bob Hijack' }),
    });
    assert.equal(otherRes.status, 403);
    const otherBody = await otherRes.json();
    assert.equal(otherBody.success, false);
    assert.match(otherBody.message, /do not own/i);

    const ownerRes = await fetch(`${base}/api/blogs/${blog.id}`, {
      method: 'PUT',
      headers: authHeaders('token-user-1'),
      body: JSON.stringify({ title: 'Owner Edit' }),
    });
    assert.equal(ownerRes.status, 200);
    assert.equal((await ownerRes.json()).data.title, 'Owner Edit');

    // The hijack attempt never landed.
    const after = await (await fetch(`${base}/api/blogs/${blog.id}`)).json();
    assert.equal(after.data.title, 'Owner Edit');
  });

  test('DELETE: other user gets 403, anonymous gets 401, owner succeeds', async () => {
    const blog = await createAsUser1();

    const anonRes = await fetch(`${base}/api/blogs/${blog.id}`, { method: 'DELETE' });
    assert.equal(anonRes.status, 401);

    const otherRes = await fetch(`${base}/api/blogs/${blog.id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer token-user-2' },
    });
    assert.equal(otherRes.status, 403);

    const ownerRes = await fetch(`${base}/api/blogs/${blog.id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer token-user-1' },
    });
    assert.equal(ownerRes.status, 200);
    assert.equal((await fetch(`${base}/api/blogs/${blog.id}`)).status, 404);
  });
});

describe('protected mutations when auth is unconfigured', () => {
  test('POST returns 503 while public GET still works', async () => {
    const { base, close } = await startApp(null);
    try {
      const postRes = await fetch(`${base}/api/blogs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer anything' },
        body: JSON.stringify(SAMPLE),
      });
      assert.equal(postRes.status, 503);
      assert.match((await postRes.json()).message, /not configured/i);

      const getRes = await fetch(`${base}/api/blogs`);
      assert.equal(getRes.status, 200);
      assert.deepEqual((await getRes.json()).data, []);
    } finally {
      await close();
    }
  });
});
