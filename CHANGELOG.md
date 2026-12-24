# Changelog

All notable changes to BlogSpace are documented here. Versions follow
[Semantic Versioning](https://semver.org/): frontend and repository releases
share one version line (`vX.Y.Z` git tags); the backend package (`backend/`)
carries its own minor version.

## [Unreleased]

### Fixed (backend 0.3.1)

- Cross-instance data loss in Supabase storage: `writeAll` listed the whole
  table and deleted every row it did not recognize, so a concurrent write
  from another serverless instance could be wiped mid-operation. The blog
  service now passes its pre-mutation snapshot ids and stale-row deletion is
  scoped to rows this instance actually replaced.
- Expired storage-account session on warm serverless instances: the Supabase
  access token expires after ~1 hour and the sign-in was cached forever, so
  every read/write failed with a 500 afterwards. Storage operations now
  detect the expired-JWT error, re-sign in and retry once.
- Legacy blog rows missing optional `category`/`excerpt` fields crashed
  list filtering/search (`toLowerCase` on undefined); they are now
  normalized to empty strings on load.

## [1.2.1] — 2026-12-13

### Fixed

- Unified the browser favicon with the header logo: the old purple
  lightning-bolt `favicon.svg` replaced by the exact brand mark (orange
  rounded square `#9a3412` + white Lucide Feather glyph, same paths as the
  header). Added multi-size `favicon.ico` (16/32/48) and a full-bleed
  `apple-touch-icon.png` (180×180); `index.html` now declares all three.
  Header logo itself unchanged.

## [1.2.0] — 2026-12-12

Google sign-in (OAuth) alongside email/password.

### Added

- **Continue with Google** button on Login and Signup (`signInWithGoogle`
  in AuthContext, `GoogleSignInButton` component) — requires enabling the
  Google provider in the Supabase dashboard with a Google OAuth client
- Seeded four starter articles in production (BlogSpace Team)

## [1.1.0] — 2026-12-12
Theme system + fully live production deployment (frontend **and** backend).

### Added

- **Theme toggle (light / dark / system)** in the navbar on every page:
  persisted preference, follows the OS color scheme live in System mode,
  no-flash pre-paint script, `color-scheme` aware native controls
  (`src/context/ThemeContext.jsx`, `src/components/ThemeToggle.jsx`)
- **Production backend on Vercel Serverless** (`blogspace-api.vercel.app`):
  single `backend/api/index.js` function behind a `/api/*` rewrite
- **Supabase Postgres storage** (`public.blogspace_blogs`): RLS locked down —
  public read, writes only from a dedicated storage account; the JSON file
  remains the local-dev default (`BLOG_STORAGE=file|supabase`)

### Fixed

- Stale in-memory index on serverless instances: the blog service now
  refreshes from storage per operation (serialized locally), so reads are
  correct across instances
- Deep API routes (`/api/blogs/:id`) with Vercel catch-all routing

### Verified

- Live end-to-end: create → read → list → delete against production
- Backend 90 tests pass (1 skipped), frontend 34 tests pass, lint clean

## [1.0.0] — 2026-12-12 (baseline)

Phases 00–09: React + Vite frontend, Express REST API with JSON-file
storage, Supabase Auth with backend token verification and owner-only
mutations, frontend↔backend integration, QA pass, and the frontend deployed
to Vercel (`blogspace-rouge.vercel.app`).
