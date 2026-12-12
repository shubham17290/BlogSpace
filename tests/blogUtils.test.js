import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  formatDate,
  getAuthorName,
  getReadTime,
  isBlogOwner,
  normalizeBlog,
  slugify,
} from '../src/utils/blogUtils.js';
import { seedBlogs } from '../src/data/blogs.js';

describe('slugify', () => {
  test('turns a title into a url slug', () => {
    assert.equal(slugify('Introduction to Node.js'), 'introduction-to-node-js');
  });

  test('collapses punctuation and whitespace', () => {
    assert.equal(slugify('  React in 2026: What I Wish I Knew! '), 'react-in-2026-what-i-wish-i-knew');
  });

  test('falls back for empty titles', () => {
    assert.equal(slugify(''), 'untitled');
    assert.equal(slugify('!!!'), 'untitled');
  });
});

describe('getReadTime', () => {
  test('never returns less than 1 minute', () => {
    assert.equal(getReadTime('hello world'), '1 min read');
    assert.equal(getReadTime(''), '1 min read');
  });

  test('estimates around 200 words per minute', () => {
    assert.equal(getReadTime('word '.repeat(401)), '3 min read');
  });
});

describe('formatDate', () => {
  test('formats an ISO timestamp', () => {
    assert.match(formatDate('2026-11-28T10:00:00.000Z'), /Nov|28/);
  });

  test('returns the raw value when unparseable', () => {
    assert.equal(formatDate('not-a-date'), 'not-a-date');
  });
});

describe('getAuthorName', () => {
  test('reads the name from the spec author object', () => {
    assert.equal(getAuthorName({ author: { id: 'u1', name: 'Aarav Mehta' } }), 'Aarav Mehta');
  });

  test('still reads legacy string authors', () => {
    assert.equal(getAuthorName({ author: 'Sara Khan' }), 'Sara Khan');
  });

  test('falls back when author is missing', () => {
    assert.equal(getAuthorName({}), 'Unknown author');
  });
});

describe('isBlogOwner', () => {
  const blog = { author: { id: 'user-1', name: 'Ada' } };

  test('true only for the verified owner id', () => {
    assert.equal(isBlogOwner(blog, { id: 'user-1' }), true);
    assert.equal(isBlogOwner(blog, { id: 'user-2' }), false);
  });

  test('false for signed-out visitors', () => {
    assert.equal(isBlogOwner(blog, null), false);
    assert.equal(isBlogOwner(blog, undefined), false);
  });
});

describe('normalizeBlog', () => {
  test('migrates a legacy Inkwell-shaped blog to the spec shape', () => {
    const legacy = {
      id: 7,
      title: 'Old Story',
      excerpt: 'Short.',
      content: 'Body text.',
      author: 'Aarav Mehta',
      category: 'Development',
      date: '2026-11-28',
      tags: ['craft'],
    };

    const blog = normalizeBlog(legacy);

    assert.equal(blog.id, '7');
    assert.equal(blog.slug, 'old-story');
    assert.deepEqual(blog.author.name, 'Aarav Mehta');
    assert.equal(typeof blog.author.id, 'string');
    assert.match(blog.createdAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.equal(blog.updatedAt, blog.createdAt);
    assert.deepEqual(blog.tags, ['craft']);
  });

  test('keeps spec-shaped blogs intact', () => {
    const specBlog = {
      id: 'abc',
      title: 'New Story',
      slug: 'new-story',
      excerpt: 'Short.',
      content: 'Body.',
      category: 'Technology',
      author: { id: 'u9', name: 'Priya Nair' },
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-02T08:00:00.000Z',
    };

    assert.deepEqual(normalizeBlog(specBlog), {
      ...specBlog,
      cover: 'https://picsum.photos/seed/new-story/1200/800',
      tags: [],
    });
  });

  test('rejects records without a title or content', () => {
    assert.equal(normalizeBlog(null), null);
    assert.equal(normalizeBlog({ content: 'only body' }), null);
    assert.equal(normalizeBlog({ title: 'only title' }), null);
  });
});

describe('seedBlogs', () => {
  test('every seed blog follows the spec §5 shape', () => {
    assert.ok(seedBlogs.length >= 6);
    for (const blog of seedBlogs) {
      assert.equal(typeof blog.id, 'string');
      assert.ok(blog.title && blog.content && blog.excerpt, 'title/content/excerpt required');
      assert.equal(blog.slug, slugify(blog.title));
      assert.equal(typeof blog.author.id, 'string');
      assert.ok(blog.author.name);
      assert.ok(!Number.isNaN(Date.parse(blog.createdAt)), 'createdAt must be ISO');
      assert.ok(!Number.isNaN(Date.parse(blog.updatedAt)), 'updatedAt must be ISO');
    }
  });
});
