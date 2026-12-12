import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import LoadingSpinner from './components/LoadingSpinner';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './hooks/useAuth';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import { blogApi } from './services/blogApi';

// Non-home pages load on demand; Suspense shows LoadingSpinner meanwhile
// (and is the same fallback used while API data loads).
const BlogDetails = lazy(() => import('./pages/BlogDetails'));
const CreateBlog = lazy(() => import('./pages/CreateBlog'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const EditBlog = lazy(() => import('./pages/EditBlog'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));

export default function App() {
  // Phase 07: blogs come from the Express API (mock/localStorage retired).
  // The list is fetched once on mount; mutations update local state from
  // the server response so the UI never needs a refetch to stay correct.
  const [blogs, setBlogs] = useState(null);
  const [blogsError, setBlogsError] = useState('');
  const [notice, setNotice] = useState('');
  const { user, signOut, isLoading: isAuthLoading } = useAuth();

  const loadBlogs = useCallback(async () => {
    try {
      const data = await blogApi.listBlogs();
      setBlogsError('');
      setBlogs(data ?? []);
    } catch (err) {
      setBlogs([]);
      setBlogsError(err.message || 'Failed to load stories.');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = (await blogApi.listBlogs()) ?? [];
        if (cancelled) return;
        setBlogsError('');
        setBlogs(data);
      } catch (err) {
        if (cancelled) return;
        setBlogs([]);
        setBlogsError(err.message || 'Failed to load stories.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleLogout = () => {
    void signOut();
  };

  const handleCreate = async (payload) => {
    const blog = await blogApi.createBlog(payload);
    setBlogs((current) => [blog, ...(current ?? [])]);
    setNotice('Your story was published.');
    return blog;
  };

  const handleUpdate = async (id, payload) => {
    const blog = await blogApi.updateBlog(id, payload);
    setBlogs((current) => (current ?? []).map((item) => (item.id === blog.id ? blog : item)));
    setNotice('Changes saved.');
    return blog;
  };

  const handleDelete = async (id) => {
    await blogApi.deleteBlog(id);
    setBlogs((current) => (current ?? []).filter((blog) => blog.id !== id));
    setNotice('Story deleted.');
  };

  if (isAuthLoading || blogs === null) {
    return <LoadingSpinner label="Loading BlogSpace…" />;
  }

  return (
    <Suspense fallback={<LoadingSpinner label="Loading BlogSpace…" />}>
      <Routes>
        <Route element={<MainLayout user={user} onLogout={handleLogout} notice={notice} />}>
          <Route index element={<Home blogs={blogs} user={user} error={blogsError} onRetry={() => void loadBlogs()} />} />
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
                <CreateBlog onCreate={handleCreate} />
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
