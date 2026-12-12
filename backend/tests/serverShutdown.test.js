import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const backendDir = fileURLToPath(new URL('..', import.meta.url));

async function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createNetServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

describe('server shutdown (Phase 09 production readiness)', () => {
  // On Windows, child.kill('SIGTERM') terminates the process without
  // invoking SIGTERM handlers (libuv limitation — verified empirically:
  // exit {code:null, signal:'SIGTERM'} with no handler log). The
  // production target is Linux (Render), where SIGTERM is delivered.
  test(
    'SIGTERM closes the server and exits 0',
    { skip: process.platform === 'win32' ? 'Windows cannot deliver SIGTERM to child handlers; run on Linux (deploy target) to exercise graceful shutdown' : false },
    async () => {
      const port = await freePort();
      const tempDir = await mkdtemp(join(tmpdir(), 'blogspace-shutdown-'));
      const child = spawn(process.execPath, ['src/server.js'], {
        cwd: backendDir,
        env: {
          ...process.env,
          PORT: String(port),
          NODE_ENV: 'test',
          DATA_FILE_PATH: join(tempDir, 'data.json'),
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let output = '';
      child.stdout.on('data', (d) => { output += d; });
      child.stderr.on('data', (d) => { output += d; });

      try {
        // Wait until healthy.
        let healthy = false;
        for (let i = 0; i < 50 && !healthy; i += 1) {
          try {
            healthy = (await fetch(`http://127.0.0.1:${port}/api/health`)).ok;
          } catch { /* retry */ }
          if (!healthy) await new Promise((r) => setTimeout(r, 200));
        }
        assert.equal(healthy, true, `server did not become healthy: ${output}`);

        child.kill('SIGTERM');
        const exit = await Promise.race([
          new Promise((resolve) => child.once('exit', (code, signal) => resolve({ code, signal }))),
          new Promise((resolve) => {
            const timer = setTimeout(() => resolve({ timeout: true }), 8000);
            timer.unref?.();
            return timer;
          }),
        ]);

        assert.equal(exit.timeout, undefined, `server did not exit on SIGTERM: ${output}`);
        assert.equal(exit.code, 0, `expected graceful exit 0, got ${JSON.stringify(exit)}: ${output}`);
        assert.match(output, /shutting down/i);
      } finally {
        child.kill('SIGKILL');
        await rm(tempDir, { recursive: true, force: true });
      }
    },
  );
});
