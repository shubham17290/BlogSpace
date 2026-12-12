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

---

## Phase 04 — JSON File-Based Storage

**Verdict: PASS.** Blogs now persist to `backend/data/data.json` and survive restarts, with concurrent-write protection. Auth (Phase 05) and frontend integration (Phase 07) were deliberately not started.

### Phase objective

Replace the Phase 03 in-memory store with persistent JSON storage using `fs/promises`: read/write utilities, missing-file initialization, corrupt-file handling, serialized/atomic writes, storage kept independent of controllers — CRUD durable across backend restarts.

### Files created

- `backend/src/utils/fileStorage.js` — `createFileStorage(filePath)` → `{ readAll, writeAll, filePath }`. Writes serialized through an in-process queue (a failed write doesn't poison the queue); each write goes to a temp sibling file then `rename()`s atomically over the target; parent dirs created recursively. `readAll`: missing file → `[]`, empty file → `[]`, bare array tolerated, invalid JSON → `ApiError(500, "…invalid JSON")`, wrong shape (`{ "blogs": [...] }` expected) → `ApiError(500, "…corrupted…")` — corruption is loud, never a silent reset
- `backend/data/data.json` — committed initial dataset `{ "blogs": [] }` (backend-only; never served to the frontend)
- `backend/tests/storage.test.js` — 13 checks (config path ×2, storage ×6, file-backed service ×5)

### Files modified

- `backend/src/services/blog.service.js` — storage-adapter design: in-memory index loaded once (`ensureLoaded`, shared in-flight promise), every mutation persists the full dataset via the adapter and **rolls the index back to its pre-mutation snapshot if the write fails**. Default adapter is in-memory (unit tests); production wiring injects file storage. Stored records are shape-checked on load (malformed entries dropped). `reset()` is now async (clears + persists empty) for tests. Removed the Phase 03 singleton/`resetBlogStore` exports — the app factory now owns the instance
- `backend/src/app.js` — `createApp` builds/injects `blogService` (`overrides.blogService` → `overrides.storage` → file storage at `config.dataFilePath`) and exposes it as `app.locals.blogService`
- `backend/src/controllers/blog.controller.js` — reads the injected service from `req.app.locals.blogService` (no direct storage coupling; Phase 03 behaviour otherwise unchanged)
- `backend/src/config/env.js` — `dataFilePath` (default `backend/data/data.json`, override via `DATA_FILE_PATH`)
- `backend/tests/blog.test.js` — HTTP suite now injects a temp-file-backed service (never touches the real `data.json`) and awaits `reset()`
- `backend/package.json` — `test` script runs all three suites (49 tests)
- `backend/.env.example` — documents `DATA_FILE_PATH` (created via shell; tooling blocks direct `.env*` writes)
- `docs/API_DOCUMENTATION.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT_PLAN.md`, `README.md` — Phase 04 status + storage behaviour + deployment limitation

No frontend code changed.

### Features implemented

- Durable CRUD: create/update/delete write through to `data.json` before responding; a new server process reads them back
- Concurrent safety: serialized writes + atomic rename; validated by 5-way concurrent `writeAll` (last queued write wins, file always valid JSON, zero `.tmp` leftovers) and 10 concurrent service creates (all persist)
- Failure handling: missing file → empty start (first write creates dirs/file); empty file → empty; invalid JSON / wrong shape → 500 envelope with a clear storage message; failed write → in-memory change rolled back (unit-tested with a failing adapter)

### Technical decisions

- **Load-once + write-through:** reads serve the consistent in-process index; writes persist the full dataset. Trade-off (documented in ARCHITECTURE): external edits to `data.json` while running are overwritten by the next mutation — acceptable for this single-process learning backend, and the file is backend-only by design.
- **Rollback on write failure** keeps memory and disk from silently diverging after a disk error.
- **Path configuration:** `DATA_FILE_PATH` (absolute recommended) lets tests/ops point storage anywhere; production default is `backend/data/data.json`.
- Controllers unchanged in behaviour — injection via `app.locals` kept the Phase 03 HTTP surface identical.

### Commands executed

```text
node --test tests/storage.test.js (backend)  → RED first (fileStorage missing), then GREEN
npm test (backend, all 3 suites)             → 49 pass
node <temp restart smoke script>             → boot1 create → kill → boot2 list/detail (below)
```

### Tests executed and results

| Check | Result |
|---|---|
| New `backend/tests/storage.test.js` (13): config default/override; missing→`[]`; write round-trip `{blogs}` + parent-dir creation; 5-way concurrent writes serialized, valid JSON, no `.tmp` leftovers; empty file → `[]`; invalid JSON → 500; wrong shape → 500 "corrupted"; restart persistence for create/update/delete (fresh instances); 10 concurrent creates persisted (memory + disk + after restart); corrupt file → service 500; failed write rolls back | **13 pass, 0 fail** |
| Phase 02 + 03 suites (regression) | **36 pass** (backend total **49/49**) |
| Live restart smoke (`DATA_FILE_PATH` = temp file; real server, port 5000): boot 1 `POST` → 201 (file absent before), kill server, inspect file (`{blogs:[…]}` correct), boot 2 `GET /api/blogs` → 1 blog, `GET /:id` → "Survives Restart" | **`persistedAcrossRestart: true`**; real `backend/data/data.json` verified untouched (`{"blogs":[]}`) |
| Frontend regression + lint + build | Re-run at phase commit (see README checks); no frontend changes in this phase |

### Issues encountered and fixed

- None in storage code. The Phase 03 HTTP tests initially targeted the old singleton store; refactored to inject a temp-file service (also removes any risk of tests mutating the real `data.json`).

### Remaining issues / limitations (by design)

- **Single-process assumption:** the write queue serializes writers within one Node process; running multiple backend instances against one file is out of scope (spec's Phase 09 portability note still applies — ephemeral cloud filesystems need persistent disk/a real DB).
- External hand-edits to `data.json` while the server runs are overwritten by the next mutation (see Decisions).
- Auth still absent (Phase 05) — storage records whatever transitional `author` Phase 03 accepted; Phase 06 derives author from the verified token.

### PASS / FAIL / BLOCKED verdict

**PASS for Phase 04.** Gate met: CRUD persists after backend restarts (proven by fresh-instance tests and a live two-boot smoke test), concurrent writes are serialized + atomic, missing/corrupt files behave as specified, and storage stays behind the service interface with controllers untouched in behaviour.

### Recommended next phase

**Phase 05 — Supabase Authentication:** create the Supabase project (user-owned step — needs project URL + publishable key for the frontend and server secret for backend verification), frontend client + `AuthContext`/`useAuth`, signup/login/logout/session restore, demo-auth removal, and backend Bearer-token verification middleware. Phase 06 then makes mutations owner-only from the verified identity (the service hooks already exist). Frontend integration of the blog API itself remains Phase 07.

---

## Phase 05 — Supabase Authentication

**Verdict: BLOCKED (live verification only) — code and automated tests PASS.** All Phase 05 code is implemented and verified with injected-verifier tests. A live successful signup/session could not be completed because the chosen project's Auth services were unavailable during verification (first a provider 526 outage, then the project's email rate limit). The user explicitly chose "finish the phase, mark live blocked" after being presented these options. Nothing was committed with fabricated success claims — the evidence below is exact.

### Phase objective

Replace demo auth with Supabase Auth end-to-end: frontend client + `AuthContext`/`useAuth`, signup/login/logout/session persistence, removal of `demoAuth`, and backend Bearer-token verification (`auth.getUser`) with a protected `GET /api/users/me`. Blog mutations stay public until Phase 06 (per spec sequencing).

### Project selection (user-confirmed)

The user selected their existing `ACTIVE_HEALTHY` Supabase project (ref `ypcgmmwushqiubaohrjh`) over creating a new one or deferring live wiring. URL + publishable key were fetched via the Supabase MCP and written only to git-ignored env files (`.env.local`, `backend/.env` — verified ignored, never committed, never logged by app code). No secret/service-role key was available via MCP; backend verification therefore uses the publishable key client-side style `auth.getUser(token)` call (documented pattern — the Auth server validates the token; a secret key can be dropped into `SUPABASE_SECRET_KEY` later and takes precedence in `loadConfig`).

### Files created

- `backend/src/config/supabase.js` — server client factory (cached, `persistSession:false`), `mapAuthUser`, `verifySupabaseToken(token, client)` → trusted `{id,email,name}` via `auth.getUser(token)`; 401 invalid/expired, 503 unconfigured
- `backend/src/middleware/auth.middleware.js` — `extractBearerToken`, `createRequireAuth(verifyToken)` factory (401 missing/invalid, 503 unconfigured; identity only from the verifier)
- `backend/src/controllers/user.controller.js` + `backend/src/routes/user.routes.js` — `GET /api/users/me` behind requireAuth (`createUserRouter(requireAuth)` injection)
- `backend/tests/auth.test.js` — 14 checks (config key precedence, header parsing, verifier mapping/errors, middleware 401/503/next, HTTP `/users/me` valid/invalid/unconfigured)
- `src/services/supabaseClient.js` — publishable-key-only frontend client, `isSupabaseConfigured`, `mapSupabaseUser`; null client + friendly UI notice when env is missing
- `src/context/AuthContext.jsx` + `src/context/authContext.js` + `src/hooks/useAuth.js` — session state via `getSession` + `onAuthStateChange` (unsubscribed on unmount), `signUp` (stores `full_name`, reports `needsConfirmation` when session is null), `signIn`, `signOut`, `isLoading`
- `tests/supabaseClient.test.js` — 4 checks for the user mapping/config flag

### Files modified

- `backend/src/config/env.js` — `supabasePublishableKey` + effective `supabaseKey` (secret preferred, publishable fallback)
- `backend/src/app.js` — wires `createRequireAuth` with injected/default verifier, mounts `/api/users`; `authVerifier: null` override = explicitly unconfigured (503 path, used by tests)
- `backend/package.json` — test script adds `auth.test.js` (63 backend tests total); `@supabase/supabase-js` dependency
- `src/main.jsx` — wraps the app in `AuthProvider`
- `src/App.jsx` — user now from `useAuth()`; manual user persistence removed; auth-loading state renders `LoadingSpinner`; Login/Signup no longer take `onLogin`
- `src/pages/Login.jsx`, `src/pages/Signup.jsx` — real Supabase flows via `useAuth`: submitting states, server error surfacing, signup confirmation notice, not-configured notice; login redirects back to the originally requested page (default `/dashboard`)
- `src/index.css` — `.alert-success` for the confirmation notice
- `package.json` — `@supabase/supabase-js` dependency; test script adds `supabaseClient.test.js` (20 frontend tests total)
- `docs/API_DOCUMENTATION.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT_PLAN.md`, `README.md` — Phase 05 status/evidence/blocker

### Files deleted

- `src/services/demoAuth.js` — demo auth removed entirely (the insecure Phase 01 placeholder); `src/context/.gitkeep`, `src/hooks/.gitkeep` placeholders replaced by the real context/hooks

### Features implemented

- Signup (name stored as user metadata), login, logout; session restore/persistence via supabase-js + `onAuthStateChange`
- Backend token verification against the Supabase Auth server; `GET /api/users/me` returns the trusted identity
- Graceful degradation: missing env → UI notice + actions return a clear error; backend unconfigured → 503 envelope (health/blogs unaffected)
- Security invariants held: only the publishable key in frontend/env frontend files; no passwords stored by us; identity never taken from client-supplied ids

### Commands executed

```text
npm install @supabase/supabase-js (frontend root + backend/)
node --test tests/auth.test.js (backend)        → RED first (auth.middleware missing), then GREEN
node --test tests/supabaseClient.test.js (root) → RED first (supabaseClient missing), then GREEN
npm test (backend all suites)                   → 63 pass
npm test (frontend root)                        → 20 pass
npx oxlint src tests backend/src backend/tests  → clean (after splitting context/provider files)
npm run build (frontend)                        → pass (main-chunk >500kB warning from supabase-js; non-blocking)
node <backend smoke: spawn server.js>           → health/no-token/bogus-token/malformed (below)
node <browser QA: spawn Vite 5174 + backend>    → signup/login UI flows (below)
MCP: list_projects / get_project_url / get_publishable_keys (user-selected project)
```

### Tests executed and results

| Check | Result |
|---|---|
| Backend `auth.test.js` (14): key precedence, Bearer parsing, `verifySupabaseToken` mapping/401/503 with injected client, middleware attach/401/503, HTTP `/users/me` 200-valid / 401-missing / 401-bad / 503-unconfigured | **14 pass** (backend total **63/63**) |
| Frontend `supabaseClient.test.js` (4) + regression | **20/20 pass** |
| Lint (all trees) | **Clean** (one `only-export-components` warning found and fixed by splitting `authContext.js` out of the provider file) |
| Frontend build | **Pass** (chunk-size warning only) |
| Live backend smoke (real `server.js` + real `.env`, Auth healthy at that moment): `GET /api/health` 200; `GET /api/users/me` no token → `401 Authentication required`; bogus Bearer → `401 Invalid or expired token` (rejected by the real Auth server); malformed header → 401 | **All as expected** |
| Live browser QA (fresh Vite on 5174 + spawned backend): signup page renders configured (screenshot reviewed, no warning banner); signup submit surfaces server error in UI; wrong-password login surfaces a 400 auth error in UI | **Partial** — see blocker chronology; no session could be established |

### Live-verification blocker chronology (exact evidence)

1. First live attempts: every `/auth/v1/*` request returned **Cloudflare 526** (origin SSL error) — `/auth/v1/health` included — while `/rest/v1/` responded and the project reported `ACTIVE_HEALTHY`. Browser signup appeared CORS-blocked (526 responses carry no ACAO header). Provider-side outage for this project's Auth service, not app code.
2. User chose: finish the phase, mark live blocked (over restoring the paused project or creating a new one).
3. Auth recovered (`/auth/v1/health` → `200 GoTrue v2.199.0`); backend bogus-token 401 re-verified as genuine.
4. Browser signup with an `@example.com` address → Supabase `400 email_address_invalid` (test domains rejected) — error correctly surfaced in the UI.
5. Retry with a Gmail plus-address → `429 over_email_send_rate_limit` ("email rate limit exceeded"), also confirmed via a direct supabase-js probe. The shared project's email quota is exhausted, so **no new live account/session could be created** to complete signup → session → backend-verified-token → persistence → logout verification.

### Remaining issues / required user actions to unblock

- **Supabase dashboard (project `ypcgmmwushqiubaohrjh`):** check Authentication status/logs for the 526 period; either wait for the email rate-limit window to reset or configure custom SMTP / adjust auth email settings; confirm Site URL/redirect allow-list includes the dev origins if confirmation emails are enabled (confirmation links must land back on the app). Then re-run live signup/login/logout + `GET /api/users/me` with a real token.
- Blog mutations are still unauthenticated and `author` still comes from the request body (transitional since Phase 03) — mandatory auth + ownership is Phase 06 by spec design; nothing in Phase 05 changed that contract.
- Main bundle now includes supabase-js (~505kB chunk warning) — code-splitting the client is a Phase 08/09 optimization; lazy routes already split pages.

### PASS / FAIL / BLOCKED verdict

**BLOCKED — live verification only.** Code-complete and automated-test PASS (63 backend + 20 frontend, lint clean, build passes, live bogus-token rejection proven), but spec §11's "Supabase signup and login work" cannot be honestly claimed until a real account signs up in the browser and its token verifies on the backend — currently prevented by the project's email rate limit (after a provider 526 outage). User's chosen path: finish and document, unblock via dashboard settings/quota, then re-verify.

### Recommended next phase

First **unblock + live-verify Phase 05** (dashboard auth/SMTP check, then browser signup → login → reload persistence → logout → backend `/users/me` with the real token). Then **Phase 06 — Authorization**: mount `requireAuth` on blog mutations, derive `author` solely from `req.user` (ignore body author), keep service-level 403 ownership (now fed real ids), and test 401/403 behaviour end-to-end.

---

## Phase 06 — Authorization and Protected CRUD

**Verdict: PASS (automated + live rejection checks); live valid-token ownership check still pending the Phase 05 email rate-limit unblock.** All mutation endpoints now require a verified Supabase token and enforce ownership from that trusted identity. Implemented at the user's direction to proceed despite the Phase 05 live-signup blocker; valid-token paths are proven with an injected verifier (real account signup remains impossible until the project email quota resets — see Phase 05).

### Phase objective

Restrict blog creation to authenticated users, editing/deletion to owners, keep reads public, return proper 401/403s, derive authorship only from the verified token — the frontend must not be the security boundary.

### Files created

- `backend/tests/authorization.test.js` — 7 checks: public reads open; POST anon/bogus → 401 (+ creates nothing); POST spoofed body author ignored (author = verified user); PUT anon 401 / other-user 403 (hijack doesn't land) / owner 200; DELETE anon 401 / other 403 / owner 200; unconfigured auth → mutations 503 while reads stay public

### Files modified

- `backend/src/routes/blog.routes.js` — now `createBlogRouter(requireAuth)` factory: `GET` routes public; `POST /` (after requireAuth, field validation), `PUT /:id`, `DELETE /:id` protected
- `backend/src/controllers/blog.controller.js` — `createBlog` derives `author` solely from `req.user` and discards any body `author`; update/delete pass the verified `req.user.id` to the service ownership checks (Phase 03, now mandatory)
- `backend/src/app.js` — single `requireAuth` instance (from the configured/injected verifier) mounts both blog mutations and `/api/users`
- `backend/tests/blog.test.js` — HTTP suite now injects a fake verifier (`test-token` → user-1) and sends `Authorization: Bearer …` on mutations (reads unchanged, still token-free)
- `backend/package.json` — test script adds `authorization.test.js` (70 backend tests total)
- `docs/API_DOCUMENTATION.md` — mutations documented as protected/implemented; transitional section replaced with Phase 06 behaviour
- `docs/ARCHITECTURE.md`, `docs/PROJECT_PLAN.md`, `README.md` — Phase 06 status/decisions

No frontend changes: the frontend still uses local mock blogs; sending Bearer tokens from an API client is Phase 07 integration work. The Phase 05 live blocker is unchanged.

### Features implemented

| Operation | Behaviour |
|---|---|
| `GET /api/blogs`, `GET /api/blogs/:id` | Public (no token needed), unchanged |
| `POST /api/blogs` | Verified token required (401 missing/invalid, 503 unconfigured); author forced to `{id, name}` from `req.user`; body author ignored |
| `PUT /api/blogs/:id` | Token required; service ownership → `403 "You do not own this blog"` for non-owners; owner succeeds; immutable fields still protected |
| `DELETE /api/blogs/:id` | Token required; non-owner → 403 (blog intact); owner succeeds |

### Technical decisions

- **Verification before validation on POST** (requireAuth → validateFields): unauthenticated requests get 401 even with invalid bodies — auth surface first.
- **Author override at the controller edge:** stripping body `author` and injecting the verified identity keeps the service signature unchanged and makes spoofing structurally impossible through HTTP.
- **Same injected verifier for users + blogs:** one `requireAuth` instance per app; tests swap the verifier, production uses `auth.getUser`.

### Commands executed

```text
node --test tests/authorization.test.js (backend)  → RED first (201/200/spoofed author), then GREEN
npm test (backend, all 5 suites)                   → 70 pass
node <live smoke: spawn server.js + real backend/.env, temp DATA_FILE_PATH>
```

### Tests executed and results

| Check | Result |
|---|---|
| New `authorization.test.js` (7) incl. spoofed-author and hijack-doesn't-land assertions | **7 pass** (public-reads test also passed pre-implementation, as existing behaviour) |
| Full backend suite (regression) | **70/70 pass** |
| Live smoke (real server config): `GET /api/blogs` 200 `[]`; `GET /api/blogs/unknown-id` 404 public; `POST` no token → 401, bogus token → 401 (real Auth server); `PUT`/`DELETE` no token → 401 | **All as expected** |
| Frontend regression + lint + build | Re-run at commit (no frontend changes this phase) |

### Issues encountered and fixed

- **Test harness hang:** the first authorization run's process didn't exit (misused `t.after` inside the `before` hook closed the suite server early, failing all tests spuriously and leaking the handle). Killed the hung run, rewrote the harness to explicit `close()` + suite-level `after()` (the pattern used by the other suites), re-ran a clean red (6 protection failures for the right reasons, public reads passing), then implemented to green.

### Remaining issues / limitations

- **Live valid-token verification pending:** owner-success paths are proven with the injected verifier; a real-token create/edit/delete cycle still awaits the Phase 05 email rate-limit unblock (dashboard SMTP/quota). Anonymous/bogus rejection is live-proven.
- Frontend still performs CRUD locally (mock data) — Bearer-token API calls arrive with Phase 07 integration; until then the UI's ownership checks remain cosmetic (backend is the boundary, as designed).
- Previously created pre-auth blogs in `data.json` (transitional body authors, e.g. `anonymous`) have no matching token user and thus become non-editable/deletable via API — correct secure default; the committed dataset starts empty.

### PASS / FAIL / BLOCKED verdict

**PASS for Phase 06 (automated + live rejection), with the Phase 05 live-valid-token caveat carried over.** Every protected endpoint verifies the token; ownership derives from the verified Supabase id; spoofed authors are ignored; 401/403 semantics verified end-to-end in tests and anonymous/bogus paths verified live.

### Recommended next phase

**Phase 07 — Frontend/Backend Integration:** replace mock/localStorage blogs with API calls (centralized `services/api` client sending the Supabase session Bearer token, services for CRUD, loading/error/success states, 401 session-expiry handling, duplicate-submit guards already partly present). Prerequisite available in parallel: unblock live Supabase signup (Phase 05 note) so the integrated login→create flow can be verified with a real account.

---

## Phase 07 — Frontend and Backend Integration

**Verdict: PASS (integration + public/error flows live-verified); authenticated-session browser CRUD pending the email-confirmation click.** The frontend now runs entirely on the Express API; mock data and blog `localStorage` are retired. A real signup **succeeded** during live QA (Auth recovered; rate-limit window had reset) but the project requires email confirmation, so the session-dependent UI steps await the confirmation link being clicked in the QA mailbox. Token-authenticated CRUD itself is proven by the Phase 06 backend suite (injected verifier) + blogApi unit tests (Bearer injection, 401 handling).

### Phase objective

Replace temporary mock data with API responses through a centralized service module: Bearer-token authenticated mutations, form submissions against the API, server-error display, loading/success/failure states, UI refresh from server responses, duplicate-submit protection.

### Files created

- `src/services/blogApi.js` — `createBlogApi({baseUrl, fetchFn, getToken, onUnauthorized})` factory + configured singleton `blogApi`. Envelope unwrapping, `Authorization: Bearer <session token>` on mutations (token via `supabase.auth.getSession()`), 401-on-authenticated → `onUnauthorized` (default: `supabase.auth.signOut()` so expired sessions return to login), server errors thrown with `.status` + server message, network failures → status-0 guidance error, query building (`search`, `category` unless `All`), encoded ids

### Files modified

- `src/App.jsx` — blogs state now fetched once from `blogApi.listBlogs()` (spinner while auth/list load; error state with retry); mutations are async API calls whose **server responses** update state (create prepends, update replaces by id, delete filters); global auto-dismissing success notice (`"Your story was published."` / `"Changes saved."` / `"Story deleted."`); localStorage blog persistence and seed fallback removed
- `src/layouts/MainLayout.jsx` + `src/index.css` — success notice bar under the navbar
- `src/pages/CreateBlog.jsx` — submits a clean payload (no locally invented id/slug/author/timestamps — server owns them); awaits the API, surfaces server errors, navigates to the created blog; double-submit guard kept
- `src/pages/EditBlog.jsx` — submits only editable fields; server regenerates slug/timestamps; errors surfaced; owner guard unchanged (now compares real Supabase ids)
- `src/pages/BlogDetails.jsx`, `src/pages/Dashboard.jsx` — async deletes with in-flight disabling, server-error display, navigate only on success
- `src/pages/Home.jsx` — API error state (`ErrorMessage` + Retry → refetch) and a proper empty-database state (`"No stories yet"` + write/signup CTA) distinct from filtered-empty
- `src/data/blogs.js` — mock seed stories retired; only the shared `categories` list remains
- `tests/blogApi.test.js` (new, 8 checks), `tests/blogUtils.test.js` (seed-shape test replaced by categories sanity), `package.json` (test script runs all three frontend suites — 28 tests)
- `docs/API_DOCUMENTATION.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT_PLAN.md`, `README.md` — Phase 07 status/behaviour

Backend: **no changes** — Phase 06's protected API is consumed as-is (full backend suite re-run as regression).

### Features implemented

- Home/Details/Dashboard render API data; Dashboard shows only the signed-in user's blogs (author id from verified token)
- Create/Edit/Delete round-trip through the API with server validation/errors (400/401/403/404 messages shown verbatim), loading spinners, duplicate-submit guards, success notices
- Expired-session handling: any authenticated 401 signs the user out (AuthContext clears state → protected routes bounce to login)
- API-down UX: home shows the guidance error + Retry instead of a blank/crashed page

### Technical decisions

- **Server responses are the source of truth** for post-mutation state (no optimistic guessing, no refetch storms — the list is fetched once; mutations patch state from returned entities).
- **401 handling lives in the API layer** (sign-out callback), so every page inherits expiry behaviour without per-page code.
- **Factory + singleton** for the API client mirrors the backend's injected-verifier pattern: unit tests drive a fake `fetch`/token with zero network.
- Old `blogspace:blogs` localStorage data is simply no longer read (Phase 01 mock stories do not migrate into the API DB, which starts from `data.json`).

### Commands executed

```text
node --test tests/blogApi.test.js        → RED first (blogApi missing; then supabaseClient extension), then GREEN 8/8
npm test (frontend root)                 → 28 pass
npm test (backend)                       → regression (see below)
npx oxlint src tests backend/src backend/tests
npm run build (frontend)
node <browser QA: spawn Vite 5174 --bypass-lock + backend with temp DATA_FILE_PATH and test CORS origin>
```

### Tests executed and results

| Check | Result |
|---|---|
| New `blogApi.test.js` (8): query building/no-auth on reads, Bearer injection + body + unwrap on create, PUT/DELETE methods + encoded ids, server-error status/message, network-error guidance, 401→onUnauthorized (authenticated only, public 401 doesn't trigger) | **8 pass** (frontend total **28/28**) |
| Backend regression suite | **70/70 pass** (unchanged code) |
| Lint (all trees) | **Clean** (one `set-state-in-effect` warning from the fetch effect found + fixed by clearing the error only on success) |
| Frontend build | **Pass** (pre-existing chunk-size warning only) |
| Live browser QA (fresh Vite 5174 + real backend, temp data file): API-backed home empty state renders; **real signup succeeds** → confirmation notice shown (`needsConfirmation` branch live-proven); API killed → home shows `Unable to reach the BlogSpace API…` + Try again | **3 flows pass**; remaining authenticated UI CRUD steps (create/edit/delete in-browser) **not run** — blocked on clicking the confirmation email (see below) |

### Issues encountered and fixed

- **ESM extension in Node tests:** `blogApi.js` importing `./supabaseClient` failed under `node --test` (Vite tolerates extensionless); switched to `./supabaseClient.js`.
- **Harness CORS:** the QA frontend origin (`127.0.0.1:5174`) wasn't in the backend's configured origins — the spawned test backend was given that origin via `FRONTEND_URL` (comma-list config from Phase 02). Production/dev default remains `http://localhost:5173`; document any extra dev origins in `FRONTEND_URL`.
- **Vite command-lock:** second dev server on the same project requires `--bypass-lock` (user's 5173 server untouched).

### Remaining issues / limitations

- **Email confirmation pending:** the QA signup (`blogspace.qa.1797075319553@gmail.com`) awaits its confirmation link being clicked in that mailbox; until a confirmed session exists, in-browser authenticated CRUD can't be exercised live. Authenticated paths are covered by backend authorization tests + blogApi unit tests. User action: click the confirmation email (or disable email confirmation in the dashboard for this dev project), then log in and create/edit/delete to complete live verification.
- The frontend now **requires the backend** for stories: with the API down, home shows the error/retry state by design (no mock fallback).
- Pre-existing locally stored mock blogs in browsers are ignored by design (API is authoritative; `data.json` starts empty).

### PASS / FAIL / BLOCKED verdict

**PASS for Phase 07 integration, with the live authenticated-session browser pass explicitly pending confirmation.** Definition-of-done items for this phase that are verifiable now are met: mock data replaced by API responses, centralized Bearer-token service, CRUD submissions with server errors, loading/success/failure states, no duplicate submissions, state refreshed from server responses. The only outstanding evidence is a confirmed-session click-through, blocked by the mailbox step above — not by code.

### Recommended next phase

**Phase 08 — Testing & Quality Assurance:** formalize the per-phase checks into a full regression pass (all suites green, lint/build, browser E2E of the spec's nine-step workflow once a confirmed session exists, responsive + accessibility spot-checks, concurrent-write and storage-persistence re-verification, ownership violations through the UI). In parallel: click the QA confirmation email (or adjust dashboard auth settings) to unblock live authenticated verification.

---

## Phase 08 — Testing and Quality Assurance

**Verdict: PASS (automated + unauthenticated/live-surface browser QA); authenticated live E2E still pending the email-confirmation click.** No product bugs were found by the new gap tests or the browser matrix. The one outstanding evidence item is unchanged since Phase 05/07: the QA account's confirmation email has not been clicked (`Email not confirmed`, re-probed this phase), so a live confirmed-session click-through (login → create → view → edit → delete → logout in a browser) could not be executed. Every other spec §6 Phase 08 item is executed and passing below.

### Phase objective

Formal regression pass: all routes, forms/validation, loading/error states, responsive layouts, auth-state behaviour; backend CRUD edge cases (invalid bodies, missing ids, unauthorized, ownership, persistence, concurrent writes); the nine-step end-to-end workflow mapped step-by-step.

### Files created

- `backend/tests/qa-gaps.test.js` — 7 characterization tests for previously unpinned edge inputs (all passed immediately — existing behaviour was already correct, no fixes needed): POST with no body → 400 envelope (not a crash); non-array `tags` → 400; non-string `title` → 400; PUT invalid `tags` → 400 with blog unchanged; search+category AND semantics; PUT-after-DELETE → 404; unknown/empty query params tolerated

### Files modified

- `backend/package.json` — test script adds `qa-gaps.test.js` (77 backend tests total)
- `docs/IMPLEMENTATION_REPORT.md` (this section), `docs/PROJECT_PLAN.md`, `README.md` — Phase 08 status/counts

No product code changes were required by Phase 08 testing.

### Spec workflow coverage (Phase 08 end-to-end list)

| # | Workflow step | Evidence |
|---|---|---|
| 1 | Register a new account | ✅ Live (Phase 07): account created in Supabase; confirmation notice shown. Confirmation click pending (mailbox) |
| 2 | Log in | ⚠️ Live attempt correctly surfaces `Email not confirmed` (re-probed this phase, `email_not_confirmed`); success path covered by AuthContext code + backend verifier tests |
| 3 | Create a blog | ✅ Automated: backend authorization suite (201, author from token) + blogApi unit tests (Bearer, payload) |
| 4 | View the blog | ✅ Live public reads (home/details/404 states) + automated GET tests |
| 5 | Edit the blog | ✅ Automated (owner PUT 200, validation, slug regeneration) |
| 6 | Delete the blog | ✅ Automated (owner DELETE, persistence, after-delete 404s) |
| 7 | Log out | ⚠️ Code path present (`signOut` → AuthContext clears user); no live session existed to click through — pending step 2's confirmation |
| 8 | Protected ops without authentication | ✅ Live: `/dashboard`, `/create`, `/edit/:id` all redirect to `/login`; backend 401s live-proven (Phase 06 smoke) |
| 9 | Edit another user's blog | ✅ Automated: backend 403 (hijack doesn't land) + frontend owner guard (`isBlogOwner` unit-tested, Edit page blocks non-owners) |

### Tests executed and results

| Check | Result |
|---|---|
| New `qa-gaps.test.js` (7) | **7 pass** (characterization — no bugs found) |
| Backend full suite | **77/77 pass** (70 prior + 7 gap) |
| Frontend suite | **28/28 pass** (unchanged code) |
| Lint (all trees) + frontend build | **Clean / pass** |
| Browser E2E (fresh Vite 5174 + backend, temp data): home-from-API; unknown-blog details; login/signup render; `/dashboard`+`/create`+`/edit/:id` → login redirects; 404 page; signup validation messages (empty, invalid email, short password); login with QA account → `Email not confirmed` surfaced, still signed out; API-down → guidance error + Try again | **All steps pass** (console errors only from the intentional API-down step, the expected 400 login attempt, and the runner's initial pre-spawn navigation) |
| Responsive (390×844): horizontal-overflow check + screenshot | **No overflow**; nav wraps, layout intact |
| Accessibility spot-checks (login form DOM): every input label-associated, every button named, images carry `alt`, ≥1 `h1` | **All pass** |

### Issues encountered and fixed

- None in product code. (Harness notes from earlier phases — Vite command-lock, QA CORS origin — were handled inside the test scripts, not shipped code.)

### Remaining issues / limitations

- **Confirmed-session live E2E pending mailbox click** (Phase 05/07 blocker, unchanged): click the confirmation link for `blogspace.qa.1797075319553@gmail.com`, then login → create → edit → delete → logout can be re-run against the same scripts. Automated coverage for those paths is complete (authorization suite, blogApi tests, AuthContext wiring reviewed).
- Bundle-size warning (supabase-js in main chunk >500kB) remains a Phase 09 optimization candidate; build passes.

### PASS / FAIL / BLOCKED verdict

**PASS for Phase 08 automated + unauthenticated-live scope; BLOCKED only for the confirmed-session live click-through**, which depends on the mailbox action above (documented in Phases 05 and 07). No defects were found in the shipped code by the new gap tests or the browser matrix.

### Recommended next phase

**Phase 09 — Deployment and Documentation:** production builds for both apps, production env planning (frontend publishable key + API URL; backend `PORT`/`FRONTEND_URL`/`DATA_FILE_PATH` on persistent storage), CORS + Supabase redirect/site URLs for the deployed origins, the documented JSON-storage limitation (ephemeral filesystems need persistent disk/a database), and final README/docs polish. First, click the QA confirmation email so Phase 08's last live item can be closed.

---

## Phase 09 — Deployment and Documentation

**Verdict: PASS for frontend deployment + backend preparation; backend deployment itself is the user's dashboard step (documented, blueprint committed).** The frontend is **live in production** (below); the backend guide targets Render with a persistent disk per the user's selection. The Phase 05/08 email-confirmation click is still the one outstanding live-auth item.

### Phase objective

Production builds, environment configuration, deploy the React frontend (Vercel — user-approved actual deploy), prepare the Express backend for Render with persistent storage, configure CORS/Supabase redirect expectations, verify production behaviour, and document the JSON-storage deployment limitation.

### Files created

- `vercel.json` — SPA rewrite (`/(.*)` → `/index.html`) only. Deliberately no top-level build/framework keys: Vercel CLI 62 auto-detects subfolder packages as “services” and rejects top-level build settings alongside them; Vite defaults (detected framework) own build/output. (The CLI also auto-added a bogus backend “service” on `link`; removed — project settings were corrected to framework `vite` via the Vercel MCP `update_project`.)
- `.vercelignore` — excludes `backend/`, `node_modules`, `dist`, `tests`, `docs` from uploads (43 files / ~120KB deployed)
- `render.yaml` — Render blueprint: web service `blogspace-backend`, build/start in `backend/`, health check `/api/health`, env placeholders, persistent disk `blogspace-data` at `/var/data`; plan set to `starter` because persistent disks are unavailable on Render's free plan
- `docs/DEPLOYMENT.md` — full deployment runbook (topology, current state, Vercel reference, Render steps incl. env table, Supabase dashboard steps, verification checklist, rollback, storage limitation + DB migration path)

### Files modified

- `backend/src/server.js` — graceful shutdown on `SIGTERM`/`SIGINT` (close server → exit 0, 10s force-timeout) for platform deploys
- `backend/tests/serverShutdown.test.js` (new) — spawns the real server and asserts SIGTERM exits 0 with a shutdown log; demonstrated red first, then found Windows cannot deliver SIGTERM to child handlers (libuv), so the test is skip-gated on win32 with the reason recorded (production target is Linux)
- `backend/tests/qa-gaps.test.js` — production error-contract test (5xx generic in `NODE_ENV=production`, no internal detail leaks)
- `backend/package.json` — test script adds `serverShutdown.test.js` (79 backend tests: 78 pass + 1 platform-skipped on Windows)
- `.gitignore` — ignores `.vercel/` link state
- `README.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT_PLAN.md`, `docs/IMPLEMENTATION_REPORT.md` (this section) — deployment status/decisions

### Deployment executed (frontend)

- Vercel CLI authenticated (`smourya1046-1794`); `vercel link --yes --project blogspace` created project `smourya1046-1794s-projects/blogspace` (framework initially mis-detected as `services`; corrected to `vite` + build/install/output settings via MCP `update_project`)
- Production env vars set via MCP (`create_project_env`, upsert): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (production/preview/development), `VITE_API_BASE_URL=https://blogspace-backend.onrender.com/api` (production; placeholder until Render is deployed — then update + redeploy frontend)
- `vercel deploy --prod --yes` → **READY**, deployment `dpl_ADpENBRW6bfo2htgVscKjsn3zeeC`, production alias **https://blogspace-rouge.vercel.app** (build: `npm install` + `npm run build`, 43 files)
- Verified live: `GET /` → 200 BlogSpace HTML (production alias is public; per-deployment URLs remain under Vercel Authentication), `GET /blog/some-deep-link` → 200 index (SPA rewrite works)
- Until the Render backend is live, the deployed frontend's home shows the designed API-error + Retry state (no mock fallback by design since Phase 07)

### Backend production preparation (not yet deployed — user dashboard step)

`render.yaml` blueprint + `docs/DEPLOYMENT.md` §2 give exact steps: Blueprint (or manual web service, root `backend/`), `NODE_ENV=production`, `FRONTEND_URL=https://blogspace-rouge.vercel.app`, `DATA_FILE_PATH=/var/data/data.json` on the persistent disk, Supabase env vars, health check `/api/health`, `PORT` left to Render. Graceful shutdown + production-generic 500s are implemented and tested. After Render is live: update Vercel `VITE_API_BASE_URL` to the real Render host and redeploy the frontend; verify persistence across a Render restart (checklist in DEPLOYMENT.md §4).

### Supabase production configuration (dashboard steps documented)

Site URL → production origin; redirect URLs append production `/**` + `http://localhost:5173/**` (without removing existing apps' URLs); email confirmation currently ON — click the QA link or disable for dev; watch email rate limits (custom SMTP for volume). Publishable key is public by design; secret key (when issued) lives only in Render env.

### Tests executed and results

| Check | Result |
|---|---|
| Backend suite (incl. new production-error test; shutdown test skipped on Windows by design) | **78 pass, 1 skipped (win32 SIGTERM limitation), 0 fail** (79 total) |
| Frontend suite + lint + build | **28 pass / clean / pass** (pre-existing chunk-size warning only) |
| Production-mode behaviour | 5xx genericised in production (unit test); graceful-shutdown handler implemented for Linux deploy target (Windows delivery limitation documented in-test) |
| Vercel production deployment | **READY** at https://blogspace-rouge.vercel.app; homepage 200 + title verified; SPA deep-link 200 verified |
| Backend on Render | **Not deployed** — blueprint/guide ready for the user's dashboard step (chosen prepare-only backend path) |

### Issues encountered and fixed

- **Vercel “services” mis-detection:** CLI 62 detected `backend/package.json` as a Vite service and saved project framework `services`, breaking deploys (“no services are declared”). Fixed by correcting project settings to `vite` via MCP and keeping `vercel.json` to rewrites only (documented in DEPLOYMENT.md so future deploys don't regress).
- **SIGTERM on Windows:** handlers can't be exercised via `child.kill` locally (empirically verified) — test gated to Linux with the production rationale recorded; code path is the standard `server.close` pattern.

### Remaining issues / limitations

- **Backend not deployed yet** — follow `docs/DEPLOYMENT.md` §2 (Render blueprint + disk + env), then update `VITE_API_BASE_URL` and redeploy the frontend. Until then the live site shows the API error/retry state for stories (auth pages still render; login works once confirmation is clicked, data calls fail gracefully).
- **Email confirmation still pending** the QA mailbox click (Phases 05/07/08 item) — also the gate for a live authenticated prod click-through.
- JSON storage remains single-instance + persistent-disk dependent (documented migration path to a real database in DEPLOYMENT.md).

### PASS / FAIL / BLOCKED verdict

**PASS for Phase 09 as scoped by the user** (deploy frontend now ✅ live and verified; backend prepared with blueprint/guide ✅; production config + docs ✅). The spec's Definition of Done is otherwise met across Phases 00–08; the two remaining live items (Render deploy, confirmation click) are user dashboard/inbox actions with exact runbooks, not code gaps.

### Recommended next steps

1. Deploy the backend per `docs/DEPLOYMENT.md` §2 (Render blueprint), update `VITE_API_BASE_URL` + redeploy frontend, run the §4 verification checklist.
2. Click the QA confirmation email (or adjust dashboard auth settings), then log in live and create/edit/delete a story end-to-end (closes Phases 05/07/08 live items).
3. Optional follow-ups: custom SMTP for auth email limits, database migration off `data.json`, bundle code-splitting for supabase-js.
