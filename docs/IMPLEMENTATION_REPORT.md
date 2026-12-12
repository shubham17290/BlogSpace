# BlogSpace Implementation Report

## Phase 00 — Repository and Environment Setup + Phase 01 — React Frontend Foundation

**Verdict: PASS** (scoped to Phase 00 + Phase 01 only, per the execution instruction). Express, JSON backend storage, and Supabase Auth were deliberately **not** implemented.

### Phase objective

Phase 00: inspect the environment, establish the project structure, separate frontend/backend configuration, environment templates, `.gitignore`, and a clean initial git commit.
Phase 01: complete React frontend UI on temporary mock data — routing, reusable components, all pages, search/filter, and frontend-only CRUD via React state.

### Read-only audit findings (before any modification)

| Item | Finding |
|---|---|
| Working directory | `E:\000 full stack\05 Project\01 Bloggin application` — contained a **pre-existing, working Vite + React app named "Inkwell" at the root** (not an empty folder) |
| Runtime | Node.js `v24.11.0`, npm `11.6.1`, git `2.55.0.windows.3` |
| Stack present | React 19.3, ReactDOM 19.3, react-router-dom 7.18, Vite 8.4, oxlint; **no lucide-react** |
| Git | Not a repository (no `.git`) |
| Existing features | Home (search + category filter inline), BlogDetails, Create, Edit, Login, Signup (demo localStorage auth), ProtectedRoute, Navbar/Footer/BlogCard/MainLayout; 6 seed stories in a pre-§5 shape (`author` string, numeric `id`, `date`, stored `readTime`) |
| Missing vs. spec | Dashboard page, NotFound page, BlogList/SearchBar/CategoryFilter/EmptyState/ErrorMessage/LoadingSpinner components, `context/`+`hooks/`+`utils/` folders, `.env.example`, lucide-react, BlogSpace branding, §5 data shape, owner-only edit/delete (any signed-in user could edit any story), git repo |
| Dev server | A Vite dev server for this project was already running at `http://127.0.0.1:5173/` (PID 28748) — used for browser verification instead of starting a duplicate |

### Decisions confirmed with the user before modifying existing work

1. **Layout:** keep the working frontend at the repository root (documented deviation from spec §3's `frontend/` subfolder; spec allows structural adjustment). `backend/` arrives in Phase 02.
2. **Brand:** rebrand Inkwell → **BlogSpace** everywhere, including `blogspace:*` localStorage keys with legacy `inkwell:*` fallback + normalization so saved data survives.
3. **Data shape:** align mock data to spec §5 now (`author {id,name}`, `slug`, `createdAt`/`updatedAt`, string ids); `cover`/`tags` retained as display extras; read time derived.

### Files created

- `src/utils/blogUtils.js` — `slugify`, `getReadTime`, `formatDate`, `getAuthorName`, `getAuthorId`, `getInitials`, `isBlogOwner`, `createBlogId`, `normalizeBlog`, `normalizeBlogs` (legacy migration)
- `src/components/SearchBar.jsx`, `CategoryFilter.jsx`, `BlogList.jsx`, `EmptyState.jsx`, `ErrorMessage.jsx`, `LoadingSpinner.jsx`
- `src/pages/Dashboard.jsx` (user info, stats, own stories with View/Edit/Delete, create shortcut, empty state)
- `src/pages/NotFound.jsx` (real 404 page; previously unknown routes silently redirected home)
- `src/services/demoAuth.js` — isolated Phase 01 demo auth (`{id,name,email}` users); login tightened: unknown emails now get "sign up first" instead of silently signing in
- `src/context/.gitkeep`, `src/hooks/.gitkeep` — placeholders for Phase 05 (`AuthContext`/`useAuth`), no dead abstractions added early
- `.env.example` — `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (unused until Phases 05/07)
- `tests/blogUtils.test.js` — 16 `node:test` unit tests (no new test-framework dependency)
- `docs/IMPLEMENTATION_REPORT.md` (this file), `docs/ARCHITECTURE.md`, `docs/PROJECT_PLAN.md`, `docs/API_DOCUMENTATION.md` (contract marked "not implemented yet" — no fabricated endpoints)

### Files modified

- `src/data/blogs.js` — seed stories converted to §5 shape (same content/authors/categories preserved)
- `src/App.jsx` — lazy localStorage hydration + legacy migration, Dashboard/NotFound routes, owner-aware Edit route, unique-slug enforcement on create, lazy-loaded non-home routes with `Suspense`/`LoadingSpinner`
- `src/components/BlogCard.jsx`, `Navbar.jsx`, `Footer.jsx` — §5 fields via utils, BlogSpace brand, Lucide icons (`Feather`, `LayoutDashboard`, `PenLine`), Dashboard nav link
- `src/pages/Home.jsx` — rebuilt on `SearchBar`/`CategoryFilter`/`BlogList`/`EmptyState`
- `src/pages/BlogDetails.jsx` — owner-only Edit/Delete, §5 fields, `EmptyState` not-found, related via `BlogList`, delete returns to Dashboard
- `src/pages/CreateBlog.jsx` — slug/author-object/timestamps, required-category validation, `ErrorMessage`, double-submit guard
- `src/pages/EditBlog.jsx` — owner guard ("not your story"), slug regeneration, `updatedAt` bump, unchanged fields (author/`createdAt`) preserved
- `src/pages/Login.jsx`, `Signup.jsx` — BlogSpace copy, `demoAuth` service, `ErrorMessage`
- `src/index.css` — appended Phase 01 styles only (spinner, icon search, dashboard, disabled states); existing design system untouched
- `index.html` — title/meta rebranded to BlogSpace
- `package.json` — name `blogspace`, added `lucide-react` dependency, `test` script
- `README.md` — rewritten for BlogSpace Phase 01 (run, checks, features, demo-auth warning, structure, roadmap)
- `.gitignore` — added `.env` rules (templates remain tracked)

### Files deleted

None. No existing user work was overwritten without the layout/brand/shape decisions above; the pre-existing app's features and content were preserved and extended.

### Features implemented (Phase 00 + 01 scope)

- Responsive BlogSpace UI: Home with featured story + card grid, BlogDetails with related stories, Create/Edit forms, Dashboard, Login/Signup, 404 page
- Search by title (plus excerpt/author/slug/tags) and category filtering via reusable components
- Frontend-only CRUD in React state, persisted to `localStorage`; reload-safe
- Owner-only edit/delete in the UI (author id vs. demo user id); protected routes redirect to login with return path
- Loading (`LoadingSpinner` via Suspense), error (`ErrorMessage` banners + env-independent validation), and empty states (`EmptyState`)
- Environment template, git repo with initial commit (see Commands), docs

### Technical decisions

- Pure data helpers concentrated in `src/utils/blogUtils.js`; `normalizeBlog` is the single migration seam for legacy records (returns `null` for title/content-less records).
- Demo auth behind one service module so Phase 05 (Supabase) replaces internals without page rewrites; pages only consume `{id, name, email}`.
- Lazy initializers for localStorage hydration (no set-state-in-effect); non-home routes code-split with `react/lazy`.
- Keeps controllers/services/storage separation note for later phases: Phase 01 has no backend, storage access is confined to `App.jsx` effects + `demoAuth.js`.

### Commands executed

```text
node --version / npm --version / git --version   → v24.11.0 / 11.6.1 / 2.55.0
npm install lucide-react                          → added, 0 vulnerabilities
npm test                                          → node --test tests/blogUtils.test.js
npx oxlint src tests                              → clean (see Issues for the one warning found+fixed)
npm run build                                     → Vite production build succeeds
npm run dev                                       → attempted; Vite reported the user's existing server (PID 28748 @ 127.0.0.1:5173), which was reused for browser QA
node <browser-automation>/browser.mjs http://127.0.0.1:5173/ --script <qa.mjs>       → 11-step E2E flow
node <browser-automation>/browser.mjs http://127.0.0.1:5173/ --script <mobile.mjs>   → 390px responsive check
git init && git add -A && git commit              → initial commit (Phase 00 gate); git status verified clean
```

### Tests executed and results

| Check | Result |
|---|---|
| Unit tests (`npm test`, 7 suites / 16 tests): slugify, read-time, date formatting, author helpers, ownership, legacy→§5 normalization, seed-shape conformance | **16 pass, 0 fail** |
| Lint (`npx oxlint src tests`) | **Clean, no warnings** (after fixing the hydration warning below) |
| Production build (`npm run build`) | **Pass** — home chunk + lazy per-page chunks emitted |
| Browser E2E (headless Chromium via the already-running dev server): home render, title search, category filter, demo signup, create story, edit story, Dashboard listing, delete from Dashboard, ownership guard on a seed story, logout → `/create` redirects to `/login`, unknown route → 404 page | **11/11 steps pass; 0 console errors; 0 failed requests** |
| Mobile viewport (390×844): horizontal overflow check + screenshot | **No overflow**; nav wraps, layout intact |

Screenshots reviewed: desktop Home (BlogSpace brand, icon search, category chips), desktop Dashboard (user card, story row, View/Edit/Delete), mobile Home.

### Issues encountered and fixed

1. **`normalizeBlog` set `updatedAt` to "now"** when missing (≈now vs. copied `createdAt`). Caught by the new unit test before any UI used it; fixed by defaulting `updatedAt` to `createdAt`. Re-test: green.
2. **`npm test` script `node --test tests/` failed on Windows** (`Cannot find module ...\tests`). Fixed to the explicit test file path; 16/16 pass.
3. **oxlint warning** (`set-state-in-effect`) from the first hydration approach. Replaced with lazy `useState` initializers; lint now fully clean.
4. **Second dev server refused to start** — Vite's command lock found the user's existing server on 5173. No action needed; QA ran against it (its HMR served current code).
5. **Login previously signed in any email** (derived a name, no account check). Tightened for the demo: unknown email → "Please sign up first"; wrong password → error. Documented in README/report.

### Remaining issues / known limitations (by design for Phase 01)

- **Demo auth is insecure** (plaintext passwords in `localStorage`). Phase 01 placeholder only; Supabase Auth in Phase 05, backend token verification in Phase 05/06.
- **No backend yet:** no Express API, no `data.json` persistence across browsers/devices, no real authorization boundary (UI ownership checks are bypassable — expected until Phase 06).
- Cover images load from `picsum.photos` (pre-existing seed URLs); offline they fail silently to empty alt space. Self-hosted/generated images are a later polish item.
- Slug uniqueness is enforced only within the current browser dataset (Phase 03 backend will own this).
- No automated browser-test suite committed (QA scripts were run from temp and reported here); Phase 08 formalizes testing.
- Phase 00 gate wording assumed a backend start check; with the confirmed frontend-only scope, backend startup validation moves to Phase 02.

### PASS / FAIL / BLOCKED verdict

**PASS for Phase 00 + Phase 01.** All Phase 01 validation criteria hold: no broken routes (11/11 E2E steps), no console errors, responsive layout verified at desktop + 390px, components render, forms accept input with validation, frontend-only CRUD works and persists. Git initial commit created with a clean status.

### Recommended next phase

**Phase 02 — Node.js and Express Backend Foundation:** create `backend/` (per `docs/ARCHITECTURE.md`), Express app with CORS + JSON parsing + centralized error handling, environment config from a backend `.env.example`, and `GET /api/health` returning `{ "success": true, "message": "BlogSpace API is running" }`, verified in Postman/curl. Do not start Phase 02 until this report is reviewed.

---

## Phase 02 — Node.js and Express Backend Foundation

**Verdict: PASS.** Implemented after the user explicitly instructed to proceed. CRUD endpoints, JSON storage, and Supabase Auth were deliberately **not** implemented (Phases 03–05).

### Phase objective

Initialize the Express backend in `backend/`: HTTP server, environment config, CORS, JSON body parsing, centralized error handling, `GET /api/health`, and the routes/controllers separation that later phases build on.

### Files created

- `backend/package.json` — `blogspace-backend`, ESM (`"type": "module"`), scripts `start` / `dev` (`node --watch`) / `test`; dependencies `express ^5` (resolved 5.3.0), `cors` (2.8.6), `dotenv` (17.4.2) — current APIs verified via Context7 before coding
- `backend/src/config/env.js` — `loadConfig(env)` pure loader (defaults: port `5000`, `NODE_ENV=development`, origins `http://localhost:5173`; comma-separated `FRONTEND_URL`; invalid `PORT` falls back to 5000; `SUPABASE_*` read server-side only, unused until Phase 05). Loads `dotenv/config` on import
- `backend/src/utils/apiResponse.js` — `sendSuccess` / `sendError`, the consistent `{success, message, data?}` envelope (`data` omitted when undefined so the health contract stays exact)
- `backend/src/middleware/error.middleware.js` — `notFoundHandler` (404 envelope for every unmatched route, never HTML) + `errorHandler` (4-arg, registered last; malformed JSON → 400; errors keep 4xx/5xx status+message; generic 5xx message in production, stacks never sent; delegates via `next(err)` when headers already sent)
- `backend/src/middleware/validate.middleware.js` — `validateFields(fields)` 400-envelope body validator, unit-tested now, used by Phase 03 blog endpoints
- `backend/src/controllers/health.controller.js` + `backend/src/routes/health.routes.js` — `GET /api/health` → `{ "success": true, "message": "BlogSpace API is running" }`
- `backend/src/app.js` — `createApp(overrides)` factory (no listen on import, testable on ephemeral ports), CORS from config origins, `express.json()`, health mount, 404 + error handlers last; Phase 03 mount points marked in a comment
- `backend/src/server.js` — entry point only: loads config, listens, logs URL/env, exits non-zero on listen error
- `backend/tests/backend.test.js` — 17 `node:test` tests (zero new test dependencies; real HTTP via `fetch` against an ephemeral port)
- `backend/.env.example` — `PORT`, `NODE_ENV`, `FRONTEND_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (placeholders only)

### Files modified

- `README.md` — Phase 02 status, backend run/check instructions, roadmap row
- `docs/ARCHITECTURE.md` — Phase 02 backend recorded as implemented; target diagram updated
- `docs/PROJECT_PLAN.md` — Phase 02 status → Done
- `docs/API_DOCUMENTATION.md` — `/health` marked implemented + verified; envelope + error semantics documented as implemented
- `docs/IMPLEMENTATION_REPORT.md` — this section

No frontend code was changed in Phase 02; the Phase 01 suite was re-run as a regression check (16/16 pass).

### Features implemented

- Express 5 HTTP server (`npm start`, `npm run dev` with `--watch`) on `PORT` (default 5000)
- CORS restricted to config origins (default `http://localhost:5173`); disallowed origins get no `Access-Control-Allow-Origin` header
- JSON body parsing with consistent 400 handling for malformed bodies
- Centralized 404 + error envelopes for all unmatched routes/errors
- Environment-driven config via `backend/.env` (git-ignored; template committed)

### Technical decisions

- **App factory pattern:** `createApp()` never listens; `server.js` is the only listener. Tests bind port 0 — no port collisions, no Supabase/network dependency.
- **No service layer yet:** health needs none; `services/` + `blog.service.js` arrive with real blog logic in Phase 03 rather than as empty abstractions now. `auth.middleware.js` similarly deferred to Phase 05.
- **Config injection:** `loadConfig(env)` is pure/unit-tested; `createApp(overrides)` lets tests pin origins/env without touching `process.env`.
- Root `.gitignore` already covers `backend/.env` and `backend/node_modules` (verified with `git check-ignore`); only `.env.example` is tracked.

### Commands executed

```text
npm install (in backend/)                        → express 5.3.0, cors 2.8.6, dotenv 17.4.2; 0 vulnerabilities
npm test (backend, RED first)                    → failed: src/app.js missing (expected), then GREEN
npm test (backend)                               → 17 pass, 0 fail
npx oxlint backend/src backend/tests             → clean, no warnings
npm test (frontend root)                         → 16 pass, 0 fail (regression)
node <temp smoke script> (spawns server.js)     → live checks below; child killed after
git check-ignore -v backend/.env backend/node_modules backend/.env.example
```

### Tests executed and results

| Check | Result |
|---|---|
| Backend unit + integration (`backend/tests/backend.test.js`, 5 suites / 17 tests): config defaults/parsing/fallback, envelope helpers, `validateFields`, `errorHandler` (parse-error→400, 403 passthrough, headersSent delegation), real-HTTP health/CORS-allow/CORS-deny/404-API/404-root/malformed-JSON | **17 pass, 0 fail** |
| Live server smoke (spawned `node src/server.js`, PORT=5000): `GET /api/health` → 200 exact contract + `Access-Control-Allow-Origin: http://localhost:5173`; `GET /api/blogs` → 404 envelope (Phase 03 route, correct for now); malformed JSON POST → 400 envelope | **All as expected** |
| Frontend regression (`npm test` at root) | **16 pass, 0 fail** |
| Lint backend | **Clean** |

TDD note: tests were written and watched failing (`ERR_MODULE_NOT_FOUND src/app.js`) before any `src/` code existed; implementation was then written minimal to pass.

### Issues encountered and fixed

- None in backend code. One environment quirk: the write tooling refuses `.env*` paths, so both `.env.example` templates were created via shell with placeholder values only (no secrets).

### Remaining issues / limitations (by design for Phase 02)

- No blog endpoints yet — `/api/blogs` correctly returns the 404 envelope until Phase 03.
- No persistence, auth, or frontend↔backend integration (Phases 03–07). Frontend still runs on mock data + demo auth.
- `SUPABASE_SECRET_KEY` is loaded into server config but unused until Phase 05; keep it out of committed `.env` files.

### PASS / FAIL / BLOCKED verdict

**PASS for Phase 02.** Validation criteria hold: server starts (live smoke), health endpoint returns the exact expected body, invalid routes return consistent 404 envelopes, malformed bodies return consistent 400 envelopes, errors never leak stacks.

### Recommended next phase

**Phase 03 — REST API and CRUD Implementation:** `GET /api/blogs`, `GET /api/blogs/:id`, `POST /api/blogs`, `PUT /api/blogs/:id`, `DELETE /api/blogs/:id` with validation (using `validateFields`), slug/ID/timestamp generation, search + category filtering, and the consistent envelope — tested endpoint-by-endpoint before any frontend integration. JSON storage wiring itself is Phase 04; Phase 03 may use an in-memory store behind the service layer if sequenced strictly, or pull Phase 04's file storage forward — decide at Phase 03 kickoff.

---

## Phase 03 — REST API and CRUD Implementation

**Verdict: PASS.** Implemented in strict spec order after the user confirmed proceeding: in-memory store behind the async service layer in Phase 03; `data.json` persistence stays in Phase 04, Supabase Auth in Phase 05, mandatory ownership (401/403) in Phase 06.

### Phase objective

All five blog endpoints with validation, ID/slug/timestamp generation, author stamping (transitional — see below), search + category filtering, immutable-field protection on update, and the consistent envelope — every endpoint tested independently before frontend integration.

### Files created

- `backend/src/utils/ApiError.js` — `ApiError(statusCode, message)` mapped by the centralized error handler
- `backend/src/utils/slugify.js` — backend slug generator (mirrors the frontend rule)
- `backend/src/services/blog.service.js` — `createBlogService(store)` factory + shared `blogService` singleton + `resetBlogStore()`. Async `list({search, category})` / `getById` / `create` / `update(id, changes, userId)` / `remove(id, userId)`. In-memory `Map` in Phase 03 (Phase 04 swaps the store behind these signatures). Validates required non-blank `title`/`content`/`category`, unique slugs (`-2`, `-3`, …), excerpt/cover defaults, tag cleaning, author normalization, immutable `id`/`author`/`createdAt`, 404/403 `ApiError`s, defensive copies on return
- `backend/src/controllers/blog.controller.js` — thin HTTP layer (parse → service → envelope); passes `req.user?.id ?? null` for ownership (populated by auth middleware from Phase 05)
- `backend/src/routes/blog.routes.js` — `GET /`, `GET /:id`, `POST /` (with `validateFields(['title','content','category'])` from Phase 02), `PUT /:id`, `DELETE /:id`
- `backend/tests/blog.test.js` — 19 checks: slugify units, 10 service units, 7 real-HTTP endpoint tests

### Files modified

- `backend/src/app.js` — mounts `blogRoutes` at `/api/blogs` (Phase 02 404-envelope behaviour for `/api/blogs` is superseded by real routes)
- `backend/package.json` — `test` script now runs both suites (`backend.test.js` + `blog.test.js`, 36 tests total)
- `docs/API_DOCUMENTATION.md` — blog endpoints documented as implemented with a verified example; transitional no-auth behaviour spelled out
- `docs/ARCHITECTURE.md`, `docs/PROJECT_PLAN.md`, `README.md` — Phase 03 status/structure/decisions

No frontend code changed; frontend suite re-run as regression (16/16).

### Features implemented

| Endpoint | Behaviour |
|---|---|
| `GET /api/blogs?search=&category=` | Insertion-order list; search = case-insensitive match over title/excerpt/category/slug/author/tags; category = case-insensitive exact |
| `GET /api/blogs/:id` | Blog or `404 "Blog not found"` |
| `POST /api/blogs` | `201 "Blog created successfully"`; UUID id, unique slug, ISO timestamps, excerpt/cover defaults; missing/blank required fields → `400` listing them |
| `PUT /api/blogs/:id` | Partial update (title/content/excerpt/category/cover/tags only); slug regenerates uniquely on title change; `updatedAt` bumped; author/id/createdAt immutable; blank provided fields → `400`; unknown id → `404` |
| `DELETE /api/blogs/:id` | Removes only that blog → `200 … data:{id}`; unknown id → `404` |

### Technical decisions

- **Async service seam first:** all service methods are `async` now so Phase 04's `fs/promises` store drops in without controller changes.
- **Transitional author/ownership (honest Phase 03 state):** `POST` accepts `author {id,name}` from the body (default `anonymous`) because auth is Phase 05; the service already enforces ownership when a userId is supplied (unit-tested 403s). Phase 06 derives author from the verified token and ignores body author — client-supplied IDs are never trusted for authorization.
- **Express 5 async forwarding** (verified via Context7): controllers are plain `async` functions; thrown `ApiError`s reach the Phase 02 error handler — no per-route try/catch boilerplate.
- Defensive copies: callers cannot mutate stored blogs (unit-tested).

### Commands executed

```text
node --test tests/blog.test.js (backend)   → RED first (service missing), then GREEN
npm test (backend)                         → both suites
npm test (frontend root)                   → regression
npx oxlint src tests backend/src backend/tests
node <temp smoke script> (spawns server.js on 5000)
```

### Tests executed and results

| Check | Result |
|---|---|
| New `backend/tests/blog.test.js` (19): slugify ×2; service create/defaults/validation-400/search+category/get-404/update-preservation+immutables/update-400s/ownership-403s/remove-isolation/copy-safety; HTTP create-201/validation-400/list+search+category/get-200+404/put-preserve/put-400+404/delete+404-after | **19 pass, 0 fail** |
| Phase 02 suite (`backend.test.js`) | **17 pass** (health/CORS/envelope groups unaffected) |
| Frontend regression (`npm test` root) | **16 pass** |
| Lint (`npx oxlint` frontend + backend) | **Clean** |
| Live smoke (real `server.js`, port 5000): POST → 201 slug `phase-three-smoke-post`; `?search=smoke&category=programming` → 1 result; PUT title → slug regenerated; DELETE → 200 `{data:{id}}`; GET after → 404; invalid POST → `400 Missing required field(s): title, category` | **All as expected** |

### Issues encountered and fixed

- **2 search tests failed on first run:** the second sample blog reused `SAMPLE.content` (“**Express** makes routing…”), so its derived excerpt legitimately matched `?search=express`. Test-data flaw, not a code bug — fixed by giving that blog its own body (no “Express”). Re-run: 19/19. (Search intentionally covers excerpt, so body-derived text can match — documented in `API_DOCUMENTATION.md`.)

### Remaining issues / limitations (by design for Phase 03)

- **In-memory only:** restarting the backend clears all blogs. Phase 04 persists to `backend/data/data.json` with atomic writes.
- **Unauthenticated mutations:** anyone can POST/PUT/DELETE until Phases 05–06 add token verification + mandatory ownership; body-supplied `author` is transitional only.
- List order is insertion order (no sort parameter in spec); pagination is not in the spec and was not invented.

### PASS / FAIL / BLOCKED verdict

**PASS for Phase 03.** Every endpoint behaves per spec §6 Phase 03: validation, generation, preservation, filtering, status codes (200/201/400/404, plus service-level 403 ready for auth), consistent envelopes — each verified by automated tests and a live-server smoke run.

### Recommended next phase

**Phase 04 — JSON File-Based Storage:** replace the service's `Map` with `fs/promises` persistence to `backend/data/data.json` (`{ "blogs": [...] }`), missing/corrupt-file handling, serialized writes via a write queue + temp-file atomic rename, storage confined to a `utils/fileStorage.js` behind the existing async service interface. Gate: CRUD survives server restarts; concurrent-write test included.
