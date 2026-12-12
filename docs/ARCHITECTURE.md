# BlogSpace Architecture

## Current state (end of Phase 03)

```
┌─────────────────────────────────────────────────────────┐
│ React + Vite SPA (repository root)                      │
│  App.jsx ── blogs/user state ── localStorage            │
│  pages: Home, BlogDetails, Create, Edit, Dashboard,     │
│         Login, Signup, NotFound                         │
│  components: Navbar, Footer, BlogCard, BlogList,        │
│              SearchBar, CategoryFilter, EmptyState,     │
│              ErrorMessage, LoadingSpinner,              │
│              ProtectedRoute                             │
│  utils/blogUtils.js ── §5 shape, slugify, ownership,    │
│                        normalize/migrate legacy data    │
│  services/demoAuth.js ── INSECURE demo auth (Phase 01)  │
└─────────────────────────────────────────────────────────┘
        mock seed data (src/data/blogs.js)
```

- Frontend-only CRUD: React state in `App.jsx`, persisted to `localStorage` under `blogspace:blogs` / `blogspace:user`.
- Ownership (author id vs. signed-in user id) is enforced in the UI for Phase 01 learning purposes. **The frontend is not a security boundary** — Phase 06 enforces it on the backend from the verified Supabase token.
- Non-home routes are lazy-loaded; `LoadingSpinner` is the `Suspense` fallback.
- **Backend (Phases 02–03, implemented):** Express 5 app in `backend/` — `createApp()` factory in `src/app.js` (CORS from `FRONTEND_URL`, `express.json()`, health + blogs mounts, 404 + centralized error handlers last, all in the `{success, message, data?}` envelope), `src/server.js` entry point. `routes/blog.routes.js` → `controllers/blog.controller.js` → `services/blog.service.js` implements full CRUD with validation, unique slugs, search/category filtering, and ownership checks ready for auth. The service uses an **async interface over an in-memory Map** in Phase 03; Phase 04 swaps the store for `fs/promises` `data.json` without touching controllers. Validated by 36 `node:test` checks (17 foundation + 19 blog, incl. real HTTP) and live smoke tests on port 5000. Frontend still runs on mock data until Phase 07 integration.

## Target architecture (Phases 02–07)

```
Browser (React SPA)
   │  fetch + Authorization: Bearer <Supabase access token>
   ▼
Express API (backend/, Phase 02+)
   ├── routes → controllers → services → utils/fileStorage.js
   ├── middleware: auth (verify token with Supabase), validate, errors
   └── data/data.json  (backend-only, fs/promises, atomic rename writes)
   │
   ▼
Supabase Auth (identity + JWT only — no blog data, no passwords stored by us)
```

Planned backend layout (per spec §3, adjusted only if implementation requires):

```
backend/
├── src/
│   ├── config/supabase.js
│   ├── controllers/blog.controller.js
│   ├── middleware/{auth,error,validate}.middleware.js
│   ├── routes/{blog.routes.js,user.routes.js}
│   ├── services/blog.service.js
│   ├── utils/{fileStorage.js,apiResponse.js}
│   ├── app.js
│   └── server.js
├── data/data.json
├── .env.example
└── package.json
```

## Decisions log

| # | Decision | Why |
|---|---|---|
| 1 | Frontend stays at repo root; `backend/` added in Phase 02 | A working Vite app already existed at the root. Moving it would risk breaking user work for zero functional gain. Spec §3 allows structural adjustment. Confirmed with the user. |
| 2 | Rebrand Inkwell → BlogSpace, incl. `blogspace:*` localStorage keys | Spec app name. Legacy `inkwell:*` data is read as a fallback and normalized, so saved stories/users survive. |
| 3 | Mock data adopts the §5 shape now (`author {id,name}`, `slug`, `createdAt`/`updatedAt`, string ids) | Avoids a big-bang migration in Phase 03. `cover`/`tags` kept as display extras; read time derived, not stored. |
| 4 | Demo auth isolated in `src/services/demoAuth.js`, returns `{id,name,email}` | One replaceable seam for Supabase (Phase 05). Plaintext `localStorage` passwords are a known, documented insecurity of Phase 01 only. |
| 5 | `src/utils/blogUtils.js` pure helpers + `node:test` unit tests | No new test framework dependency; Node 24 built-in runner covers slug/read-time/date/ownership/normalization. |
| 6 | Lazy routes + `Suspense`/`LoadingSpinner` | Real use for the spinner component now; same fallback serves API loading in Phase 07. |
| 7 | Backend `createApp()` factory; `server.js` only listens | Tests bind ephemeral ports without importing a listener; config is injectable (`loadConfig(env)`, `createApp(overrides)`). |
| 8 | No backend `services/` or auth middleware in Phase 02 | YAGNI: health needs neither. Service layer lands with blog logic (Phase 03), auth middleware with Supabase (Phase 05). |
| 9 | Phase 03 service is async over an in-memory Map; `author` from body, ownership optional until auth | Strict phase order: storage is Phase 04, identity is Phase 05/06. Async service signatures + `assertOwnership(userId)` make both swaps mechanical; client-supplied author is transitional and never trusted for authorization. |

## Security invariants (all phases)

- Never expose service-role/secret Supabase keys in the frontend; only the publishable (anon) key.
- Never store passwords, access tokens, or Supabase credentials in blog records.
- Backend authorization derives identity **only** from the verified access token — never from client-supplied user IDs or author names (Phase 06).
- Real `.env` files are git-ignored; only `.env.example` templates are committed.
