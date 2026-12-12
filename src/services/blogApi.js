import { supabase } from './supabaseClient.js';

// Centralized BlogSpace API client (Phase 07).
//
// - Every request goes through `request()`: base URL from
//   VITE_API_BASE_URL, JSON bodies, and the standard
//   { success, message, data } envelope unwrapped to `data`.
// - Authenticated calls attach the current Supabase access token as a
//   Bearer header. A 401 on an authenticated call triggers
//   `onUnauthorized` (default: sign the expired session out) so the UI
//   returns to the login flow instead of failing mysteriously.
// - Server errors throw an Error carrying `.status` and the server
//   message; network failures throw status 0 with guidance.

const viteEnv = import.meta.env ?? {};
const DEFAULT_BASE_URL = viteEnv.VITE_API_BASE_URL?.trim() || 'http://localhost:5000/api';

async function defaultGetToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function defaultOnUnauthorized() {
  if (supabase) await supabase.auth.signOut();
}

export function createBlogApi({
  baseUrl = DEFAULT_BASE_URL,
  fetchFn = (...args) => fetch(...args),
  getToken = defaultGetToken,
  onUnauthorized = defaultOnUnauthorized,
} = {}) {
  const base = String(baseUrl).replace(/\/+$/, '');

  async function request(path, { method = 'GET', body, auth = false } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    if (auth) {
      const token = await getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
      response = await fetchFn(`${base}${path}`, {
        method,
        headers,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    } catch {
      const err = new Error('Unable to reach the BlogSpace API. Check that the backend is running and try again.');
      err.status = 0;
      throw err;
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (auth && response.status === 401) {
      await onUnauthorized();
    }

    if (!response.ok || payload?.success === false) {
      const err = new Error(payload?.message || `Request failed (${response.status})`);
      err.status = response.status;
      throw err;
    }

    return payload?.data;
  }

  return {
    listBlogs({ search, category } = {}) {
      const params = new URLSearchParams();
      if (search?.trim()) params.set('search', search.trim());
      if (category && category !== 'All') params.set('category', category);
      const query = params.toString();
      return request(`/blogs${query ? `?${query}` : ''}`);
    },

    getBlog(id) {
      return request(`/blogs/${encodeURIComponent(id)}`);
    },

    createBlog(payload) {
      return request('/blogs', { method: 'POST', body: payload, auth: true });
    },

    updateBlog(id, payload) {
      return request(`/blogs/${encodeURIComponent(id)}`, { method: 'PUT', body: payload, auth: true });
    },

    deleteBlog(id) {
      return request(`/blogs/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });
    },
  };
}

export const blogApi = createBlogApi();
