# BlogSpace Deployment Guide (Phase 09)

Production topology:

```
Browser
  │
  ├─► Vercel (frontend SPA)          https://blogspace-rouge.vercel.app   ✅ DEPLOYED
  │     VITE_API_BASE_URL ──────────────┐
  │     VITE_SUPABASE_* (publishable)   │
  │                                     ▼
  ├─► Render (Express API)           https://blogspace-backend.onrender.com/api   ⏳ steps below
  │     data.json on persistent disk /var/data/data.json
  │
  └─► Supabase Auth (existing project ypcgmmwushqiubaohrjh)
        publishable key in frontend · secret/publishable key server-side only
```

## Current state

- **Frontend deployed ✅** — Vercel project `blogspace` (scope `smourya1046-1794s-projects`), production URL **https://blogspace-rouge.vercel.app**, built from this repo root (`vercel.json` SPA rewrite committed). Preview/deployment URLs are protected by Vercel Authentication; the production alias is public (verified: HTTP 200, deep links like `/blog/…` serve `index.html`).
- **Backend prepared, not yet deployed ⏳** — follow the Render steps below, then point the frontend at it (the deployed frontend currently carries the placeholder API URL `https://blogspace-backend.onrender.com/api`, so the home page shows the API-error/retry state until the backend is live — expected).
- **Supabase Auth** — existing project selected in Phase 05; dashboard steps below.

## 1. Frontend (Vercel) — already done, redeploy reference

Repo config (committed): `vercel.json` (SPA rewrite only — Vite defaults provide build/output; note CLI 62 auto-detects subfolder packages as “services”, so build keys must **not** be pinned top-level), `.vercelignore` (excludes `backend/`, `node_modules`, tests, docs).

Project settings (set via CLI/MCP): framework `vite`, install `npm install`, build `npm run build`, output `dist`.

Production env vars (set on the project; values are the publishable ones — no secrets):

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://ypcgmmwushqiubaohrjh.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | *(publishable key from Supabase dashboard → Settings → API)* |
| `VITE_API_BASE_URL` | `https://blogspace-backend.onrender.com/api` — update to the real Render URL after step 2, then redeploy |

Redeploy after env/code changes:

```bash
npx vercel deploy --prod --yes
```

Rollback: `npx vercel rollback` (previous production deployment) — note rollback disables auto-assignment until the next `vercel promote`/deploy.

## 2. Backend (Render + persistent disk) — to deploy

Blueprint committed at repo root: **`render.yaml`** (service `blogspace-backend`, build `cd backend && npm install`, start `cd backend && npm start`, health check `/api/health`, disk `blogspace-data` mounted at `/var/data`). Note: persistent disks require a **paid instance plan** (starter in the blueprint) — free instances have ephemeral filesystems and `data.json` would be lost on restart/redeploy (the spec §9 limitation).

Steps:

1. Render dashboard → **New → Blueprint** → connect this repo (uses `render.yaml`), or create a Web Service manually: root directory `backend`, build `npm install`, start `npm start`, health check path `/api/health`, add Persistent Disk (mount `/var/data`, ≥1 GB).
2. Set env vars (dashboard, never in git):

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `FRONTEND_URL` | `https://blogspace-rouge.vercel.app` (the exact Vercel origin; comma-separate additional origins) |
   | `DATA_FILE_PATH` | `/var/data/data.json` |
   | `SUPABASE_URL` | `https://ypcgmmwushqiubaohrjh.supabase.co` |
   | `SUPABASE_PUBLISHABLE_KEY` | publishable key (works for `auth.getUser` verification) |
   | `SUPABASE_SECRET_KEY` | optional secret key — preferred when issued; server-only, never in frontend |

   Do **not** set `PORT` manually — Render injects it (the app reads `PORT`).
3. Deploy; confirm `GET https://blogspace-backend.onrender.com/api/health` → `{ "success": true, "message": "BlogSpace API is running" }` (adjust host to the URL Render assigns).
4. If the assigned Render URL differs from the placeholder, update the Vercel env `VITE_API_BASE_URL` to `https://<render-host>/api` and redeploy the frontend (step 1).
5. Restart the Render service once and confirm a blog created beforehand still lists (proves the disk mount).

## 3. Supabase dashboard configuration

Project `ypcgmmwushqiubaohrjh` → **Authentication → URL Configuration**:

- **Site URL:** `https://blogspace-rouge.vercel.app`
- **Redirect URLs (append, don't replace existing apps' URLs):**
  - `https://blogspace-rouge.vercel.app/**`
  - `http://localhost:5173/**` (local dev)
- **Email confirmation:** currently ON (Phase 07 QA signup awaits its link). For frictionless dev signups you may disable confirmation in Auth settings, or click the link sent to `blogspace.qa.1797075319553@gmail.com`. Watch the email rate limit (429s seen in Phase 05) — configure custom SMTP for production volumes.
- **API keys:** publishable key is safe in the frontend bundle/env; keep any secret/service-role key only in the Render env (backend verification prefers it when set). Never commit real `.env` files (both are git-ignored).

## 4. Post-deploy verification checklist

```bash
curl https://blogspace-backend.onrender.com/api/health
curl https://blogspace-backend.onrender.com/api/blogs          # public 200
curl https://blogspace-rouge.vercel.app/                        # 200 HTML
curl https://blogspace-rouge.vercel.app/blog/anything           # 200 (SPA rewrite)
```

Browser: register → confirm email if prompted → log in → create a story (author must be your account) → edit → dashboard lists it → delete → log out → visiting `/create` logged-out redirects to login. Restart the Render service and confirm the story list persists (disk check).

## 5. Local development recap

```bash
npm run dev            # frontend :5173 (root)
cd backend && npm run dev   # backend :5000
```

Frontend env in `.env.local` (git-ignored), backend env in `backend/.env` (git-ignored); templates are `.env.example` files. Restart Vite after env changes.

## Storage limitation (spec §9) — production reminder

`data.json` is a learning-grade store: it needs the persistent disk above and a **single** backend instance (the write queue serializes in-process). For multi-instance/scaled production, migrate the service's storage adapter (unchanged interface) to a real database (e.g. Supabase Postgres) — controllers and API contract stay the same.
