import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  THEME_STORAGE_KEY,
  ThemeContext,
  normalizeThemePreference,
  resolveTheme,
} from './themeContext';

const SYSTEM_MEDIA_QUERY = '(prefers-color-scheme: dark)';

function systemPrefersDark() {
  return typeof window !== 'undefined' && window.matchMedia(SYSTEM_MEDIA_QUERY).matches;
}

function readStoredPreference() {
  try {
    return normalizeThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return normalizeThemePreference(null);
  }
}

/**
 * Theme state: the user's preference ('light' | 'dark' | 'system') plus the
 * resolved theme actually applied to <html data-theme="…">. 'system' follows
 * the OS color scheme live. The inline script in index.html applies the same
 * resolution before first paint, so there is no flash of the wrong theme.
 */
export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(readStoredPreference);
  const [prefersDark, setPrefersDark] = useState(systemPrefersDark);

  useEffect(() => {
    const media = window.matchMedia(SYSTEM_MEDIA_QUERY);
    const handleChange = (event) => setPrefersDark(event.matches);
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme = resolveTheme(preference, prefersDark);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.themePreference = preference;
    root.style.colorScheme = resolvedTheme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Storage unavailable (private mode, quota) — theme still applies.
    }
  }, [preference, resolvedTheme]);

  const setTheme = useCallback((next) => {
    setPreference(normalizeThemePreference(next));
  }, []);

  const value = useMemo(
    () => ({
      theme: preference,
      resolvedTheme,
      isSystem: preference === 'system',
      setTheme,
    }),
    [preference, resolvedTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
