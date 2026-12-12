/** URL-safe slug for a blog title; falls back to "untitled". */
export function slugify(title) {
  const slug = String(title ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'untitled';
}
