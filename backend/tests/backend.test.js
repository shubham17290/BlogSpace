import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { errorHandler } from '../src/middleware/error.middleware.js';
import { validateFields } from '../src/middleware/validate.middleware.js';
import { sendError, sendSuccess } from '../src/utils/apiResponse.js';

function mockRes() {
  return {
    statusCode: null,
    body: null,
    headersSent: false,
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

describe('loadConfig', () => {
  test('defaults to port 5000, development, and the Vite frontend origin', () => {
    const config = loadConfig({});
    assert.equal(config.port, 5000);
    assert.equal(config.nodeEnv, 'development');
    assert.deepEqual(config.frontendOrigins, ['http://localhost:5173']);
  });

  test('parses PORT, NODE_ENV and a comma-separated FRONTEND_URL', () => {
    const config = loadConfig({
      PORT: '6001',
      NODE_ENV: 'production',
      FRONTEND_URL: 'https://blogspace.example, http://localhost:5173 ,',
    });
    assert.equal(config.port, 6001);
    assert.equal(config.nodeEnv, 'production');
    assert.deepEqual(config.frontendOrigins, ['https://blogspace.example', 'http://localhost:5173']);
  });

  test('falls back to port 5000 for an invalid PORT', () => {
    assert.equal(loadConfig({ PORT: 'not-a-port' }).port, 5000);
  });
});

describe('apiResponse helpers', () => {
  test('sendSuccess omits data when none is provided (health-check shape)', () => {
    const res = mockRes();
    sendSuccess(res, { message: 'BlogSpace API is running' });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { success: true, message: 'BlogSpace API is running' });
  });

  test('sendSuccess includes data and honours the status code', () => {
    const res = mockRes();
    sendSuccess(res, { statusCode: 201, message: 'Blog created successfully', data: { id: 'b1' } });
    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, { success: true, message: 'Blog created successfully', data: { id: 'b1' } });
  });

  test('sendError uses the same envelope with success:false', () => {
    const res = mockRes();
    sendError(res, { statusCode: 404, message: 'Blog not found' });
    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { success: false, message: 'Blog not found' });
  });
});

describe('validateFields middleware', () => {
  test('calls next() when all required fields are present', () => {
    let nextCalled = false;
    validateFields(['title', 'content'])(
      { body: { title: 'Hello', content: 'Body' } },
      mockRes(),
      () => { nextCalled = true; },
    );
    assert.equal(nextCalled, true);
  });

  test('rejects missing and blank fields with a 400 envelope', () => {
    const res = mockRes();
    let nextCalled = false;
    validateFields(['title', 'content', 'category'])(
      { body: { title: '  ', category: 'Technology' } },
      res,
      () => { nextCalled = true; },
    );
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /title/);
    assert.match(res.body.message, /content/);
  });
});

describe('errorHandler middleware', () => {
  const req = { app: { locals: { nodeEnv: 'test' } } };

  test('maps malformed JSON body errors to a 400 envelope', () => {
    const res = mockRes();
    errorHandler({ type: 'entity.parse.failed' }, req, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /invalid json/i);
  });

  test('passes through client error status codes and messages', () => {
    const res = mockRes();
    const err = new Error('You do not own this blog');
    err.statusCode = 403;
    errorHandler(err, req, res, () => {});
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { success: false, message: 'You do not own this blog' });
  });

  test('delegates to next(err) when headers were already sent', () => {
    const res = mockRes();
    res.headersSent = true;
    const err = new Error('boom');
    let delegated = null;
    errorHandler(err, req, res, (e) => { delegated = e; });
    assert.equal(delegated, err);
    assert.equal(res.body, null);
  });
});

describe('HTTP behaviour (real server on an ephemeral port)', () => {
  let server;
  let base;

  before(async () => {
    const app = createApp({ frontendOrigins: ['http://localhost:5173'], nodeEnv: 'test' });
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => server.close());

  test('GET /api/health returns the exact Phase 02 contract', async () => {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { success: true, message: 'BlogSpace API is running' });
  });

  test('CORS reflects an allowed frontend origin', async () => {
    const res = await fetch(`${base}/api/health`, { headers: { Origin: 'http://localhost:5173' } });
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  });

  test('CORS does not reflect a disallowed origin', async () => {
    const res = await fetch(`${base}/api/health`, { headers: { Origin: 'https://evil.example' } });
    assert.equal(res.headers.get('access-control-allow-origin'), null);
  });

  test('unknown API routes return a 404 envelope, not HTML', async () => {
    const res = await fetch(`${base}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /not found/i);
    assert.match(body.message, /\/api\/does-not-exist/);
  });

  test('unknown non-API routes also return the 404 envelope', async () => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.success, false);
  });

  test('malformed JSON bodies return a 400 envelope', async () => {
    const res = await fetch(`${base}/api/health`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not valid json',
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /invalid json/i);
  });
});
