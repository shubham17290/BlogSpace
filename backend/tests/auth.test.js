import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, afterEach, before, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { createRequireAuth, extractBearerToken } from '../src/middleware/auth.middleware.js';
import { createBlogService } from '../src/services/blog.service.js';
import { mapAuthUser, verifySupabaseToken } from '../src/config/supabase.js';
import { createFileStorage } from '../src/utils/fileStorage.js';

const FAKE_USER = {
  id: 'auth0-1234',
  email: 'ada@example.com',
  user_metadata: { full_name: 'Ada Lovelace' },
};

function mockRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('loadConfig Supabase keys', () => {
  test('exposes publishable key and prefers the secret key when both are set', () => {
    assert.equal(loadConfig({}).supabasePublishableKey, '');
    assert.equal(loadConfig({}).supabaseKey, '');

    const publishableOnly = loadConfig({ SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' });
    assert.equal(publishableOnly.supabasePublishableKey, 'sb_publishable_x');
    assert.equal(publishableOnly.supabaseKey, 'sb_publishable_x');

    const both = loadConfig({ SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x', SUPABASE_SECRET_KEY: 'sb_secret_y' });
    assert.equal(both.supabaseKey, 'sb_secret_y');
  });
});

describe('extractBearerToken', () => {
  test('extracts the token from a Bearer header', () => {
    assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
    assert.equal(extractBearerToken('bearer abc'), 'abc');
  });

  test('returns null for missing or malformed headers', () => {
    assert.equal(extractBearerToken(undefined), null);
    assert.equal(extractBearerToken(''), null);
    assert.equal(extractBearerToken('Basic abc'), null);
    assert.equal(extractBearerToken('Bearer '), null);
    assert.equal(extractBearerToken('Bearer'), null);
  });
});

describe('verifySupabaseToken (injected client)', () => {
  test('maps a verified Auth user to {id, email, name}', async () => {
    const client = { auth: { getUser: async () => ({ data: { user: FAKE_USER }, error: null }) } };
    const user = await verifySupabaseToken('valid-token', client);
    assert.deepEqual(user, { id: 'auth0-1234', email: 'ada@example.com', name: 'Ada Lovelace' });
  });

  test('rejects with 401 when Auth reports an error', async () => {
    const client = { auth: { getUser: async () => ({ data: { user: null }, error: { message: 'invalid JWT' } }) } };
    await assert.rejects(verifySupabaseToken('bad-token', client), (err) => {
      assert.equal(err.statusCode, 401);
      assert.match(err.message, /invalid or expired/i);
      return true;
    });
  });

  test('rejects with 503 when no client is configured', async () => {
    await assert.rejects(verifySupabaseToken('any-token', null), (err) => {
      assert.equal(err.statusCode, 503);
      return true;
    });
  });

  test('mapAuthUser derives a display name from metadata or email', () => {
    assert.equal(mapAuthUser(FAKE_USER).name, 'Ada Lovelace');
    assert.equal(mapAuthUser({ id: 'u2', email: 'grace.hopper@example.com', user_metadata: {} }).name, 'grace.hopper');
    assert.equal(mapAuthUser({ id: 'u3', email: '', user_metadata: {} }).name, 'User');
  });
});

describe('createRequireAuth middleware', () => {
  test('attaches req.user and calls next for a valid token', async () => {
    const middleware = createRequireAuth(async () => ({ id: 'auth0-1234', email: 'ada@example.com', name: 'Ada Lovelace' }));
    const req = { headers: { authorization: 'Bearer good-token' } };
    let nextCalled = false;
    await middleware(req, mockRes(), () => { nextCalled = true; });
    assert.equal(nextCalled, true);
    assert.equal(req.user.id, 'auth0-1234');
  });

  test('401 envelope when the Authorization header is missing', async () => {
    const middleware = createRequireAuth(async () => ({ id: 'x' }));
    const res = mockRes();
    let nextCalled = false;
    await middleware({ headers: {} }, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /authentication required/i);
  });

  test('401 envelope when the verifier rejects the token', async () => {
    const middleware = createRequireAuth(async () => {
      const err = new Error('bad JWT');
      err.statusCode = 401;
      throw err;
    });
    const res = mockRes();
    await middleware({ headers: { authorization: 'Bearer bad' } }, res, () => {});
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.success, false);
  });

  test('503 envelope when no verifier is configured', async () => {
    const middleware = createRequireAuth(null);
    const res = mockRes();
    await middleware({ headers: { authorization: 'Bearer whatever' } }, res, () => {});
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /not configured/i);
  });
});

describe('GET /api/users/me (HTTP, injected verifier)', () => {
  let server;
  let base;
  let tempDir;

  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'blogspace-auth-'));
    const blogService = createBlogService(createFileStorage(join(tempDir, 'data.json')));
    const app = createApp({
      blogService,
      frontendOrigins: ['http://localhost:5173'],
      nodeEnv: 'test',
      authVerifier: async (token) => {
        if (token !== 'good-token') {
          const err = new Error('Invalid or expired token');
          err.statusCode = 401;
          throw err;
        }
        return { id: 'auth0-1234', email: 'ada@example.com', name: 'Ada Lovelace' };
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

  test('returns the verified user for a valid Bearer token', async () => {
    const res = await fetch(`${base}/api/users/me`, { headers: { Authorization: 'Bearer good-token' } });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.deepEqual(body.data, { id: 'auth0-1234', email: 'ada@example.com', name: 'Ada Lovelace' });
  });

  test('401 without a token and 401 with a bad token', async () => {
    assert.equal((await fetch(`${base}/api/users/me`)).status, 401);
    const bad = await fetch(`${base}/api/users/me`, { headers: { Authorization: 'Bearer wrong' } });
    assert.equal(bad.status, 401);
    assert.equal((await bad.json()).success, false);
  });
});

describe('GET /api/users/me when auth is unconfigured', () => {
  let server;
  let base;
  const dirs = [];

  afterEach(async () => {
    server?.close();
    await Promise.all(dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })));
  });

  test('returns the 503 envelope instead of crashing', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'blogspace-auth-off-'));
    dirs.push(tempDir);
    const app = createApp({
      blogService: createBlogService(createFileStorage(join(tempDir, 'data.json'))),
      nodeEnv: 'test',
      authVerifier: null,
    });
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;

    const res = await fetch(`${base}/api/users/me`, { headers: { Authorization: 'Bearer anything' } });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /not configured/i);
  });
});
