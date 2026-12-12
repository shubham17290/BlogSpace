import { createClient } from '@supabase/supabase-js';

// Frontend Supabase client (Phase 05). Uses ONLY the publishable
// (anon) key from VITE_SUPABASE_PUBLISHABLE_KEY — secret/service keys
// must never appear in frontend code. When env vars are missing the
// client is null and the UI shows a "not configured" notice instead of
// crashing (see AuthContext).

const viteEnv = import.meta.env ?? {};
const supabaseUrl = viteEnv.VITE_SUPABASE_URL?.trim() ?? '';
const supabasePublishableKey = viteEnv.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;

/** Map a Supabase Auth user to the app's {id, email, name} shape. */
export function mapSupabaseUser(user) {
  if (!user) return null;
  const metadata = user.user_metadata ?? {};
  const email = typeof user.email === 'string' ? user.email : '';
  const name =
    (typeof metadata.full_name === 'string' && metadata.full_name.trim()) ||
    (typeof metadata.name === 'string' && metadata.name.trim()) ||
    (email ? email.split('@')[0] : '') ||
    'User';
  return { id: String(user.id), email, name };
}
