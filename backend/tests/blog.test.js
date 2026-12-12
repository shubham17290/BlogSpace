import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { createBlogService } from '../src/services/blog.service.js';
import { createFileStorage } from '../src/utils/fileStorage.js';
import { slugify } from '../src/utils/slugify.js';

const SAMPLE = {
  title: 'Learning Express',
  content: 'Express makes routing small Node servers feel obvious.',
  category: 'Programming',
  author: { id: 'user-1', name: 'Ada Lovelace' },
};

function hasStatus(statusCode) {
  return (err) => {
    assert.equal(err.statusCode, statusCode);
    return true;
  };
}

describe('slugify', () => {
  test('lowercases and hyphenates titles', () => {
    assert.equal(slugify('Introduction to Node.js'), 'introduction-to-node-js');
  });

  test('falls back to untitled for empty slugs', () => {
    assert.equal(slugify('!!!'), 'untitled');
  });
});

describe('blog.service (in-memory store, Phase 03)', () => {
  test('create generates id, unique slug, excerpt, cover and timestamps', async () => {
    const service = createBlogService();
    const first = await service.create({ ...SAMPLE });
    const second = await service.create({ ...SAMPLE });

    assert.equal(typeof first.id, 'string');
    assert.ok(first.id.length > 0);
    assert.equal(first.slug, 'learning-express');
    assert.equal(second.slug, 'learning-express-2');
    assert.equal(first.excerpt, SAMPLE.content);
    assert.equal(first.cover, 'https://picsum.photos/seed/learning-express/1200/800');
    assert.deepEqual(first.tags, []);
    assert.deepEqual(first.author, SAMPLE.author);
    assert.equal(first.createdAt, first.updatedAt);
    assert.ok(!Number.isNaN(Date.parse(first.createdAt)));
  });

  test('create rejects missing title, content or category with 400', async () => {
    const service = createBlogService();
    await assert.rejects(service.create({ content: 'x', category: 'Programming' }), hasStatus(400));
    await assert.rejects(service.create({ title: 'x', category: 'Programming' }), hasStatus(400));
    await assert.rejects(service.create({ title: 'x', content: 'y' }), hasStatus(400));
    await assert.rejects(service.create({ title: '  ', content: 'y', category: 'Programming' }), hasStatus(400));
  });

  test('create defaults the author when none is supplied (pre-auth Phase 03)', async () => {
    const service = createBlogService();
    const { author: _author, ...withoutAuthor } = SAMPLE;
    const blog = await service.create(withoutAuthor);
    assert.deepEqual(blog.author, { id: 'anonymous', name: 'Anonymous' });
  });

  test('list supports case-insensitive search and category filtering', async () => {
    const service = createBlogService();
    await service.create({ ...SAMPLE });
    await service.create({
      ...SAMPLE,
      title: 'Designing Forms',
      content: 'Forms should be boring, predictable and kind to typists.',
      category: 'Design',
    });

    assert.equal((await service.list()).length, 2);
    assert.deepEqual((await service.list({ search: 'express' })).map((b) => b.title), ['Learning Express']);
    assert.deepEqual((await service.list({ category: 'design' })).map((b) => b.title), ['Designing Forms']);
    assert.deepEqual(await service.list({ search: 'no-such-text' }), []);
  });

  test('getById returns the blog or throws 404', async () => {
    const service = createBlogService();
    const blog = await service.create({ ...SAMPLE });
    assert.equal((await service.getById(blog.id)).id, blog.id);
    await assert.rejects(service.getById('missing-id'), hasStatus(404));
  });

  test('update preserves untouched fields and ignores immutable ones', async () => {
    const service = createBlogService();
    const blog = await service.create({ ...SAMPLE });

    const updated = await service.update(
      blog.id,
      {
        title: 'Learning Express Deeply',
        author: { id: 'attacker', name: 'Mallory' },
        createdAt: '1970-01-01T00:00:00.000Z',
      },
      blog.author.id,
    );

    assert.equal(updated.title, 'Learning Express Deeply');
    assert.equal(updated.slug, 'learning-express-deeply');
    assert.equal(updated.content, SAMPLE.content);
    assert.equal(updated.category, SAMPLE.category);
    assert.deepEqual(updated.author, SAMPLE.author);
    assert.equal(updated.createdAt, blog.createdAt);
    assert.ok(updated.updatedAt >= blog.createdAt);
  });

  test('update rejects blank provided fields with 400', async () => {
    const service = createBlogService();
    const blog = await service.create({ ...SAMPLE });
    await assert.rejects(service.update(blog.id, { title: '   ' }), hasStatus(400));
    await assert.rejects(service.update(blog.id, { category: '' }), hasStatus(400));
    await assert.rejects(service.update('missing', { title: 'New' }), hasStatus(404));
  });

  test('ownership: a different userId gets 403 on update and remove', async () => {
    const service = createBlogService();
    const blog = await service.create({ ...SAMPLE });

    await assert.rejects(service.update(blog.id, { title: 'Hijacked' }, 'user-2'), hasStatus(403));
    await assert.rejects(service.remove(blog.id, 'user-2'), hasStatus(403));

    // The owner can still update and delete.
    await service.update(blog.id, { title: 'Owner Edit' }, 'user-1');
    await service.remove(blog.id, 'user-1');
    await assert.rejects(service.getById(blog.id), hasStatus(404));
  });

  test('remove deletes only the selected blog', async () => {
    const service = createBlogService();
    const first = await service.create({ ...SAMPLE });
    const second = await service.create({ ...SAMPLE, title: 'Second Post' });

    await service.remove(first.id);

    const remaining = await service.list();
    assert.deepEqual(remaining.map((b) => b.id), [second.id]);
    await assert.rejects(service.remove('missing-id'), hasStatus(404));
  });

  test('returned blogs are copies — mutating them does not corrupt the store', async () => {
    const service = createBlogService();
    const blog = await service.create({ ...SAMPLE });
    blog.title = 'Mutated Outside';
    assert.equal((await service.getById(blog.id)).title, SAMPLE.title);
  });
});

describe('HTTP blog API', () => {
  let server;
  let base;
  let blogService;
  let tempDir;

  before(async () => {
    // Isolated temp-file storage: HTTP tests never touch backend/data/data.json.
    tempDir = await mkdtemp(join(tmpdir(), 'blogspace-http-'));
    blogService = createBlogService(createFileStorage(join(tempDir, 'data.json')));
    const app = createApp({
      blogService,
      frontendOrigins: ['http://localhost:5173'],
      nodeEnv: 'test',
      // Phase 06: mutations require a verified token; this fake verifier
      // maps 'test-token' to SAMPLE's author (user-1).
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

  const AUTH = { Authorization: 'Bearer test-token' };

  async function postBlog(payload) {
    return fetch(`${base}/api/blogs`, {
      method: 'POST',
      headers: { ...AUTH, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  test('POST /api/blogs creates a blog (201 envelope)', async () => {
    const res = await postBlog(SAMPLE);
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.message, 'Blog created successfully');
    assert.equal(body.data.slug, 'learning-express');
    assert.deepEqual(body.data.author, SAMPLE.author);
  });

  test('POST /api/blogs rejects missing/blank required fields (400)', async () => {
    const missing = await (await postBlog({ content: 'Body', category: 'Programming' })).json();
    assert.equal(missing.success, false);
    assert.match(missing.message, /title/);

    const blankRes = await postBlog({ title: 'T', content: '   ', category: 'Programming' });
    assert.equal(blankRes.status, 400);
    const blank = await blankRes.json();
    assert.equal(blank.success, false);
    assert.match(blank.message, /content/);
  });

  test('GET /api/blogs lists blogs with search and category query filters', async () => {
    assert.deepEqual((await (await fetch(`${base}/api/blogs`)).json()).data, []);

    await postBlog(SAMPLE);
    await postBlog({
      ...SAMPLE,
      title: 'Designing Forms',
      content: 'Forms should be boring, predictable and kind to typists.',
      category: 'Design',
    });

    const all = await (await fetch(`${base}/api/blogs`)).json();
    assert.equal(all.data.length, 2);

    const searched = await (await fetch(`${base}/api/blogs?search=express`)).json();
    assert.deepEqual(searched.data.map((b) => b.title), ['Learning Express']);

    const filtered = await (await fetch(`${base}/api/blogs?category=Design`)).json();
    assert.deepEqual(filtered.data.map((b) => b.title), ['Designing Forms']);
  });

  test('GET /api/blogs/:id returns one blog or a 404 envelope', async () => {
    const created = (await (await postBlog(SAMPLE)).json()).data;

    const res = await fetch(`${base}/api/blogs/${created.id}`);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).data.id, created.id);

    const missingRes = await fetch(`${base}/api/blogs/no-such-id`);
    assert.equal(missingRes.status, 404);
    const missing = await missingRes.json();
    assert.equal(missing.success, false);
    assert.match(missing.message, /Blog not found/);
  });

  test('PUT /api/blogs/:id updates provided fields and preserves the rest', async () => {
    const created = (await (await postBlog(SAMPLE)).json()).data;

    const res = await fetch(`${base}/api/blogs/${created.id}`, {
      method: 'PUT',
      headers: { ...AUTH, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Learning Express Deeply' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.message, 'Blog updated successfully');
    assert.equal(body.data.title, 'Learning Express Deeply');
    assert.equal(body.data.content, SAMPLE.content);
    assert.equal(body.data.createdAt, created.createdAt);
  });

  test('PUT /api/blogs/:id validates input and handles missing blogs', async () => {
    const created = (await (await postBlog(SAMPLE)).json()).data;

    const blankRes = await fetch(`${base}/api/blogs/${created.id}`, {
      method: 'PUT',
      headers: { ...AUTH, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ' }),
    });
    assert.equal(blankRes.status, 400);

    const missingRes = await fetch(`${base}/api/blogs/no-such-id`, {
      method: 'PUT',
      headers: { ...AUTH, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'New Title' }),
    });
    assert.equal(missingRes.status, 404);
  });

  test('DELETE /api/blogs/:id removes only that blog', async () => {
    const created = (await (await postBlog(SAMPLE)).json()).data;
    const other = (await (await postBlog({ ...SAMPLE, title: 'Second Post' })).json()).data;

    const res = await fetch(`${base}/api/blogs/${created.id}`, { method: 'DELETE', headers: AUTH });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.message, 'Blog deleted successfully');
    assert.deepEqual(body.data, { id: created.id });

    assert.equal((await fetch(`${base}/api/blogs/${created.id}`)).status, 404);
    assert.equal((await fetch(`${base}/api/blogs/${other.id}`)).status, 200);

    assert.equal((await fetch(`${base}/api/blogs/no-such-id`, { method: 'DELETE', headers: AUTH })).status, 404);
  });
});
