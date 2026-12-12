// Pure helpers for the BlogSpace blog shape (see spec §5).
// A blog is: { id, title, slug, excerpt, content, category,
//              author: { id, name }, createdAt, updatedAt, cover, tags }

export function slugify(title) {
  const slug = String(title ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'untitled';
}

export function getReadTime(content) {
  const words = String(content ?? '').trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 200))} min read`;
}

export function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value ?? '')
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function getAuthorName(blog) {
  const author = blog?.author;
  if (typeof author === 'string' && author.trim()) return author;
  if (author && typeof author.name === 'string' && author.name.trim()) return author.name;
  return 'Unknown author';
}

export function getAuthorId(blog) {
  const author = blog?.author;
  if (author && typeof author === 'object' && author.id) return String(author.id);
  return null;
}

export function getInitials(name) {
  return String(name ?? '').trim().charAt(0).toUpperCase() || 'A';
}

/** True when the signed-in user owns this blog (Phase 01: demo identity). */
export function isBlogOwner(blog, user) {
  if (!blog || !user) return false;
  const authorId = getAuthorId(blog);
  return authorId !== null && authorId === String(user.id ?? '');
}

export function createBlogId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `blog-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeAuthor(author) {
  if (author && typeof author === 'object' && author.name) {
    return {
      id: author.id ? String(author.id) : `legacy-${slugify(author.name)}`,
      name: String(author.name),
    };
  }
  if (typeof author === 'string' && author.trim()) {
    return { id: `legacy-${slugify(author)}`, name: author };
  }
  return { id: 'unknown', name: 'Unknown author' };
}

function toIsoTimestamp(value, fallbackToNow = true) {
  const date = new Date(value);
  if (!Number.isNaN(date.getTime())) return date.toISOString();
  return fallbackToNow ? new Date().toISOString() : null;
}

/**
 * Coerce any stored record into the spec §5 shape.
 * Migrates legacy records (numeric id, string author, `date`) so saved
 * Phase 01 demo data survives the BlogSpace rebrand. Returns null for
 * records that cannot be a blog (missing title or content).
 */
export function normalizeBlog(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const title = String(raw.title ?? '').trim();
  const content = String(raw.content ?? '').trim();
  if (!title || !content) return null;

  const slug = raw.slug ? slugify(raw.slug) : slugify(title);
  const createdAt = toIsoTimestamp(raw.createdAt ?? raw.date);
  const updatedAt = toIsoTimestamp(raw.updatedAt, false) ?? createdAt;

  return {
    id: raw.id != null && String(raw.id) !== '' ? String(raw.id) : createBlogId(),
    title,
    slug,
    excerpt: String(raw.excerpt ?? '').trim() || `${content.slice(0, 140)}…`,
    content,
    category: String(raw.category ?? '').trim() || 'General',
    author: normalizeAuthor(raw.author),
    createdAt,
    updatedAt,
    cover: String(raw.cover ?? '').trim() || `https://picsum.photos/seed/${slug}/1200/800`,
    tags: Array.isArray(raw.tags) ? raw.tags.filter((tag) => typeof tag === 'string') : [],
  };
}

export function normalizeBlogs(records) {
  if (!Array.isArray(records)) return [];
  return records.map(normalizeBlog).filter(Boolean);
}
