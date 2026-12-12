# BlogSpace — Blogging Application

A full-stack blogging app built phase by phase: **React + Vite** frontend, **Node.js + Express** REST API (JSON-file storage locally, **Supabase Postgres** in production), and **Supabase Auth** (JWT verified on the backend).

> **Current status: v1.1.0 — fully live** 🎉 **Frontend:** https://blogspace-rouge.vercel.app · **API:** https://blogspace-api.vercel.app/api (Vercel Serverless + Supabase Postgres storage). Create/read/delete verified end-to-end in production. Backend 90 tests + frontend 34 tests pass. See `CHANGELOG.md` for release notes and `docs/IMPLEMENTATION_REPORT.md` for phase history.

## Run

Frontend (repository root):

```bash
npm install
npm run dev        # http://localhost:5173
```

Backend (`backend/`), or from the repo root with `npm run api` / `npm run api:dev`:

```bash
cd backend
npm install
npm run dev        # http://localhost:5000 — GET /api/health
# or: npm start
```

Copy `backend/.env.example` to `backend/.env` to override `PORT` / `FRONTEND_URL`. Never commit a real `.env`. The frontend needs **both** servers running (it loads stories from the API; with the backend down the home page shows a retry-able error state). Frontend env comes from `.env.local` (`VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` — see `.env.example`); restart Vite after changing env files.

**Production:** frontend on Vercel (https://blogspace-rouge.vercel.app) calling the API on Vercel Serverless (https://blogspace-api.vercel.app/api) backed by the Supabase Postgres table `blogspace_blogs` — see `docs/DEPLOYMENT.md`.

## Checks

```bash
npm test           # frontend: blog utilities + Supabase client mapping + API service + theme (34 tests)
npm run lint       # oxlint (frontend root and backend/src both clean)
npm run build      # frontend production build
cd backend && npm test   # backend: unit + HTTP + storage (file + Supabase) + auth/authorization + QA-gap/shutdown tests (91 tests, 1 Windows-skipped)
```

## Features (Phase 01)

- **Home** (`/`) — featured story, searchable story grid, category filters
- **Blog details** (`/blog/:id`) — full story, tags, related stories; edit/delete only for the owner
- **Create** (`/create`, protected) — publish a new story (title, excerpt, category, cover URL, content)
- **Edit** (`/edit/:id`, protected, owner only) — update a story; preserves author/creation date, bumps `updatedAt`
- **Dashboard** (`/dashboard`, protected) — your profile, your stories, view/edit/delete, create shortcut, empty state
- **Login / Signup** (`/login`, `/signup`) — **Supabase Auth** (Phase 05; see status note below)
- **Not found** — dedicated 404 page for unknown routes
- **Theme toggle** (navbar, every page) — light / dark / system, persisted in `localStorage`, System follows the OS live, no flash on load
- Stories are served by the API and persisted in `backend/data/data.json` locally or the Supabase Postgres table `blogspace_blogs` in production (`BLOG_STORAGE`); the Supabase session persists via supabase-js

### Supabase Auth status (Phase 05)

Auth is fully implemented (frontend client + `AuthContext`/`useAuth`, backend `auth.getUser` verification, `GET /api/users/me`) and automated tests pass. Live signup works (subject to Supabase's transient provider rate limits) and production create/read/list/delete was verified end-to-end against the deployed API and database. Frontend uses only the publishable key (`.env.local`, git-ignored); the backend verifies tokens server-side and never trusts client-supplied user IDs (mandatory on blog mutations from Phase 06).

## Blog data shape (spec §5)

```json
{
  "id": "unique-blog-id",
  "title": "Introduction to Node.js",
  "slug": "introduction-to-nodejs",
  "excerpt": "Understanding the fundamentals of Node.js.",
  "content": "Complete blog article content...",
  "category": "Programming",
  "author": { "id": "supabase-user-id", "name": "Author Name" },
  "createdAt": "ISO-8601-timestamp",
  "updatedAt": "ISO-8601-timestamp"
}
```

Phase 01 mock data follows this shape, plus display-only extras (`cover`, `tags`). Read time is derived from content (`src/utils/blogUtils.js`). Legacy pre-rebrand (`inkwell:*`) localStorage data is migrated and normalized on load.

## Structure

```
src/
├── assets/            (drop images here)
├── components/
│   ├── Navbar.jsx / Footer.jsx / BlogCard.jsx / BlogList.jsx
│   ├── SearchBar.jsx / CategoryFilter.jsx / ThemeToggle.jsx
│   ├── EmptyState.jsx / ErrorMessage.jsx / LoadingSpinner.jsx
│   └── ProtectedRoute.jsx
├── context/           (AuthContext.jsx + ThemeContext.jsx providers, authContext.js / themeContext.js)
├── data/
│   └── blogs.js       (shared category list; blog records come from the API)
├── hooks/             (useAuth.js — Phase 05; useTheme.js — Phase 10)
├── layouts/
│   └── MainLayout.jsx
├── pages/
│   ├── Home.jsx / BlogDetails.jsx / CreateBlog.jsx / EditBlog.jsx
│   ├── Dashboard.jsx / Login.jsx / Signup.jsx / NotFound.jsx
├── services/
│   ├── supabaseClient.js    (publishable-key client + user mapping — Phase 05)
│   └── blogApi.js           (centralized API service: envelope, Bearer auth, 401 sign-out — Phase 07)
├── utils/
│   └── blogUtils.js   (slugify, read time, dates, ownership, normalize/migrate)
├── App.jsx            (routes + blogs/user state + persistence)
├── main.jsx
└── index.css
tests/
├── blogUtils.test.js
├── supabaseClient.test.js
├── blogApi.test.js
└── theme.test.js
backend/
├── api/index.js             (Vercel Serverless entrypoint — Phase 10)
├── vercel.json              (/api/* rewrite → api/index.js — Phase 10)
├── src/
│   ├── config/env.js            (PORT, NODE_ENV, FRONTEND_URL, DATA_FILE_PATH, Supabase keys)
│   ├── config/supabase.js       (server client + auth.getUser token verification)
│   ├── controllers/health.controller.js / blog.controller.js / user.controller.js
│   ├── middleware/error.middleware.js   (404 + centralized errors, envelope)
│   ├── middleware/auth.middleware.js    (requireAuth factory — Bearer verification)
│   ├── middleware/validate.middleware.js
│   ├── routes/health.routes.js  (GET /api/health)
│   ├── routes/blog.routes.js    (public GETs; POST/PUT/DELETE behind requireAuth)
│   ├── routes/user.routes.js    (GET /api/users/me, protected)
│   ├── services/blog.service.js (CRUD, slugs, search/filter; storage-backed)
│   ├── utils/apiResponse.js     ({success, message, data} envelope)
│   ├── utils/ApiError.js / slugify.js
│   ├── utils/fileStorage.js     (data.json: serialized writes, atomic rename)
│   ├── utils/supabaseStorage.js (Postgres adapter: public.blogspace_blogs — Phase 10)
│   ├── app.js                   (createApp factory; routes mount here)
│   └── server.js                (entry point; npm start / npm run dev)
├── tests/backend.test.js        (foundation checks incl. real HTTP)
├── tests/blog.test.js           (blog service + HTTP CRUD checks)
├── tests/storage.test.js        (file storage, restart persistence, concurrency)
├── tests/supabaseStorage.test.js (Supabase adapter mapping, storage-account sign-in)
├── tests/auth.test.js           (token verification, requireAuth, /users/me)
├── tests/authorization.test.js  (protected mutations, ownership, author spoofing)
├── tests/qa-gaps.test.js        (Phase 08 edge cases: empty bodies, bad types, combined filters)
├── data/data.json               ({ "blogs": [...] } — backend-only, never served to the frontend)
├── .env.example
└── package.json
docs/
├── IMPLEMENTATION_REPORT.md
├── ARCHITECTURE.md
├── PROJECT_PLAN.md
└── API_DOCUMENTATION.md   (health + blog CRUD + /users/me; mutation auth Phase 06)
```

**Layout note:** the frontend lives at the repository root (it pre-existed this plan and was kept working per the implementation rules); the backend is the `backend/` folder added in Phase 02.

## Environment

Copy `.env.example` to `.env` when later phases need it. Real `.env` files are git-ignored and must never be committed. Frontend uses only the Supabase publishable (anon) key; secret/service keys live only on the backend.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 00 | Repo & environment setup | ✅ Done |
| 01 | React frontend foundation (mock data) | ✅ Done |
| 02 | Node.js + Express backend foundation | ✅ Done |
| 03 | REST API CRUD | ✅ Done (in-memory; persistence Phase 04) |
| 04 | JSON file storage (`fs/promises`) | ✅ Done |
| 05 | Supabase authentication | ⚠️ Code + tests done; live signup blocked (email rate limit) |
| 06 | Authorization & protected CRUD | ✅ Done (valid-token live check pending rate-limit unblock) |
| 07 | Frontend ↔ backend integration | ✅ Done (in-browser authenticated CRUD pending confirmation click) |
| 08 | Testing & QA | ✅ Done (confirmed-session live click-through pending email click) |
| 09 | Deployment & documentation | ✅ Frontend live on Vercel; backend blueprint+guide for Render (see `docs/DEPLOYMENT.md`) |
| 10 | Theme toggle + production backend | ✅ Light/dark/system theme (all pages); backend live on Vercel Serverless with Supabase Postgres storage — v1.1.0 |

**Storage note:** JSON-file storage (`backend/data/data.json`) is for local development. Production runs on serverless hosting with an ephemeral filesystem, so blogs persist in the Supabase Postgres table `public.blogspace_blogs` instead (`BLOG_STORAGE=supabase`; RLS: public read, writes only from the dedicated storage account).
