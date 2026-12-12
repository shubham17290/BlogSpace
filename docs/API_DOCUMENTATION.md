# BlogSpace API Documentation

> **Status: Phases 02–05 code implemented** (health + persisted blog CRUD + Supabase token verification / `GET /users/me`, verified by automated tests; bogus tokens proven rejected by the real Auth server live). A live *successful* signup/session is currently blocked by the project's email rate limit (429) — see `IMPLEMENTATION_REPORT.md`. Mandatory auth on blog mutations lands in Phase 06.

Base URL (development): `http://localhost:5000/api`

All responses use the envelope `{ "success": bool, "message": string, "data": ... }` (`data` omitted when there is none, e.g. health).

## Implemented endpoints

- `GET /health` — `{ "success": true, "message": "BlogSpace API is running" }` ✅ Phase 02
- `GET /blogs` — list blogs (insertion order). Query: `?search=` (case-insensitive match over title, excerpt, category, slug, author name, tags), `?category=` (case-insensitive exact match). ✅ Phase 03
- `GET /blogs/:id` — one blog, or `404 { "success": false, "message": "Blog not found" }` ✅ Phase 03
- `POST /blogs` — create. Required (non-blank strings): `title`, `content`, `category`. Optional: `excerpt` (defaults from content), `cover` (defaults to a seeded placeholder image), `tags` (array of strings), `author` `{id, name}` (transitional — see Phase notes). Generates UUID `id`, unique `slug` (duplicates get `-2`, `-3`, …), `createdAt`/`updatedAt`. → `201 { "success": true, "message": "Blog created successfully", "data": {…blog} }`. Missing/blank required fields → `400` listing them. ✅ Phase 03
- `PUT /blogs/:id` — partial update of `title`, `content`, `excerpt`, `category`, `cover`, `tags` only; `id`, `author`, `createdAt` immutable; title change regenerates a unique slug; `updatedAt` bumped. Blank provided fields → `400`; unknown id → `404`. → `200 "Blog updated successfully"`. ✅ Phase 03
- `DELETE /blogs/:id` — removes only that blog → `200 { "success": true, "message": "Blog deleted successfully", "data": { "id": "…" } }`; unknown id → `404`. ✅ Phase 03

Foundation behaviour (Phase 02):

- CORS allows config origins only (default `FRONTEND_URL=http://localhost:5173`); other origins receive no `Access-Control-Allow-Origin` header.
- Unmatched routes (any method/path) → `404 { "success": false, "message": "Route not found: <METHOD> <path>" }`.
- Malformed JSON request bodies → `400 { "success": false, "message": "Invalid JSON in request body" }`.

### Verified example (Phase 03 live smoke test)

```http
POST /api/blogs
{ "title": "Phase Three Smoke Post", "content": "…", "category": "Programming",
  "author": { "id": "smoke-user", "name": "Smoke Tester" } }

201 { "success": true, "message": "Blog created successfully",
      "data": { "id": "f20d732b-…", "slug": "phase-three-smoke-post", … } }

GET /api/blogs?search=smoke&category=programming   → 200, data: [ that blog ]
PUT /api/blogs/:id  { "title": "… Edited" }        → 200, slug regenerated
DELETE /api/blogs/:id                              → 200, data: { "id": "…" }
GET /api/blogs/:id  (after delete)                 → 404 "Blog not found"
POST /api/blogs { "content": "no title" }          → 400 "Missing required field(s): title, category"
```

## Implemented: current user (Phase 05)

- `GET /users/me` — requires `Authorization: Bearer <Supabase access token>`, verified against the Auth server (`auth.getUser`) → `200 { "success": true, "message": "Current user retrieved successfully", "data": { "id", "email", "name" } }`. Missing/malformed header → `401 "Authentication required"`; invalid/expired token → `401 "Invalid or expired token"`; auth unconfigured on the server → `503`. Verified by automated tests (injected verifier) and live bogus-token rejection; valid-token live check pending the project email rate-limit reset.

## Transitional behaviour (until Phase 06)

Authentication exists (Phase 05) but **blog mutations are not protected yet** (Phase 06):

- `POST /blogs` still accepts `author` from the request body (or defaults to `{ "id": "anonymous", "name": "Anonymous" }`). Phase 06 derives the author **only** from the verified Supabase token and ignores client-supplied author data — never trust it for security decisions.
- The service layer already enforces ownership when a user id is supplied (`403 "You do not own this blog"`); controllers pass `req.user?.id`, which is `null` on blog routes until Phase 06 mounts requireAuth there. Phase 06 makes these checks mandatory.
- Blogs persist to `backend/data/data.json` (`{ "blogs": [...] }`, Phase 04) behind the async service interface and survive restarts. Storage path overridable via `DATA_FILE_PATH`. Writes are serialized and atomic (temp file + rename); a corrupted data file surfaces as a loud `500` instead of silently discarding data. Note the spec's deployment limitation: JSON-file storage suits local development — production hosts with ephemeral filesystems need persistent disk/a database (Phase 09).

## Planned endpoints (protected)

Requests must include `Authorization: Bearer <Supabase access token>`:

- `POST /blogs` — authenticated only (Phase 06 hardening of the Phase 03 endpoint)
- `PUT /blogs/:id` / `DELETE /blogs/:id` — owner only, enforced from the verified token (Phase 06)

## Errors

Same envelope with `success: false`: 400 validation/malformed JSON, 401 unauthenticated (Phase 06), 403 not owner (service-enforced, HTTP-wired in Phase 06), 404 not found, 500 server error (generic message in production, no stack traces sent).
