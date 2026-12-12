import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import { formatDate, getInitials, isBlogOwner } from '../utils/blogUtils';

export default function Dashboard({ blogs, user, onDelete }) {
  const myBlogs = blogs.filter((blog) => isBlogOwner(blog, user));

  const handleDelete = (blog) => {
    if (window.confirm(`Delete "${blog.title}"? This cannot be undone.`)) {
      onDelete(blog.id);
    }
  };

  return (
    <div className="container">
      <section className="dashboard-head">
        <span className="avatar avatar-lg">{getInitials(user.name)}</span>
        <div>
          <p className="eyebrow">Your dashboard</p>
          <h1 className="dashboard-name">{user.name}</h1>
          <p className="dashboard-email">{user.email}</p>
        </div>
        <Link to="/create" className="btn btn-primary btn-lg dashboard-create">
          Write a new story
        </Link>
      </section>

      <p className="dashboard-stats" aria-label="Your publishing stats">
        <strong>{myBlogs.length}</strong> {myBlogs.length === 1 ? 'story' : 'stories'} published by you
      </p>

      {myBlogs.length === 0 ? (
        <EmptyState
          title="You have not published anything yet"
          message="Your stories will appear here once you write your first one."
        >
          <Link to="/create" className="btn btn-primary">
            Create your first story
          </Link>
        </EmptyState>
      ) : (
        <ul className="dashboard-list">
          {myBlogs.map((blog) => (
            <li key={blog.id} className="dashboard-row">
              <div className="dashboard-row-main">
                <span className="badge static">{blog.category}</span>
                <h2>
                  <Link to={`/blog/${blog.id}`}>{blog.title}</Link>
                </h2>
                <p>
                  <time dateTime={blog.createdAt}>{formatDate(blog.createdAt)}</time>
                  {blog.updatedAt !== blog.createdAt && (
                    <>
                      {' · updated '}
                      <time dateTime={blog.updatedAt}>{formatDate(blog.updatedAt)}</time>
                    </>
                  )}
                </p>
              </div>
              <div className="dashboard-row-actions">
                <Link to={`/blog/${blog.id}`} className="btn btn-outline">
                  View
                </Link>
                <Link to={`/edit/${blog.id}`} className="btn btn-outline">
                  Edit
                </Link>
                <button type="button" className="btn btn-danger" onClick={() => handleDelete(blog)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
