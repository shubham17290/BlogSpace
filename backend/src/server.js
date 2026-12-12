import app from './app.js';
import { loadConfig } from './config/env.js';

const { port, nodeEnv } = loadConfig();

const server = app.listen(port, () => {
  console.log(`BlogSpace API listening on http://localhost:${port} (${nodeEnv})`);
});

server.on('error', (err) => {
  console.error('Failed to start BlogSpace API:', err.message);
  process.exit(1);
});

// Graceful shutdown for hosting platforms (Render/Vercel-style SIGTERM):
// stop accepting new connections, let in-flight requests (including
// their storage writes) finish, then exit 0. Force-exit after 10s.
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}, shutting down BlogSpace API...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref?.();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
