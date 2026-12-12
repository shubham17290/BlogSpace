import { createClient } from '@supabase/supabase-js';
import { ApiError } from '../utils/ApiError.js';
import { loadConfig } from './env.js';

// Server-side Supabase client used ONLY to verify access tokens with the
// project's Auth server (auth.getUser). It never stores sessions and its
// key (secret when configured, else publishable) stays on the server.

let cachedClient = null;
let cachedKeyId = null;

export function createSupabaseAuthClient(config = loadConfig()) {
  const { supabaseUrl, supabaseKey } = config;
  if (!supabaseUrl || !supabaseKey) return null;

  const keyId = `${supabaseUrl}|${supabaseKey}`;
  if (!cachedClient || cachedKeyId !== keyId) {
    cachedClient = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedKeyId = keyId;
  }
  return cachedClient;
}

/** Map a Supabase Auth user to the API's { id, email, name } shape. */
export function mapAuthUser(user) {
  const metadata = user?.user_metadata ?? {};
  const email = typeof user?.email === 'string' ? user.email : '';
  const name =
    (typeof metadata.full_name === 'string' && metadata.full_name.trim() && metadata.full_name.trim()) ||
    (typeof metadata.name === 'string' && metadata.name.trim() && metadata.name.trim()) ||
    (email ? email.split('@')[0] : '') ||
    'User';
  return { id: String(user.id), email, name };
}

/**
 * Verify an access token against the Supabase Auth server.
 * Throws ApiError(401) for invalid/expired tokens and ApiError(503)
 * when Supabase is not configured on the server.
 */
export async function verifySupabaseToken(token, client = createSupabaseAuthClient()) {
  if (!client) {
    throw new ApiError(503, 'Authentication is not configured on the server');
  }
  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) {
    throw new ApiError(401, 'Invalid or expired token');
  }
  return mapAuthUser(data.user);
}
