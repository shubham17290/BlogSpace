import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { isSupabaseConfigured, mapSupabaseUser } from '../src/services/supabaseClient.js';

describe('mapSupabaseUser', () => {
  test('maps a Supabase user to the app {id, email, name} shape', () => {
    const user = {
      id: 'auth0-1234',
      email: 'ada@example.com',
      user_metadata: { full_name: 'Ada Lovelace' },
    };
    assert.deepEqual(mapSupabaseUser(user), { id: 'auth0-1234', email: 'ada@example.com', name: 'Ada Lovelace' });
  });

  test('falls back to metadata.name, then the email local part', () => {
    assert.equal(
      mapSupabaseUser({ id: 'u1', email: 'grace@example.com', user_metadata: { name: 'Grace Hopper' } }).name,
      'Grace Hopper',
    );
    assert.equal(
      mapSupabaseUser({ id: 'u2', email: 'alan.turing@example.com', user_metadata: {} }).name,
      'alan.turing',
    );
  });

  test('returns null for a missing user', () => {
    assert.equal(mapSupabaseUser(null), null);
    assert.equal(mapSupabaseUser(undefined), null);
  });
});

describe('supabase client configuration', () => {
  test('isSupabaseConfigured is a boolean (false without env vars in test)', () => {
    assert.equal(typeof isSupabaseConfigured, 'boolean');
  });
});
