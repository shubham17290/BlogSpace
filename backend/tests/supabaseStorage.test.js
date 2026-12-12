import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { loadConfig } from '../src/config/env.js';
import {
  BLOGS_TABLE,
  blogToRow,
  createSupabaseStorage,
  rowToBlog,
} from '../src/utils/supabaseStorage.js';

const BLOG_A = { id: 'a-1', title: 'Alpha', slug: 'alpha', author: { id: 'u1', name: 'Ada' }, tags: [] };
const BLOG_B = { id: 'b-2', title: 'Beta', slug: 'beta', author: { id: 'u2', name: 'Ben' }, tags: ['x'] };

/** Minimal in-memory fake of the PostgREST builder surface the adapter uses. */
function createFakeClient({ failSelect = false, failSignIn = false } = {}) {
  const rows = new Map();
  const signInCalls = [];
  const client = {
    auth: {
      async signInWithPassword(credentials) {
        signInCalls.push(credentials);
        return failSignIn
          ? { data: {}, error: { message: 'Invalid login credentials' } }
          : { data: { session: { access_token: 'fake-token' } }, error: null };
      },
    },
    from(table) {
      assert.equal(table, BLOGS_TABLE);
      const query = {
        op: null,
        select() { this.op = 'select'; return this; },
        order() { return this; },
        upsert(newRows) {
          for (const row of newRows) rows.set(row.id, row);
          return this;
        },
        delete() { this.op = 'delete'; return this; },
        neq() { rows.clear(); return this; },
        in(_column, ids) { for (const id of ids) rows.delete(id); return this; },
        then(resolve) {
          if (this.op === 'select') {
            resolve(
              failSelect
                ? { data: null, error: { message: 'boom' } }
                : { data: [...rows.values()], error: null },
            );
          } else {
            resolve({ data: null, error: null });
          }
        },
      };
      return query;
    },
  };
  return { client, rows, signInCalls };
}

describe('blogToRow / rowToBlog', () => {
  test('round-trips a blog record and stringifies the id', () => {
    const row = blogToRow({ ...BLOG_A, id: 42 });
    assert.equal(row.id, '42');
    assert.deepEqual(rowToBlog(row), { ...BLOG_A, id: 42 });
    assert.equal(rowToBlog(null), null);
    assert.equal(rowToBlog({}), null);
  });
});

describe('createSupabaseStorage', () => {
  test('throws a clear startup error without url/key', () => {
    assert.throws(() => createSupabaseStorage({}), /SUPABASE_SECRET_KEY/);
    assert.throws(() => createSupabaseStorage({ supabaseUrl: 'https://x.supabase.co' }), /SUPABASE_SECRET_KEY/);
  });

  test('readAll returns [] for an empty table', async () => {
    const { client } = createFakeClient();
    const storage = createSupabaseStorage({ client });
    assert.deepEqual(await storage.readAll(), []);
  });

  test('writeAll persists and readAll returns the blogs in order', async () => {
    const { client } = createFakeClient();
    const storage = createSupabaseStorage({ client });
    await storage.writeAll([BLOG_A, BLOG_B]);
    assert.deepEqual(await storage.readAll(), [BLOG_A, BLOG_B]);
  });

  test('writeAll updates changed rows and deletes stale ones', async () => {
    const { client, rows } = createFakeClient();
    const storage = createSupabaseStorage({ client });
    await storage.writeAll([BLOG_A, BLOG_B]);

    const updatedA = { ...BLOG_A, title: 'Alpha — revised' };
    await storage.writeAll([updatedA]);

    assert.deepEqual(await storage.readAll(), [updatedA]);
    assert.equal(rows.size, 1);
  });

  test('writeAll([]) clears the table', async () => {
    const { client, rows } = createFakeClient();
    const storage = createSupabaseStorage({ client });
    await storage.writeAll([BLOG_A]);
    await storage.writeAll([]);
    assert.equal(rows.size, 0);
    assert.deepEqual(await storage.readAll(), []);
  });

  test('storage errors surface as ApiError 500', async () => {
    const { client } = createFakeClient({ failSelect: true });
    const storage = createSupabaseStorage({ client });
    await assert.rejects(() => storage.readAll(), (err) => {
      assert.equal(err.statusCode, 500);
      assert.match(err.message, /Supabase/);
      return true;
    });
  });
});

describe('createSupabaseStorage with storage credentials', () => {
  const creds = { storageEmail: 'storage@example.com', storagePassword: 's3cret' };

  test('signs in once as the storage account before operating', async () => {
    const { client, signInCalls } = createFakeClient();
    const storage = createSupabaseStorage({ client, ...creds });
    await storage.writeAll([BLOG_A]);
    await storage.readAll();
    assert.equal(signInCalls.length, 1);
    assert.deepEqual(signInCalls[0], { email: creds.storageEmail, password: creds.storagePassword });
  });

  test('failed sign-in surfaces as ApiError 500', async () => {
    const { client } = createFakeClient({ failSignIn: true });
    const storage = createSupabaseStorage({ client, ...creds });
    await assert.rejects(() => storage.readAll(), (err) => {
      assert.equal(err.statusCode, 500);
      assert.match(err.message, /sign-in failed/);
      return true;
    });
  });

  test('no sign-in attempted without storage credentials (secret-key mode)', async () => {
    const { client, signInCalls } = createFakeClient();
    const storage = createSupabaseStorage({ client });
    await storage.readAll();
    assert.equal(signInCalls.length, 0);
  });
});

describe('loadConfig storage driver', () => {
  test('defaults to file storage', () => {
    assert.equal(loadConfig({}).storageDriver, 'file');
    assert.equal(loadConfig({ BLOG_STORAGE: 'file' }).storageDriver, 'file');
    assert.equal(loadConfig({ BLOG_STORAGE: 'nonsense' }).storageDriver, 'file');
  });

  test('honours BLOG_STORAGE=supabase (case-insensitive)', () => {
    assert.equal(loadConfig({ BLOG_STORAGE: 'supabase' }).storageDriver, 'supabase');
    assert.equal(loadConfig({ BLOG_STORAGE: ' Supabase ' }).storageDriver, 'supabase');
  });
});
