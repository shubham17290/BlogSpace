# BlogSpace API Documentation

> **Status: Phase 02 implemented** (health + envelope/error semantics, verified by automated tests and a live-server smoke test). CRUD lands in Phase 03. Anything below marked planned does not exist until its phase report says so.

Base URL (development): `http://localhost:5000/api`

## Implemented endpoints

Public:

- `GET /health` — `{ "success": true, "message": "BlogSpace API is running" }` ✅ Phase 02 (verified)

Foundation behaviour (Phase 02):

- CORS allows config origins only (default `FRONTEND_URL=http://localhost:5173`); other origins receive no `Access-Control-Allow-Origin` header.
- Unmatched routes (any method/path) → `404 { "success": false, "message": "Route not found: <METHOD> <path>" }`.
- Malformed JSON request bodies → `400 { "success": false, "message": "Invalid JSON in request body" }`.

## Planned endpoints
- `GET /blogs` — list blogs; supports `?search=` and `?category=` (Phase 03)
- `GET /blogs/:id` — one blog (Phase 03)

Protected (`Authorization: Bearer <Supabase access token>`):

- `POST /blogs` — create (authenticated users; author from verified token) (Phases 03/06)
- `PUT /blogs/:id` — update (owner only) (Phases 03/06)
- `DELETE /blogs/:id` — delete (owner only) (Phases 03/06)
- `GET /users/me` — current verified user (Phases 05/06)

## Response format (all endpoints)

```json
{
  "success": true,
  "message": "Blog created successfully",
  "data": { "id": "unique-blog-id", "title": "Learning Express" }
}
```

Errors use the same envelope with `success: false` and an appropriate status: 400 validation/malformed JSON (implemented), 401 unauthenticated (Phase 06), 403 not owner (Phase 06), 404 not found (implemented), 500 server error (implemented; generic message in production, no stack traces sent). Full CRUD request/response examples are added in Phase 03 with verified test results.
