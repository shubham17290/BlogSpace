import { Link } from 'react-router-dom';
import { formatDate, getAuthorName, getInitials, getReadTime } from '../utils/blogUtils';

export default function BlogCard({ blog }) {
  const authorName = getAuthorName(blog);

  return (
    <article className="blog-card">
      <Link to={`/blog/${blog.id}`} className="blog-card-cover" aria-label={blog.title}>
        <img src={blog.cover} alt="" loading="lazy" />
        <span className="badge">{blog.category}</span>
      </Link>

      <div className="blog-card-body">
        <h3>
          <Link to={`/blog/${blog.id}`}>{blog.title}</Link>
        </h3>
        <p className="blog-card-excerpt">{blog.excerpt}</p>

        <div className="blog-meta">
          <span className="author">
            <span className="avatar small">{getInitials(authorName)}</span>
            {authorName}
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={blog.createdAt}>{formatDate(blog.createdAt)}</time>
          <span aria-hidden="true">·</span>
          <span>{getReadTime(blog.content)}</span>
        </div>
      </div>
    </article>
  );
}
