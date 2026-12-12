# BlogSpace API Documentation

> **Status: not implemented yet.** The API lands in Phase 02 (health check) and Phase 03 (CRUD). This file records the agreed contract so later phases implement against it. Nothing below exists until its phase report says so.

Base URL (development): `http://localhost:5000/api`

## Planned endpoints

Public:

- `GET /health` — `{ "success": true, "message": "BlogSpace API is running" }` (Phase 02)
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

Errors use the same envelope with `success: false` and an appropriate status: 400 validation, 401 unauthenticated, 403 not owner, 404 not found, 500 server error. Full request/response examples are added in Phase 03 with verified test results.
