# BlogSpace Project Plan

Source of truth: the master spec (`BLOGSPACE — Complete Full-Stack Blogging Application`). Principle: **BUILD → TEST → VERIFY → DOCUMENT → PROCEED**. One phase at a time; each phase ends with the report in `docs/IMPLEMENTATION_REPORT.md`.

## Phase status

| Phase | Scope | Gate / validation | Status |
|---|---|---|---|
| 00 | Repo & environment setup | Frontend + backend start; clean git status after initial commit (backend start moves to Phase 02 — frontend-only scope confirmed by user) | ✅ Done |
| 01 | React frontend foundation, mock data, frontend-only CRUD | No broken routes, no console errors, responsive, forms accept input | ✅ Done |
| 02 | Express backend foundation (`GET /api/health`, CORS, error handling) | Health endpoint works; 404s consistent | ✅ Done |
| 03 | REST CRUD (`GET/POST/PUT/DELETE /api/blogs[/:id]`) | Every endpoint tested independently (Postman/curl) | ✅ Done (in-memory store; `data.json` is Phase 04, auth Phase 05/06) |
| 04 | JSON storage via `fs/promises`, atomic writes, write queue | Data survives restarts; concurrent-write safety | ✅ Done |
| 05 | Supabase Auth (signup/login/logout/session, token verification) | Works end-to-end; invalid/expired tokens rejected | ⚠️ Code + automated tests done; live signup BLOCKED by project email rate limit (after a provider 526 outage) — see implementation report |
| 06 | Authorization: owner-only edit/delete, 401/403 semantics | Ownership violations rejected by backend | ✅ Done (valid-token live check pending Phase 05 rate-limit unblock) |
| 07 | Frontend ↔ backend integration | Mock data replaced by API; loading/error/success states | ✅ Done (live in-browser authenticated CRUD pending email-confirmation click) |
| 08 | Testing & QA | Full workflow: register → login → CRUD → logout → unauthorized attempts | ✅ Done (77 backend + 28 frontend tests, browser matrix/responsive/a11y pass; confirmed-session live click-through pending email-confirmation click) |
| 09 | Deployment & docs | Production builds, env vars, CORS, redirect URLs; JSON-storage limitation documented | ✅ Frontend LIVE on Vercel (blogspace-rouge.vercel.app); backend prepared for Render (blueprint + guide) — deploy is a dashboard step |

## Non-negotiable rules carried into every phase

1. Controllers/services/storage stay separated; storage never touches controllers directly.
2. Validate all incoming API data; consistent `{ success, message, data }` responses.
3. Never trust client-supplied user IDs for authorization (Phase 06).
4. No secrets in the repo; `.env` ignored, only `.env.example` committed.
5. Never claim a test passed without running it; keep this plan and the implementation report in sync.
6. Preserve working features; ask before destructive operations.
