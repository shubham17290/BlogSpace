// Environment configuration for the BlogSpace API.
// `dotenv/config` loads backend/.env (if present) into process.env before
// loadConfig() runs. Tests pass an explicit env object instead.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

const DEFAULT_PORT = 5000;
const DEFAULT_FRONTEND_ORIGINS = ['http://localhost:5173'];
const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DEFAULT_DATA_FILE = path.join(BACKEND_ROOT, 'data', 'data.json');

function parsePort(value) {
  const port = Number.parseInt(value, 10);
  return Number.isInteger(port) && port > 0 ? port : DEFAULT_PORT;
}

function parseOrigins(value) {
  if (!value) return [...DEFAULT_FRONTEND_ORIGINS];
  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length ? origins : [...DEFAULT_FRONTEND_ORIGINS];
}

/**
 * Pure config loader (injectable env for tests).
 * SUPABASE_* values are read here on the server only; they are not used
 * until Phase 05 and must never be exposed to the frontend.
 */
export function loadConfig(env = process.env) {
  return {
    port: parsePort(env.PORT),
    nodeEnv: env.NODE_ENV?.trim() || 'development',
    frontendOrigins: parseOrigins(env.FRONTEND_URL),
    // Phase 04 JSON storage file; override with an absolute DATA_FILE_PATH in tests/ops.
    dataFilePath: env.DATA_FILE_PATH?.trim() || DEFAULT_DATA_FILE,
    // Storage driver: 'file' (local dev default, dataFilePath above) or
    // 'supabase' (serverless/production: public.blogspace_blogs table via
    // the secret key). Anything else falls back to 'file'.
    storageDriver: env.BLOG_STORAGE?.trim().toLowerCase() === 'supabase' ? 'supabase' : 'file',
    supabaseUrl: env.SUPABASE_URL?.trim() || '',
    supabaseSecretKey: env.SUPABASE_SECRET_KEY?.trim() || '',
    supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY?.trim() || '',
    // Key used for server-side token verification: the secret key when
    // set, otherwise the publishable key (auth.getUser works with either;
    // a secret key must never leave the server).
    supabaseKey: env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_PUBLISHABLE_KEY?.trim() || '',
    // Dedicated storage account for BLOG_STORAGE=supabase when no secret
    // key is available: the client signs in with these server-side-only
    // credentials and RLS restricts table writes to this account's email.
    supabaseStorageEmail: env.SUPABASE_STORAGE_EMAIL?.trim() || '',
    supabaseStoragePassword: env.SUPABASE_STORAGE_PASSWORD?.trim() || '',
  };
}
