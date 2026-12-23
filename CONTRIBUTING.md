# Contributing to BlogSpace

Thanks for your interest in BlogSpace — a full-stack blogging app with a
React + Vite frontend, a Node.js + Express API, and Supabase Auth + Postgres
in production. Contributions of all sizes are welcome: bug fixes, tests,
documentation, and small features.

## Getting started

You need Node.js 22 (the version CI runs) and npm.

Frontend (repository root):

```bash
npm ci
npm run dev        # http://localhost:5173
```

Backend (`backend/`), or from the repo root with `npm run api` / `npm run api:dev`:

```bash
cd backend
npm ci
npm run dev        # http://localhost:5000 — GET /api/health
```

The frontend needs **both** servers running: it loads stories from the API,
and with the backend down the home page shows a retry-able error state.

## Environment

- Frontend: copy `.env.example` to `.env.local` and fill in
  `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, and
  `VITE_SUPABASE_PUBLISHABLE_KEY`. Restart Vite after changing env files.
  Only the Supabase publishable (anon) key belongs in frontend env.
- Backend: copy `backend/.env.example` to `backend/.env` to override
  `PORT` / `FRONTEND_URL` and set the server-side Supabase values.
- Never commit a real `.env` file or any secret/service key.

## Checks

Run these before opening a pull request — CI runs the same commands:

```bash
npm run lint       # oxlint
npm test           # frontend tests
npm run build      # frontend production build
cd backend && npm test   # backend tests
```

## Pull requests

1. Fork the repository and create a feature branch from `master`
   (for example `fix/short-description` or `feat/short-description`).
2. Keep the change focused; one topic per pull request.
3. Add or update tests when you change behaviour.
4. Make sure lint, tests, and build pass locally (commands above).
5. Open the pull request against `master` and fill in the PR template:
   what changed, why, and how you verified it.

## Reporting bugs and requesting features

Use the issue templates (Bug report / Feature request). For bugs, include
steps to reproduce, what you expected, what actually happened, and your
browser / Node version where relevant. Please do not include secrets,
tokens, or private data in issues.

## License

By contributing, you agree that your contributions will be licensed under
the project's [MIT License](LICENSE).
