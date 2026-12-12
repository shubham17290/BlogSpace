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
