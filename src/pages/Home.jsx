import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import BlogList from '../components/BlogList';
import CategoryFilter from '../components/CategoryFilter';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import SearchBar from '../components/SearchBar';
import { categories } from '../data/blogs';
import { formatDate, getAuthorName, getInitials, getReadTime } from '../utils/blogUtils';

export default function Home({ blogs, user, error, onRetry }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return blogs.filter((blog) => {
      const inCategory = category === 'All' || blog.category === category;
      const inSearch =
        !needle ||
        [blog.title, blog.excerpt, getAuthorName(blog), blog.slug, ...(blog.tags ?? [])]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      return inCategory && inSearch;
    });
  }, [blogs, category, query]);

  const [featured, ...rest] = filtered;

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
  };

  return (
    <div className="container">
      <section className="hero">
        <p className="eyebrow">A home for honest writing</p>
        <h1>Ideas, essays &amp; stories — published by people like you.</h1>
        <p className="hero-sub">
          Read fresh thinking on technology, design, craft and everyday life. Or pull up a chair and write your own.
        </p>
        <div className="hero-actions">
          <Link to={user ? '/create' : '/signup'} className="btn btn-primary btn-lg">
            {user ? 'Start writing' : "Start reading — it's free"}
          </Link>
          <a href="#stories" className="btn btn-outline btn-lg">
            Browse stories
          </a>
        </div>
      </section>

      <section id="stories" className="stories">
        <div className="toolbar">
          <SearchBar value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, author, tag…" />
          <CategoryFilter categories={categories} value={category} onChange={setCategory} />
        </div>

        {error ? (
          <div>
            <ErrorMessage message={error} />
            <button type="button" className="btn btn-primary" onClick={onRetry}>
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          blogs.length === 0 ? (
            <EmptyState
              title="No stories yet"
              message={user ? 'Be the first to publish a story on BlogSpace.' : 'Sign up to publish the first story on BlogSpace.'}
            >
              <Link to={user ? '/create' : '/signup'} className="btn btn-primary">
                {user ? 'Write the first story' : 'Create your account'}
              </Link>
            </EmptyState>
          ) : (
            <EmptyState title="No stories found" message="Try a different search, or be the first to write about it.">
              <button type="button" className="btn btn-primary" onClick={clearFilters}>
                Clear filters
              </button>
            </EmptyState>
          )
        ) : (
          <>
            {featured && (
              <article className="featured">
                <Link to={`/blog/${featured.id}`} className="featured-cover">
                  <img src={featured.cover} alt="" />
                  <span className="badge">{featured.category}</span>
                </Link>
                <div className="featured-body">
                  <p className="eyebrow">Featured story</p>
                  <h2>
                    <Link to={`/blog/${featured.id}`}>{featured.title}</Link>
                  </h2>
                  <p>{featured.excerpt}</p>
                  <div className="blog-meta">
                    <span className="author">
                      <span className="avatar small">{getInitials(getAuthorName(featured))}</span>
                      {getAuthorName(featured)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={featured.createdAt}>{formatDate(featured.createdAt)}</time>
                    <span aria-hidden="true">·</span>
                    <span>{getReadTime(featured.content)}</span>
                  </div>
                </div>
              </article>
            )}

            <BlogList blogs={rest} />
          </>
        )}
      </section>
    </div>
  );
}
