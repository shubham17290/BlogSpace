import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import LoadingSpinner from './components/LoadingSpinner';
import ProtectedRoute from './components/ProtectedRoute';
import { seedBlogs } from './data/blogs';
import { useAuth } from './hooks/useAuth';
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
import { normalizeBlogs } from './utils/blogUtils';

const BLOGS_KEY = 'blogspace:blogs';
// Pre-rebrand key (Phase 01 migration): read once as a fallback, then
// everything is written under the BlogSpace key above. (The signed-in
// user is no longer stored by hand — Supabase owns the session.)
const LEGACY_BLOGS_KEY = 'inkwell:blogs';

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

export default function App() {
  // Blogs still live in localStorage until Phase 07 wires the API; the
  // signed-in user comes from Supabase Auth (AuthProvider, Phase 05).
  const [blogs, setBlogs] = useState(loadBlogs);
  const { user, signOut, isLoading: isAuthLoading } = useAuth();

  useEffect(() => {
    localStorage.setItem(BLOGS_KEY, JSON.stringify(blogs));
  }, [blogs]);

  const handleLogout = () => {
    void signOut();
  };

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

  if (isAuthLoading) {
    return <LoadingSpinner label="Loading BlogSpace…" />;
  }

  return (
    <Suspense fallback={<LoadingSpinner label="Loading BlogSpace…" />}>
      <Routes>
        <Route element={<MainLayout user={user} onLogout={handleLogout} />}>
          <Route index element={<Home blogs={blogs} user={user} />} />
          <Route path="blog/:id" element={<BlogDetails blogs={blogs} user={user} onDelete={handleDelete} />} />
          <Route path="login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
          <Route path="signup" element={user ? <Navigate to="/dashboard" replace /> : <Signup />} />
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
