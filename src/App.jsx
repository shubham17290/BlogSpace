import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import LoadingSpinner from './components/LoadingSpinner';
import ProtectedRoute from './components/ProtectedRoute';
import { seedBlogs } from './data/blogs';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import NotFound from './pages/NotFound';

// Non-home pages load on demand; Suspense shows LoadingSpinner meanwhile
// (and is the same fallback Phase 07 uses while API data loads).
const BlogDetails = lazy(() => import('./pages/BlogDetails'));
const CreateBlog = lazy(() => import('./pages/CreateBlog'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const EditBlog = lazy(() => import('./pages/EditBlog'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
import { demoUserId } from './services/demoAuth';
import { normalizeBlogs } from './utils/blogUtils';

const BLOGS_KEY = 'blogspace:blogs';
const USER_KEY = 'blogspace:user';
// Pre-rebrand keys (Phase 01 migration): read once as a fallback, then
// everything is written under the BlogSpace keys above.
const LEGACY_BLOGS_KEY = 'inkwell:blogs';
const LEGACY_USER_KEY = 'inkwell:user';

function readStored(key, legacyKey) {
  try {
    const raw = localStorage.getItem(key) ?? localStorage.getItem(legacyKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadBlogs() {
  const saved = normalizeBlogs(readStored(BLOGS_KEY, LEGACY_BLOGS_KEY));
  return saved.length ? saved : seedBlogs;
}

function loadUser() {
  const saved = readStored(USER_KEY, LEGACY_USER_KEY);
  if (!saved || typeof saved !== 'object' || !saved.email) return null;
  // Legacy demo users have no id; derive the same id the demo auth uses.
  return { ...saved, id: saved.id || demoUserId(saved.email) };
}

export default function App() {
  // Phase 01 reads from localStorage lazily on first render (which also
  // migrates any legacy Inkwell-shaped data via normalizeBlogs). Phase 07
  // swaps these initializers for API fetches behind LoadingSpinner.
  const [blogs, setBlogs] = useState(loadBlogs);
  const [user, setUser] = useState(loadUser);

  useEffect(() => {
    localStorage.setItem(BLOGS_KEY, JSON.stringify(blogs));
  }, [blogs]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }, [user]);

  const handleLogin = (account) => setUser(account);
  const handleLogout = () => setUser(null);

  const handleCreate = (blog) => {
    setBlogs((current) => {
      let slug = blog.slug;
      let counter = 2;
      while (current.some((item) => item.slug === slug)) {
        slug = `${blog.slug}-${counter}`;
        counter += 1;
      }
      return [{ ...blog, slug }, ...current];
    });
    return blog.id;
  };

  const handleUpdate = (id, changes) => {
    setBlogs((current) =>
      current.map((blog) =>
        blog.id === id ? { ...blog, ...changes, updatedAt: changes.updatedAt || new Date().toISOString() } : blog,
      ),
    );
  };

  const handleDelete = (id) => {
    setBlogs((current) => current.filter((blog) => blog.id !== id));
  };

  return (
    <Suspense fallback={<LoadingSpinner label="Loading BlogSpace…" />}>
      <Routes>
        <Route element={<MainLayout user={user} onLogout={handleLogout} />}>
          <Route index element={<Home blogs={blogs} user={user} />} />
          <Route path="blog/:id" element={<BlogDetails blogs={blogs} user={user} onDelete={handleDelete} />} />
          <Route path="login" element={user ? <Navigate to="/dashboard" replace /> : <Login onLogin={handleLogin} />} />
          <Route path="signup" element={user ? <Navigate to="/dashboard" replace /> : <Signup onLogin={handleLogin} />} />
          <Route
            path="dashboard"
            element={
              <ProtectedRoute user={user}>
                <Dashboard blogs={blogs} user={user} onDelete={handleDelete} />
              </ProtectedRoute>
            }
          />
          <Route
            path="create"
            element={
              <ProtectedRoute user={user}>
                <CreateBlog user={user} onCreate={handleCreate} />
              </ProtectedRoute>
            }
          />
          <Route
            path="edit/:id"
            element={
              <ProtectedRoute user={user}>
                <EditBlog blogs={blogs} user={user} onUpdate={handleUpdate} />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
