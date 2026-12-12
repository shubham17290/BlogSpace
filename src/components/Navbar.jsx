import { Feather, LayoutDashboard, PenLine } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { getInitials } from '../utils/blogUtils';
import ThemeToggle from './ThemeToggle';

const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Feather size={18} aria-hidden="true" />
          </span>
          BlogSpace
        </Link>

        <nav className="nav-links" aria-label="Primary">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" className={linkClass}>
                <LayoutDashboard size={16} aria-hidden="true" /> Dashboard
              </NavLink>
              <NavLink to="/create" className={linkClass}>
                <PenLine size={16} aria-hidden="true" /> Write
              </NavLink>
            </>
          )}
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          {user ? (
            <>
              <span className="nav-user" title={user.email}>
                <span className="avatar">{getInitials(user.name)}</span>
                {user.name}
              </span>
              <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
              <Link to="/signup" className="btn btn-primary">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
