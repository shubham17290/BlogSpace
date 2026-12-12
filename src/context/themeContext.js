import { createContext } from 'react';

/** Theme preference context (value created by ThemeProvider). */
export const ThemeContext = createContext(null);

export const THEME_STORAGE_KEY = 'blogspace:theme';
export const THEME_PREFERENCES = ['light', 'dark', 'system'];
export const DEFAULT_THEME_PREFERENCE = 'system';

/** Coerce any stored/user value into a valid preference ('system' fallback). */
export function normalizeThemePreference(value) {
  return THEME_PREFERENCES.includes(value) ? value : DEFAULT_THEME_PREFERENCE;
}

/** Resolve a preference to the concrete theme actually rendered. */
export function resolveTheme(preference, systemPrefersDark) {
  const normalized = normalizeThemePreference(preference);
  if (normalized === 'dark') return 'dark';
  if (normalized === 'light') return 'light';
  return systemPrefersDark ? 'dark' : 'light';
}
