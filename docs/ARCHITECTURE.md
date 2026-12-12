# BlogSpace Architecture

## Current state (end of Phase 01)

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

## Security invariants (all phases)

- Never expose service-role/secret Supabase keys in the frontend; only the publishable (anon) key.
- Never store passwords, access tokens, or Supabase credentials in blog records.
- Backend authorization derives identity **only** from the verified access token — never from client-supplied user IDs or author names (Phase 06).
- Real `.env` files are git-ignored; only `.env.example` templates are committed.
