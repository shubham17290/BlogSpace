import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

export default function NotFound() {
  return (
    <div className="container narrow">
      <EmptyState title="404 — Page not found" message="The page you are looking for does not exist or may have moved.">
        <Link to="/" className="btn btn-primary">
          Back to home
        </Link>
      </EmptyState>
    </div>
  );
}
