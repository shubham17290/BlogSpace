import BlogCard from './BlogCard';
import EmptyState from './EmptyState';

/** Responsive grid of blog cards, with an empty state when there are none. */
export default function BlogList({ blogs, emptyTitle, emptyMessage, emptyAction }) {
  if (!blogs.length) {
    return (
      <EmptyState title={emptyTitle} message={emptyMessage}>
        {emptyAction}
      </EmptyState>
    );
  }

  return (
    <div className="card-grid">
      {blogs.map((blog) => (
        <BlogCard key={blog.id} blog={blog} />
      ))}
    </div>
  );
}
