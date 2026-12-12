// Vercel Serverless Function entrypoint (production backend hosting).
//
// vercel.json rewrites every /api/* request to this single function.
// @vercel/node restores the original request path on req.url for rewritten
// invocations, so the Express app's /api/blogs, /api/health and /api/users
// routes match unchanged. Storage is selected in src/app.js via
// BLOG_STORAGE (production: "supabase"; local dev default: the JSON file).
export { default } from '../src/app.js';
