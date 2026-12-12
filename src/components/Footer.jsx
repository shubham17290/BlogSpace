import { Feather } from 'lucide-react';
import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Feather size={18} aria-hidden="true" />
            </span>
            BlogSpace
          </Link>
          <p className="footer-tagline">Thoughts worth reading, written by people worth hearing.</p>
        </div>

        <nav className="footer-links" aria-label="Footer">
          <Link to="/">Home</Link>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/create">Write a story</Link>
          <Link to="/login">Log in</Link>
          <Link to="/signup">Sign up</Link>
        </nav>
      </div>
      <div className="container footer-bottom">
        <small>© {CURRENT_YEAR} BlogSpace. All stories belong to their authors.</small>
      </div>
    </footer>
  );
}
