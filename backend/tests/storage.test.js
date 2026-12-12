import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { loadConfig } from '../src/config/env.js';
import { createBlogService } from '../src/services/blog.service.js';
import { createFileStorage } from '../src/utils/fileStorage.js';

const SAMPLE = {
  title: 'Persistent Post',
  content: 'This post must survive a backend restart.',
  category: 'Programming',
  author: { id: 'user-1', name: 'Ada Lovelace' },
};

const tempDirs = [];

async function tempStorageFile() {
  const dir = await mkdtemp(join(tmpdir(), 'blogspace-storage-'));
  tempDirs.push(dir);
  return { dir, filePath: join(dir, 'nested', 'data.json') };
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function hasStatus(statusCode) {
  return (err) => {
    assert.equal(err.statusCode, statusCode);
    return true;
  };
}

describe('loadConfig data file path', () => {
  test('defaults to backend/data/data.json', () => {
    const { dataFilePath } = loadConfig({});
    assert.match(dataFilePath.replaceAll('\\', '/'), /backend\/data\/data\.json$/);
  });

  test('honours DATA_FILE_PATH override', () => {
    assert.equal(loadConfig({ DATA_FILE_PATH: '/tmp/custom-blogs.json' }).dataFilePath, '/tmp/custom-blogs.json');
  });
});

describe('fileStorage', () => {
  test('readAll returns [] when the file does not exist yet', async () => {
    const { filePath } = await tempStorageFile();
    const storage = createFileStorage(filePath);
    assert.deepEqual(await storage.readAll(), []);
  });

  test('writeAll creates parent directories and round-trips { blogs }', async () => {
    const { filePath } = await tempStorageFile();
    const storage = createFileStorage(filePath);
    const blogs = [{ id: 'b1', title: 'Stored' }];

    await storage.writeAll(blogs);

    assert.deepEqual(JSON.parse(await readFile(filePath, 'utf8')), { blogs });
    assert.deepEqual(await storage.readAll(), blogs);
  });

  test('concurrent writeAll calls are serialized and leave no temp files', async () => {
    const { dir, filePath } = await tempStorageFile();
    const storage = createFileStorage(filePath);

    await Promise.all([0, 1, 2, 3, 4].map((i) => storage.writeAll([{ id: `b${i}` }])));

    // The last queued write wins, and the file is always valid JSON.
    assert.deepEqual(JSON.parse(await readFile(filePath, 'utf8')), { blogs: [{ id: 'b4' }] });

    const entries = await readdir(join(dir, 'nested'));
    assert.deepEqual(entries.filter((name) => name.endsWith('.tmp')), []);
  });

  test('an empty file is treated as an empty dataset', async () => {
    const { filePath } = await tempStorageFile();
    const storage = createFileStorage(filePath);
    await storage.writeAll([]);
    await writeFile(filePath, '', 'utf8');
    assert.deepEqual(await storage.readAll(), []);
  });

  test('invalid JSON rejects with a 500 storage error', async () => {
    const { filePath } = await tempStorageFile();
    const storage = createFileStorage(filePath);
    await storage.writeAll([]);
    await writeFile(filePath, '{not json', 'utf8');

    await assert.rejects(storage.readAll(), (err) => {
      assert.equal(err.statusCode, 500);
      assert.match(err.message, /invalid json/i);
      return true;
    });
  });

  test('a JSON file without a blogs array rejects as corrupted', async () => {
    const { filePath } = await tempStorageFile();
    const storage = createFileStorage(filePath);
    await storage.writeAll([]);
    await writeFile(filePath, JSON.stringify({ nope: true }), 'utf8');

    await assert.rejects(storage.readAll(), (err) => {
      assert.equal(err.statusCode, 500);
      assert.match(err.message, /corrupt/i);
      return true;
    });
  });
});

describe('file-backed blog service', () => {
  test('created blogs survive a service restart (new instance, same file)', async () => {
    const { filePath } = await tempStorageFile();

    const first = createBlogService(createFileStorage(filePath));
    const created = await first.create({ ...SAMPLE });

    // Simulate a backend restart: brand-new storage + service objects.
    const second = createBlogService(createFileStorage(filePath));
    const reloaded = await second.getById(created.id);
    assert.equal(reloaded.title, SAMPLE.title);
    assert.deepEqual(reloaded.author, SAMPLE.author);
    assert.equal((await second.list()).length, 1);
  });

  test('updates and deletes persist across restarts', async () => {
    const { filePath } = await tempStorageFile();

    const first = createBlogService(createFileStorage(filePath));
    const created = await first.create({ ...SAMPLE });
    await first.update(created.id, { title: 'Persistent Post Edited' });

    const second = createBlogService(createFileStorage(filePath));
    assert.equal((await second.getById(created.id)).title, 'Persistent Post Edited');

    await second.remove(created.id);
    const third = createBlogService(createFileStorage(filePath));
    assert.deepEqual(await third.list(), []);
  });

  test('concurrent creates all persist and the file stays valid', async () => {
    const { filePath } = await tempStorageFile();
    const service = createBlogService(createFileStorage(filePath));

    await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        service.create({ ...SAMPLE, title: `Concurrent Post ${i}` }),
      ),
    );

    assert.equal((await service.list()).length, 10);
    const onDisk = JSON.parse(await readFile(filePath, 'utf8'));
    assert.equal(onDisk.blogs.length, 10);

    const restarted = createBlogService(createFileStorage(filePath));
    assert.equal((await restarted.list()).length, 10);
  });

  test('a corrupted data file surfaces as a 500 ApiError on read', async () => {
    const { filePath } = await tempStorageFile();
    const storage = createFileStorage(filePath);
    await storage.writeAll([]);
    await writeFile(filePath, 'garbage!!!', 'utf8');

    const service = createBlogService(createFileStorage(filePath));
    await assert.rejects(service.list(), hasStatus(500));
  });

  test('a failed write rolls back the in-memory change', async () => {
    const failingStorage = {
      readAll: async () => [],
      writeAll: async () => {
        throw new Error('disk full');
      },
    };
    const service = createBlogService(failingStorage);

    await assert.rejects(service.create({ ...SAMPLE }), /disk full/);
    assert.deepEqual(await service.list(), []);
  });
});
