# BlogSpace — Blogging Application

A full-stack blogging app built phase by phase: **React + Vite** frontend, **Node.js + Express** REST API with JSON-file storage, and **Supabase Auth** (JWT verified on the backend).

> **Current status: Phase 04 complete** — React frontend (mock data, frontend-only CRUD) plus the Express backend with blog CRUD (`/api/blogs`) persisted to `backend/data/data.json`, health check, CORS, and consistent error envelopes. Supabase Auth (Phase 05) is next. See `docs/IMPLEMENTATION_REPORT.md` and `docs/API_DOCUMENTATION.md`.

## Run

Frontend (repository root):

```bash
npm install
npm run dev        # http://localhost:5173
```

Backend (`backend/`):

```bash
cd backend
npm install
npm run dev        # http://localhost:5000 — GET /api/health
# or: npm start
```

Copy `backend/.env.example` to `backend/.env` to override `PORT` / `FRONTEND_URL`. Never commit a real `.env`.

## Checks

```bash
npm test           # frontend: blog utilities + seed data shape (node:test, no extra deps)
npm run lint       # oxlint (frontend root and backend/src both clean)
npm run build      # frontend production build
cd backend && npm test   # backend unit + HTTP integration + storage tests (49 tests)
```

## Features (Phase 01)

- **Home** (`/`) — featured story, searchable story grid, category filters
- **Blog details** (`/blog/:id`) — full story, tags, related stories; edit/delete only for the owner
- **Create** (`/create`, protected) — publish a new story (title, excerpt, category, cover URL, content)
- **Edit** (`/edit/:id`, protected, owner only) — update a story; preserves author/creation date, bumps `updatedAt`
- **Dashboard** (`/dashboard`, protected) — your profile, your stories, view/edit/delete, create shortcut, empty state
- **Login / Signup** (`/login`, `/signup`) — **demo auth stored only in this browser** (see warning below)
- **Not found** — dedicated 404 page for unknown routes
- Stories and the signed-in demo user persist across reloads via `localStorage`

### Demo auth warning (Phase 01 only)

`src/services/demoAuth.js` stores accounts in `localStorage` with plaintext passwords. This is a learning placeholder, **not secure** — anyone with browser access can read it. It is replaced by Supabase Auth in Phase 05, and the backend (Phase 06) will never trust frontend-supplied user IDs.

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
│   ├── SearchBar.jsx / CategoryFilter.jsx
│   ├── EmptyState.jsx / ErrorMessage.jsx / LoadingSpinner.jsx
│   └── ProtectedRoute.jsx
├── context/           (placeholder — AuthContext arrives in Phase 05)
├── data/
│   └── blogs.js       (seed stories + categories, spec §5 shape)
├── hooks/             (placeholder — useAuth arrives in Phase 05)
├── layouts/
│   └── MainLayout.jsx
├── pages/
│   ├── Home.jsx / BlogDetails.jsx / CreateBlog.jsx / EditBlog.jsx
│   ├── Dashboard.jsx / Login.jsx / Signup.jsx / NotFound.jsx
├── services/
│   └── demoAuth.js    (Phase 01 demo auth ONLY — replaced in Phase 05)
├── utils/
│   └── blogUtils.js   (slugify, read time, dates, ownership, normalize/migrate)
├── App.jsx            (routes + blogs/user state + persistence)
├── main.jsx
└── index.css
tests/
└── blogUtils.test.js
backend/
├── src/
│   ├── config/env.js            (PORT, NODE_ENV, FRONTEND_URL, Supabase placeholders)
│   ├── controllers/health.controller.js / blog.controller.js
│   ├── middleware/error.middleware.js   (404 + centralized errors, envelope)
│   ├── middleware/validate.middleware.js
│   ├── routes/health.routes.js  (GET /api/health)
│   ├── routes/blog.routes.js    (GET/POST /api/blogs, GET/PUT/DELETE /api/blogs/:id)
│   ├── services/blog.service.js (CRUD, slugs, search/filter; storage-backed)
│   ├── utils/apiResponse.js     ({success, message, data} envelope)
│   ├── utils/ApiError.js / slugify.js
│   ├── utils/fileStorage.js     (data.json: serialized writes, atomic rename)
│   ├── app.js                   (createApp factory; routes mount here)
│   └── server.js                (entry point; npm start / npm run dev)
├── tests/backend.test.js        (foundation checks incl. real HTTP)
├── tests/blog.test.js           (blog service + HTTP CRUD checks)
├── tests/storage.test.js        (file storage, restart persistence, concurrency)
├── data/data.json               ({ "blogs": [...] } — backend-only, never served to the frontend)
├── .env.example
└── package.json
docs/
├── IMPLEMENTATION_REPORT.md
├── ARCHITECTURE.md
├── PROJECT_PLAN.md
└── API_DOCUMENTATION.md   (health + blog CRUD implemented; auth endpoints Phase 05/06)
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
| 05 | Supabase authentication | Planned |
| 06 | Authorization & protected CRUD | Planned |
| 07 | Frontend ↔ backend integration | Planned |
| 08 | Testing & QA | Planned (unit + browser checks already run per phase) |
| 09 | Deployment & documentation | Planned |

**Storage limitation (from the spec):** JSON-file storage is for local learning. Many cloud hosts use ephemeral filesystems, so production deployment (Phase 09) needs persistent disk or a real database — a local `data.json` will not survive redeploys.
