import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, mapSupabaseUser, supabase } from '../services/supabaseClient';
import { AuthContext } from './authContext';

const NOT_CONFIGURED = 'Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example).';

/**
 * Supabase session state (Phase 05). Session persistence/restore is
 * handled by supabase-js; this provider mirrors it into React state and
 * exposes { user, session, isLoading, signUp, signIn, signOut } where
 * `user` is the app shape { id, email, name }.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return undefined;

    let cancelled = false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        setSession(data.session ?? null);
        setUser(mapSupabaseUser(data.session?.user));
        setIsLoading(false);
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setUser(mapSupabaseUser(nextSession?.user));
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = useCallback(async ({ name, email, password }) => {
    if (!supabase) return { error: NOT_CONFIGURED };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (error) return { error: error.message };
    // With email confirmation enabled the user exists but has no session yet.
    return { user: mapSupabaseUser(data.user), needsConfirmation: !data.session };
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    if (!supabase) return { error: NOT_CONFIGURED };
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return { user: mapSupabaseUser(data.user) };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return { error: NOT_CONFIGURED };
    // Full-page redirect to Google; Supabase returns the user to the site
    // origin with a session, which onAuthStateChange above then picks up.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    return { error: error?.message ?? null };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return { error: NOT_CONFIGURED };
    const { error } = await supabase.auth.signOut();
    return { error: error?.message ?? null };
  }, []);

  const value = {
    user,
    session,
    isLoading,
    isSupabaseConfigured,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
