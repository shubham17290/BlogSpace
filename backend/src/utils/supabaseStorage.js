import { createClient } from '@supabase/supabase-js';
import { ApiError } from './ApiError.js';

// Supabase Postgres storage for the { blogs } dataset (serverless wiring).
//
// Same { readAll, writeAll } adapter contract as utils/fileStorage.js, so
// services/blog.service.js is unchanged. One row per blog in
// public.blogspace_blogs: `id` (text PK) plus the full record in `data`
// (jsonb), which keeps this storage a drop-in replacement for the JSON file.
//
// Access: server-side only, via one of:
//  - the secret/service key (bypasses RLS), when SUPABASE_SECRET_KEY is set, or
//  - a dedicated storage account (SUPABASE_STORAGE_EMAIL/PASSWORD): the
//    client signs in with the publishable key and RLS allows table writes
//    only for that account's email (see migration
//    blogspace_blogs_storage_policies). Reads are public; writes never are.
// Never expose either credential to the frontend; a bare publishable key
// (no session) is denied by RLS here.

export const BLOGS_TABLE = 'blogspace_blogs';

export function blogToRow(blog) {
  return { id: String(blog.id), data: blog, updated_at: new Date().toISOString() };
}

export function rowToBlog(row) {
  return row?.data ?? null;
}

function storageError(error) {
  return new ApiError(500, `Blog storage (Supabase) failed: ${error?.message ?? 'unknown error'}`);
}

export function createSupabaseStorage({ supabaseUrl, supabaseKey, client, storageEmail, storagePassword } = {}) {
  const resolvedClient =
    client ??
    (supabaseUrl && supabaseKey
      ? createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: true },
        })
      : null);

  const hasStorageCredentials = Boolean(storageEmail && storagePassword);
  if (!resolvedClient && !hasStorageCredentials) {
    throw new Error(
      'Supabase blog storage requires SUPABASE_URL with SUPABASE_SECRET_KEY, or SUPABASE_STORAGE_EMAIL/SUPABASE_STORAGE_PASSWORD (server-side only).',
    );
  }
  if (!resolvedClient) {
    throw new Error('Supabase blog storage requires SUPABASE_URL and a key to sign in with.');
  }

  // With storage credentials, sign in once (lazily) as the storage account;
  // the client's PostgREST requests then carry its access token. With a
  // secret key this is skipped — the key itself bypasses RLS.
  let signInPromise = null;
  function ensureSignedIn() {
    if (!hasStorageCredentials) return Promise.resolve();
    signInPromise ??= (async () => {
      const { error } = await resolvedClient.auth.signInWithPassword({
        email: storageEmail,
        password: storagePassword,
      });
      if (error) {
        signInPromise = null;
        throw new ApiError(500, `Blog storage (Supabase) sign-in failed: ${error.message}`);
      }
    })();
    return signInPromise;
  }

  const table = () => resolvedClient.from(BLOGS_TABLE);

  async function readAll() {
    await ensureSignedIn();
    const { data, error } = await table()
      .select('id, data')
      .order('created_at', { ascending: true });
    if (error) throw storageError(error);
    return (data ?? []).map(rowToBlog).filter((blog) => blog != null);
  }

  async function writeAll(blogs) {
    await ensureSignedIn();
    const rows = blogs.map(blogToRow);

    if (rows.length === 0) {
      const { error } = await table().delete().neq('id', '');
      if (error) throw storageError(error);
      return;
    }

    const { error: upsertError } = await table().upsert(rows, { onConflict: 'id' });
    if (upsertError) throw storageError(upsertError);

    // Remove rows that are no longer in the dataset (deletes/updates).
    const { data: existing, error: listError } = await table().select('id');
    if (listError) throw storageError(listError);
    const keep = new Set(rows.map((row) => row.id));
    const stale = (existing ?? []).map((row) => row.id).filter((id) => !keep.has(id));
    if (stale.length > 0) {
      const { error: deleteError } = await table().delete().in('id', stale);
      if (deleteError) throw storageError(deleteError);
    }
  }

  return { table: BLOGS_TABLE, readAll, writeAll };
}
