# BlogSpace API Documentation

> **Status: Phases 02–06 code implemented** (health + persisted blog CRUD + Supabase token verification, `GET /users/me`, and protected mutations with owner-only edit/delete — verified by 70 automated backend tests and live anonymous/bogus-token rejection). A live *valid-token* cycle (real signup → create/edit/delete) is still pending the project's email rate-limit reset (429) — see `IMPLEMENTATION_REPORT.md`.

Base URL (development): `http://localhost:5000/api`

All responses use the envelope `{ "success": bool, "message": string, "data": ... }` (`data` omitted when there is none, e.g. health).

## Implemented endpoints

- `GET /health` — `{ "success": true, "message": "BlogSpace API is running" }` ✅ Phase 02
- `GET /blogs` — list blogs (insertion order). Query: `?search=` (case-insensitive match over title, excerpt, category, slug, author name, tags), `?category=` (case-insensitive exact match). ✅ Phase 03
- `GET /blogs/:id` — one blog, or `404 { "success": false, "message": "Blog not found" }` ✅ Phase 03
- `POST /blogs` — **protected** (verified Bearer token required; `401` missing/invalid, `503` unconfigured). Required (non-blank strings): `title`, `content`, `category`. Optional: `excerpt` (defaults from content), `cover` (defaults to a seeded placeholder image), `tags` (array of strings). The `author` is **always derived from the verified token** — any `author` in the request body is ignored. Generates UUID `id`, unique `slug` (duplicates get `-2`, `-3`, …), `createdAt`/`updatedAt`. → `201 { "success": true, "message": "Blog created successfully", "data": {…blog} }`. Missing/blank required fields → `400` listing them. ✅ Phases 03 + 06
- `PUT /blogs/:id` — **protected, owner only**. Partial update of `title`, `content`, `excerpt`, `category`, `cover`, `tags` only; `id`, `author`, `createdAt` immutable; title change regenerates a unique slug; `updatedAt` bumped. Blank provided fields → `400`; unknown id → `404`; non-owner (verified) → `403 "You do not own this blog"`. → `200 "Blog updated successfully"`. ✅ Phases 03 + 06
- `DELETE /blogs/:id` — **protected, owner only**. Removes only that blog → `200 { "success": true, "message": "Blog deleted successfully", "data": { "id": "…" } }`; unknown id → `404`; non-owner → `403`. ✅ Phases 03 + 06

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

## Authorization behaviour (Phase 06)

- All blog mutations require a verified Bearer token (checked before body validation); reads (`GET` list/one, `/health`, `/users/me` rules aside) stay public.
- Identity comes **only** from the verified token (`req.user`): blog `author` is stamped from it on create (body `author` ignored — spoofing has no effect), and edit/delete enforce ownership against it (`403`). Client-supplied user ids are never trusted.
- Pre-authorization transitional blogs (e.g. `author: "anonymous"` created before Phase 06) match no token user and are therefore not editable/deletable via the API — the secure default.
- Blogs persist to `backend/data/data.json` (`{ "blogs": [...] }`, Phase 04) behind the async service interface and survive restarts. Storage path overridable via `DATA_FILE_PATH`. Writes are serialized and atomic (temp file + rename); a corrupted data file surfaces as a loud `500` instead of silently discarding data. Note the spec's deployment limitation: JSON-file storage suits local development — production hosts with ephemeral filesystems need persistent disk/a database (Phase 09).

## Planned endpoints

None outstanding in the current spec — remaining work is frontend↔backend integration (Phase 07), hardening/QA (Phase 08), and deployment (Phase 09).

## Errors

Same envelope with `success: false`: 400 validation/malformed JSON, 401 unauthenticated/invalid token, 403 not owner, 404 not found, 500 server error (generic message in production, no stack traces sent), 503 auth not configured.
