import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  DEFAULT_THEME_PREFERENCE,
  THEME_STORAGE_KEY,
  normalizeThemePreference,
  resolveTheme,
} from '../src/context/themeContext.js';

describe('normalizeThemePreference', () => {
  test('keeps valid preferences', () => {
    assert.equal(normalizeThemePreference('light'), 'light');
    assert.equal(normalizeThemePreference('dark'), 'dark');
    assert.equal(normalizeThemePreference('system'), 'system');
  });

  test('falls back to system for missing/invalid values', () => {
    assert.equal(normalizeThemePreference(null), DEFAULT_THEME_PREFERENCE);
    assert.equal(normalizeThemePreference(undefined), DEFAULT_THEME_PREFERENCE);
    assert.equal(normalizeThemePreference('neon'), DEFAULT_THEME_PREFERENCE);
    assert.equal(normalizeThemePreference(''), DEFAULT_THEME_PREFERENCE);
    assert.equal(DEFAULT_THEME_PREFERENCE, 'system');
  });
});

describe('resolveTheme', () => {
  test('explicit preferences win over the OS setting', () => {
    assert.equal(resolveTheme('light', true), 'light');
    assert.equal(resolveTheme('light', false), 'light');
    assert.equal(resolveTheme('dark', false), 'dark');
    assert.equal(resolveTheme('dark', true), 'dark');
  });

  test('system follows prefers-color-scheme', () => {
    assert.equal(resolveTheme('system', true), 'dark');
    assert.equal(resolveTheme('system', false), 'light');
  });

  test('invalid preference behaves as system', () => {
    assert.equal(resolveTheme('bogus', true), 'dark');
    assert.equal(resolveTheme(null, false), 'light');
  });
});

describe('theme storage', () => {
  test('uses a stable namespaced localStorage key', () => {
    assert.equal(THEME_STORAGE_KEY, 'blogspace:theme');
  });
});
