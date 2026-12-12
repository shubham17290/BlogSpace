import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from './ApiError.js';

// JSON file storage for the { "blogs": [...] } dataset (spec §5/Phase 04).
//
// Safety properties:
// - Writes are serialized through an in-process queue, so concurrent
//   mutations cannot interleave file writes or corrupt the dataset.
// - Each write goes to a temporary sibling file and is then rename()d
//   over the target (atomic on the same filesystem), so a crash mid-write
//   can never leave a half-written data file behind.
// - A missing file reads as an empty dataset; the first write creates
//   parent directories and the file. An empty file also reads as empty.
// - Invalid JSON or a wrong top-level shape is a loud 500, never a
//   silent data reset.

export function createFileStorage(filePath) {
  if (!filePath) throw new TypeError('createFileStorage requires a filePath');

  let writeQueue = Promise.resolve();

  function writeAll(blogs) {
    const task = writeQueue.then(async () => {
      await mkdir(path.dirname(filePath), { recursive: true });
      const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
      await writeFile(tmpPath, `${JSON.stringify({ blogs }, null, 2)}\n`, 'utf8');
      await rename(tmpPath, filePath);
    });
    // Keep the queue alive for the next write even if this one fails;
    // the caller still receives the rejection via `task`.
    writeQueue = task.catch(() => {});
    return task;
  }

  async function readAll() {
    let raw;
    try {
      raw = await readFile(filePath, 'utf8');
    } catch (err) {
      if (err?.code === 'ENOENT') return [];
      throw err;
    }

    if (!raw.trim()) return [];

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new ApiError(500, 'Blog storage file contains invalid JSON');
    }

    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.blogs)) return parsed.blogs;
    throw new ApiError(500, 'Blog storage file is corrupted: expected { "blogs": [...] }');
  }

  return { filePath, readAll, writeAll };
}
