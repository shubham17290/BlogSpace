import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import BlogList from '../components/BlogList';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import { formatDate, getAuthorName, getInitials, getReadTime, isBlogOwner } from '../utils/blogUtils';

export default function BlogDetails({ blogs, user, onDelete }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const blog = blogs.find((item) => String(item.id) === id);

  if (!blog) {
    return (
      <div className="container narrow">
        <EmptyState title="Story not found" message="This story may have been deleted, or the link is broken.">
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
        </EmptyState>
      </div>
    );
  }

  const authorName = getAuthorName(blog);
  const isOwner = isBlogOwner(blog, user);
  const related = blogs.filter((item) => item.category === blog.category && item.id !== blog.id).slice(0, 3);

  const handleDelete = async () => {
    if (isDeleting) return;
    if (!window.confirm(`Delete "${blog.title}"? This cannot be undone.`)) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await onDelete(blog.id);
      navigate('/dashboard');
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete this story. Please try again.');
      setIsDeleting(false);
    }
  };

  return (
    <article className="container narrow">
      <Link to="/" className="back-link">
        ← All stories
      </Link>

      <header className="article-header">
        <span className="badge static">{blog.category}</span>
        <h1>{blog.title}</h1>
        <p className="article-excerpt">{blog.excerpt}</p>
        <div className="blog-meta article-meta">
          <span className="author">
            <span className="avatar small">{getInitials(authorName)}</span>
            {authorName}
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={blog.createdAt}>{formatDate(blog.createdAt)}</time>
          <span aria-hidden="true">·</span>
          <span>{getReadTime(blog.content)}</span>
        </div>

        {isOwner && (
          <div className="article-actions">
            <Link to={`/edit/${blog.id}`} className="btn btn-outline">
              Edit story
            </Link>
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        )}
        <ErrorMessage message={deleteError} />
      </header>

      {blog.cover && <img className="article-cover" src={blog.cover} alt="" />}

      <div className="article-content">
        {blog.content.split(/\n{2,}/).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      {blog.tags?.length > 0 && (
        <ul className="tag-list" aria-label="Tags">
          {blog.tags.map((tag) => (
            <li key={tag}>#{tag}</li>
          ))}
        </ul>
      )}

      {related.length > 0 && (
        <section className="related">
          <h2>More in {blog.category}</h2>
          <BlogList blogs={related} />
        </section>
      )}
    </article>
  );
}
