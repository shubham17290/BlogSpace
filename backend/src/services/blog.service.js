import { randomUUID } from 'node:crypto';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/slugify.js';

// Phase 03 blog service over an in-memory store. The async method
// signatures are the storage seam: Phase 04 swaps the Map below for
// fs/promises-backed data.json reads/writes without changing callers.
//
// Author handling is transitional until Phase 05/06: callers may pass
// author {id, name} (Phase 06 derives it from the verified token and
// ignores any client-supplied value). Ownership on update/remove is
// enforced whenever a userId is supplied (req.user?.id once auth lands).

const ANONYMOUS_AUTHOR = { id: 'anonymous', name: 'Anonymous' };

function cloneBlog(blog) {
  return { ...blog, author: { ...blog.author }, tags: [...blog.tags] };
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

export function createBlogService(store = new Map()) {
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

  return {
    /** All blogs in insertion order, with optional search/category filters. */
    async list({ search, category } = {}) {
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
      return cloneBlog(findOrThrow(id));
    },

    async create(input = {}) {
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

      store.set(blog.id, blog);
      return cloneBlog(blog);
    },

    /**
     * Partial update: only title/content/excerpt/category/cover/tags may
     * change. id, author and createdAt are immutable; slug regenerates
     * (uniquely) when the title changes.
     */
    async update(id, changes = {}, userId = null) {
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
      store.set(existing.id, next);
      return cloneBlog(next);
    },

    async remove(id, userId = null) {
      const existing = findOrThrow(id);
      assertOwnership(existing, userId);
      store.delete(existing.id);
      return { id: existing.id };
    },

    reset() {
      store.clear();
    },
  };
}

/** Shared instance used by the HTTP controllers. */
export const blogService = createBlogService();

export function resetBlogStore() {
  blogService.reset();
}
