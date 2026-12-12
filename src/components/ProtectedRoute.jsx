import { Navigate, useLocation } from 'react-router-dom';

/**
 * Renders children only for a signed-in user.
 * Otherwise redirects to /login and remembers where the user was headed.
 */
export default function ProtectedRoute({ user, children }) {
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
