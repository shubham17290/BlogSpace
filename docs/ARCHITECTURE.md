# BlogSpace Architecture

## Current state (end of Phase 09 — frontend live on Vercel; backend prepared for Render)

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

- **Phase 07 integration (implemented):** blogs come from the Express API via `services/blogApi.js` (Bearer token from the Supabase session on mutations; 401 → sign-out; envelope unwrapping; network/server errors normalized). `App.jsx` fetches the list once and patches state from server responses on create/update/delete; global success notices; mock seeds and blog `localStorage` retired. Live-verified: API-backed home (empty + error/retry states) and real signup reaching Supabase's confirmation notice; in-browser authenticated CRUD awaits the confirmation-email click (automated coverage: blogApi unit tests + backend authorization suite). Running the frontend now requires the backend on `VITE_API_BASE_URL` (default `http://localhost:5000/api`).
- Ownership (author id vs. signed-in user id) is enforced in the UI for Phase 01 learning purposes. **The frontend is not a security boundary** — Phase 06 enforces it on the backend from the verified Supabase token.
- Non-home routes are lazy-loaded; `LoadingSpinner` is the `Suspense` fallback.
- **Auth (Phase 05, implemented; live signup blocked — see report):** frontend `services/supabaseClient.js` (publishable key only) + `context/AuthContext.jsx`/`hooks/useAuth.js` (session via `getSession`/`onAuthStateChange`, signup stores `full_name`, confirmation-aware); demo auth deleted. Backend `config/supabase.js` verifies tokens via `auth.getUser(token)` against the Auth server, `middleware/auth.middleware.js` (`createRequireAuth` factory) guards `GET /api/users/me`. User-selected existing project; env in git-ignored `.env.local`/`backend/.env`. Live signup currently fails at the provider (`429 over_email_send_rate_limit` after a transient Auth 526 outage) — automated injected-verifier tests pass (63 backend + 20 frontend), bogus tokens proven rejected live.
- **Backend (Phases 02–03, implemented):** Express 5 app in `backend/` — `createApp()` factory in `src/app.js` (CORS from `FRONTEND_URL`, `express.json()`, health + blogs mounts, 404 + centralized error handlers last, all in the `{success, message, data?}` envelope), `src/server.js` entry point. `routes/blog.routes.js` → `controllers/blog.controller.js` → `services/blog.service.js` implements full CRUD with validation, unique slugs, search/category filtering, and ownership checks ready for auth. The service keeps an in-memory index loaded once from a storage adapter and persists every mutation through it. **Phase 04 (implemented)** swapped the adapter from an in-memory Map to `utils/fileStorage.js` over `backend/data/data.json` — serialized write queue + temp-file atomic rename, missing-file = empty dataset, corrupt file = loud 500 — without touching controllers. Validated by 49 `node:test` checks (17 foundation + 19 blog + 13 storage, incl. real HTTP, concurrent creates, and restart persistence) and live smoke tests on port 5000. Frontend still runs on mock data until Phase 07 integration.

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
| 10 | File storage: load-once index + write-through persistence, rollback on write failure | Reads stay fast and consistent in-process; every mutation persists the full dataset through a serialized queue with temp-file + atomic rename, and a failed write rolls the index back to its pre-mutation snapshot. Trade-off: external edits to `data.json` while the server runs are overwritten by the next mutation (single-process learning app; the file is backend-only by design). |
| 11 | Backend token verification via `auth.getUser(token)`; publishable key accepted server-side when no secret key is configured | `getUser` always makes a network call to the Auth server and returns the trusted user (vs. trusting local session/JWT contents). `loadConfig` prefers `SUPABASE_SECRET_KEY` when set; the publishable fallback keeps verification working without ever exposing a secret in frontend files. Verifier/middleware are factory-injected so tests never need the network. |
| 12 | Phase 06: requireAuth on mutations (reads public); author forced from `req.user`, body author stripped | Verification runs before validation (401 beats 400 for anon callers); deriving authorship at the controller edge from the verified identity makes spoofing structurally impossible over HTTP. Service ownership (403) receives the real token user id. Pre-auth transitional blogs (e.g. `anonymous`) become API-non-editable — the secure default. |
| 13 | Phase 07: server responses patch UI state; 401 handling centralized in blogApi | No optimistic guessing and no refetch storms: the list loads once, mutations apply the returned entity. Centralizing expiry (401 → signOut) in the API layer gives every page identical session-expiry behaviour. Trade-off: the UI now hard-depends on the backend being up (by design — home shows a retry-able error state instead of stale mocks). |

| 14 | Phase 09: split deployment — Vercel (SPA) + Render (API + disk); `vercel.json` rewrites-only | Vercel CLI 62 mis-detects subfolder packages as “services” and rejects top-level build keys alongside them, so build settings live in the Vercel project (framework `vite`, corrected via API) and `vercel.json` carries only the SPA rewrite. Backend stays a separate Render service with `data.json` on a persistent disk (`/var/data`), the smallest topology that keeps the Phase 04 storage design durable; the service interface allows a later DB swap without controller changes. Full runbook: `docs/DEPLOYMENT.md`. |

## Security invariants (all phases)

- Never expose service-role/secret Supabase keys in the frontend; only the publishable (anon) key.
- Never store passwords, access tokens, or Supabase credentials in blog records.
- Backend authorization derives identity **only** from the verified access token — never from client-supplied user IDs or author names (Phase 06).
- Real `.env` files are git-ignored; only `.env.example` templates are committed.
