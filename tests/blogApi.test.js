import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createBlogApi } from '../src/services/blogApi.js';

function fakeFetch(responder) {
  const calls = [];
  const fetchFn = async (url, options) => {
    calls.push({ url, options });
    return responder(url, options);
  };
  return { calls, fetchFn };
}

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

describe('createBlogApi', () => {
  test('listBlogs builds search/category query and sends no auth header', async () => {
    const { calls, fetchFn } = fakeFetch(async () =>
      jsonResponse(200, { success: true, message: 'ok', data: [{ id: '1' }] }),
    );
    const api = createBlogApi({
      baseUrl: 'http://api.test/api/',
      fetchFn,
      getToken: async () => 'tok123',
    });

    const blogs = await api.listBlogs({ search: 'hello world', category: 'Design' });

    assert.deepEqual(blogs, [{ id: '1' }]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'http://api.test/api/blogs?search=hello+world&category=Design');
    assert.equal(calls[0].options.headers.Authorization, undefined);
  });

  test('listBlogs omits empty filters and the All category', async () => {
    const { calls, fetchFn } = fakeFetch(async () =>
      jsonResponse(200, { success: true, message: 'ok', data: [] }),
    );
    const api = createBlogApi({ baseUrl: 'http://api.test/api', fetchFn, getToken: async () => null });

    await api.listBlogs({ search: '  ', category: 'All' });
    assert.equal(calls[0].url, 'http://api.test/api/blogs');
  });

  test('createBlog sends the Bearer token and unwraps data', async () => {
    const created = { id: 'b1', title: 'Hello', author: { id: 'u1', name: 'Ada' } };
    const { calls, fetchFn } = fakeFetch(async () =>
      jsonResponse(201, { success: true, message: 'Blog created successfully', data: created }),
    );
    const api = createBlogApi({
      baseUrl: 'http://api.test/api',
      fetchFn,
      getToken: async () => 'tok123',
    });

    const result = await api.createBlog({ title: 'Hello', content: 'Body', category: 'Technology' });

    assert.deepEqual(result, created);
    assert.equal(calls[0].options.method, 'POST');
    assert.equal(calls[0].options.headers.Authorization, 'Bearer tok123');
    assert.deepEqual(JSON.parse(calls[0].options.body), {
      title: 'Hello',
      content: 'Body',
      category: 'Technology',
    });
  });

  test('updateBlog and deleteBlog use PUT/DELETE with auth and the encoded id', async () => {
    const { calls, fetchFn } = fakeFetch(async (url, options) =>
      options.method === 'DELETE'
        ? jsonResponse(200, { success: true, message: 'Blog deleted successfully', data: { id: 'a/b' } })
        : jsonResponse(200, { success: true, message: 'ok', data: { id: 'a/b' } }),
    );
    const api = createBlogApi({
      baseUrl: 'http://api.test/api',
      fetchFn,
      getToken: async () => 'tok123',
    });

    await api.updateBlog('a/b', { title: 'New' });
    await api.deleteBlog('a/b');

    assert.equal(calls[0].options.method, 'PUT');
    assert.equal(calls[0].url, 'http://api.test/api/blogs/a%2Fb');
    assert.equal(calls[1].options.method, 'DELETE');
    assert.equal(calls[1].options.headers.Authorization, 'Bearer tok123');
  });

  test('server errors throw with status and the server message', async () => {
    const { fetchFn } = fakeFetch(async () =>
      jsonResponse(404, { success: false, message: 'Blog not found' }),
    );
    const api = createBlogApi({ baseUrl: 'http://api.test/api', fetchFn, getToken: async () => null });

    await assert.rejects(api.getBlog('missing'), (err) => {
      assert.equal(err.status, 404);
      assert.equal(err.message, 'Blog not found');
      return true;
    });
  });

  test('network failures throw a status-0 error with guidance', async () => {
    const { fetchFn } = fakeFetch(async () => {
      throw new TypeError('fetch failed');
    });
    const api = createBlogApi({ baseUrl: 'http://api.test/api', fetchFn, getToken: async () => null });

    await assert.rejects(api.listBlogs(), (err) => {
      assert.equal(err.status, 0);
      assert.match(err.message, /unable to reach/i);
      return true;
    });
  });

  test('a 401 on an authenticated request triggers onUnauthorized (session expiry)', async () => {
    let unauthorizedCalls = 0;
    const { fetchFn } = fakeFetch(async () =>
      jsonResponse(401, { success: false, message: 'Invalid or expired token' }),
    );
    const api = createBlogApi({
      baseUrl: 'http://api.test/api',
      fetchFn,
      getToken: async () => 'expired-token',
      onUnauthorized: async () => {
        unauthorizedCalls += 1;
      },
    });

    await assert.rejects(api.createBlog({ title: 'T', content: 'C', category: 'X' }), (err) => {
      assert.equal(err.status, 401);
      return true;
    });
    assert.equal(unauthorizedCalls, 1);
  });

  test('a 401 on a public request does not trigger onUnauthorized', async () => {
    let unauthorizedCalls = 0;
    const { fetchFn } = fakeFetch(async () =>
      jsonResponse(401, { success: false, message: 'Authentication required' }),
    );
    const api = createBlogApi({
      baseUrl: 'http://api.test/api',
      fetchFn,
      getToken: async () => null,
      onUnauthorized: async () => {
        unauthorizedCalls += 1;
      },
    });

    await assert.rejects(api.listBlogs(), (err) => err.status === 401);
    assert.equal(unauthorizedCalls, 0);
  });
});
