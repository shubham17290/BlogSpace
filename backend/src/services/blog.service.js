import { randomUUID } from 'node:crypto';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/slugify.js';

// Blog service (Phases 03–04).
//
// Storage seam: the service keeps an in-memory index refreshed from a
// storage adapter ({ readAll, writeAll }) and persists every mutation
// through it. Production wiring passes the JSON file storage
// (utils/fileStorage.js, backend/data/data.json); unit tests use the
// in-memory adapter below. Controllers never touch storage directly.
//
// Author handling is transitional until Phase 05/06: callers may pass
// author {id, name} (Phase 06 derives it from the verified token and
// ignores any client-supplied value). Ownership on update/remove is
// enforced whenever a userId is supplied (req.user?.id once auth lands).

const ANONYMOUS_AUTHOR = { id: 'anonymous', name: 'Anonymous' };

function cloneBlog(blog) {
  return { ...blog, author: { ...blog.author }, tags: [...blog.tags] };
}

function createMemoryStorage() {
  let records = [];
  return {
    readAll: async () => records.map((blog) => cloneBlog(blog)),
    writeAll: async (blogs) => {
      records = blogs.map((blog) => cloneBlog(blog));
    },
  };
}

function cleanRequiredString(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(400, `${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

function cleanTags(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((tag) => typeof tag !== 'string')) {
    throw new ApiError(400, 'tags must be an array of strings');
  }
  return value.map((tag) => tag.trim()).filter(Boolean);
}

function defaultExcerpt(content) {
  return content.length > 140 ? `${content.slice(0, 140)}…` : content;
}

function normalizeAuthor(author) {
  if (author === undefined || author === null) return { ...ANONYMOUS_AUTHOR };

  if (typeof author === 'string') {
    const name = author.trim();
    if (!name) throw new ApiError(400, 'author name must not be blank');
    return { id: `legacy-${slugify(name)}`, name };
  }

  if (typeof author === 'object') {
    const name = typeof author.name === 'string' ? author.name.trim() : '';
    if (!name) throw new ApiError(400, 'author.name is required when author is provided');
    const id = author.id != null && String(author.id).trim() ? String(author.id) : `user-${slugify(name)}`;
    return { id, name };
  }

  throw new ApiError(400, 'author must be an object with id and name');
}

/** Keep only records that can be blogs; the rest are dropped on load. */
function normalizeStoredBlog(record) {
  if (!record || typeof record !== 'object') return null;
  if (record.id == null || String(record.id) === '') return null;
  if (typeof record.title !== 'string' || !record.title.trim()) return null;
  if (typeof record.content !== 'string' || !record.content.trim()) return null;
  if (!record.author || typeof record.author.name !== 'string') return null;

  return {
    ...record,
    id: String(record.id),
    slug: typeof record.slug === 'string' && record.slug ? record.slug : slugify(record.title),
    author: {
      id: record.author.id != null ? String(record.author.id) : `user-${slugify(record.author.name)}`,
      name: record.author.name,
    },
    tags: Array.isArray(record.tags) ? record.tags.filter((tag) => typeof tag === 'string') : [],
    // Optional display fields: default them so legacy rows stored before
    // these fields existed can never crash list filtering/search below.
    category: typeof record.category === 'string' ? record.category : '',
    excerpt: typeof record.excerpt === 'string' ? record.excerpt : '',
  };
}

export function createBlogService(storage = createMemoryStorage()) {
  const store = new Map();

  // Reload from storage at the start of every operation. A load-once index
  // is correct for a single long-lived process (JSON file mode), but on
  // serverless hosting each warm instance would keep serving its stale
  // snapshot after another instance writes. The dataset is small, so a
  // full reload per operation is the correct trade-off here.
  async function refreshFromStorage() {
    const records = await storage.readAll();
    const next = new Map();
    for (const record of records) {
      const blog = normalizeStoredBlog(record);
      if (blog) next.set(blog.id, blog);
    }
    store.clear();
    for (const [id, blog] of next) store.set(id, blog);
  }

  /**
   * Persist the current index; restore the snapshot if the write fails.
   * The snapshot's ids are forwarded so storage adapters (Supabase) delete
   * only rows this instance actually replaced — rows another serverless
   * instance wrote concurrently are not in the snapshot and survive.
   */
  async function persistOrRollback(snapshot) {
    try {
      await storage.writeAll([...store.values()].map(cloneBlog), [...snapshot.keys()]);
    } catch (err) {
      store.clear();
      for (const [id, blog] of snapshot) store.set(id, blog);
      throw err;
    }
  }

  function uniqueSlug(baseSlug, excludeId = null) {
    let candidate = baseSlug;
    let counter = 2;
    while ([...store.values()].some((blog) => blog.slug === candidate && blog.id !== excludeId)) {
      candidate = `${baseSlug}-${counter}`;
      counter += 1;
    }
    return candidate;
  }

  function assertOwnership(blog, userId) {
    if (userId != null && String(userId) !== blog.author.id) {
      throw new ApiError(403, 'You do not own this blog');
    }
  }

  function findOrThrow(id) {
    const blog = store.get(String(id));
    if (!blog) throw new ApiError(404, 'Blog not found');
    return blog;
  }

  // Serialize operations per instance: refresh → mutate → persist must be
  // atomic locally, otherwise concurrent creates on this instance would
  // each reload before the others persist and overwrite each other.
  let operationQueue = Promise.resolve();
  function runExclusive(operation) {
    const task = operationQueue.then(operation, operation);
    operationQueue = task.catch(() => {});
    return task;
  }

  const operations = {
    /** All blogs in insertion order, with optional search/category filters. */
    async list({ search, category } = {}) {
      await refreshFromStorage();
      let blogs = [...store.values()];

      const categoryNeedle = typeof category === 'string' ? category.trim().toLowerCase() : '';
      if (categoryNeedle) {
        blogs = blogs.filter((blog) => blog.category.toLowerCase() === categoryNeedle);
      }

      const searchNeedle = typeof search === 'string' ? search.trim().toLowerCase() : '';
      if (searchNeedle) {
        blogs = blogs.filter((blog) =>
          [blog.title, blog.excerpt, blog.category, blog.slug, blog.author.name, ...blog.tags]
            .join(' ')
            .toLowerCase()
            .includes(searchNeedle),
        );
      }

      return blogs.map(cloneBlog);
    },

    async getById(id) {
      await refreshFromStorage();
      return cloneBlog(findOrThrow(id));
    },

    async create(input = {}) {
      await refreshFromStorage();
      const title = cleanRequiredString(input.title, 'title');
      const content = cleanRequiredString(input.content, 'content');
      const category = cleanRequiredString(input.category, 'category');

      const slug = uniqueSlug(slugify(title));
      const now = new Date().toISOString();
      const excerpt =
        typeof input.excerpt === 'string' && input.excerpt.trim()
          ? input.excerpt.trim()
          : defaultExcerpt(content);
      const cover =
        typeof input.cover === 'string' && input.cover.trim()
          ? input.cover.trim()
          : `https://picsum.photos/seed/${slug}/1200/800`;

      const blog = {
        id: randomUUID(),
        title,
        slug,
        excerpt,
        content,
        category,
        author: normalizeAuthor(input.author),
        cover,
        tags: cleanTags(input.tags),
        createdAt: now,
        updatedAt: now,
      };

      const snapshot = new Map(store);
      store.set(blog.id, blog);
      await persistOrRollback(snapshot);
      return cloneBlog(blog);
    },

    /**
     * Partial update: only title/content/excerpt/category/cover/tags may
     * change. id, author and createdAt are immutable; slug regenerates
     * (uniquely) when the title changes.
     */
    async update(id, changes = {}, userId = null) {
      await refreshFromStorage();
      const existing = findOrThrow(id);
      assertOwnership(existing, userId);

      const next = { ...existing, author: { ...existing.author }, tags: [...existing.tags] };
      const has = (field) => Object.prototype.hasOwnProperty.call(changes, field);

      if (has('title')) {
        next.title = cleanRequiredString(changes.title, 'title');
        next.slug = uniqueSlug(slugify(next.title), existing.id);
      }
      if (has('content')) next.content = cleanRequiredString(changes.content, 'content');
      if (has('category')) next.category = cleanRequiredString(changes.category, 'category');
      if (has('excerpt')) {
        next.excerpt =
          typeof changes.excerpt === 'string' && changes.excerpt.trim()
            ? changes.excerpt.trim()
            : defaultExcerpt(next.content);
      }
      if (has('cover') && typeof changes.cover === 'string' && changes.cover.trim()) {
        next.cover = changes.cover.trim();
      }
      if (has('tags')) next.tags = cleanTags(changes.tags);

      next.updatedAt = new Date().toISOString();
      const snapshot = new Map(store);
      store.set(existing.id, next);
      await persistOrRollback(snapshot);
      return cloneBlog(next);
    },

    async remove(id, userId = null) {
      await refreshFromStorage();
      const existing = findOrThrow(id);
      assertOwnership(existing, userId);

      const snapshot = new Map(store);
      store.delete(existing.id);
      await persistOrRollback(snapshot);
      return { id: existing.id };
    },

    /** Test/maintenance helper: clear memory and persist the empty dataset. */
    async reset() {
      store.clear();
      await storage.writeAll([]);
    },
  };

  return {
    list: (...args) => runExclusive(() => operations.list(...args)),
    getById: (...args) => runExclusive(() => operations.getById(...args)),
    create: (...args) => runExclusive(() => operations.create(...args)),
    update: (...args) => runExclusive(() => operations.update(...args)),
    remove: (...args) => runExclusive(() => operations.remove(...args)),
    reset: (...args) => runExclusive(() => operations.reset(...args)),
  };
}
