import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import { categories } from '../data/blogs';
import { isBlogOwner } from '../utils/blogUtils';

export default function EditBlog({ blogs, user, onUpdate }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const blog = blogs.find((item) => String(item.id) === id);

  const [form, setForm] = useState(() =>
    blog
      ? { title: blog.title, excerpt: blog.excerpt, content: blog.content, category: blog.category, cover: blog.cover }
      : null,
  );
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!blog || !form) {
    return (
      <div className="container narrow">
        <EmptyState title="Story not found" message="There is nothing to edit at this address.">
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
        </EmptyState>
      </div>
    );
  }

  if (!isBlogOwner(blog, user)) {
    return (
      <div className="container narrow">
        <EmptyState
          title="This is not your story"
          message="Only the author of a story can edit it. Browse the stories you have written on your dashboard."
        >
          <Link to="/dashboard" className="btn btn-primary">
            Go to your dashboard
          </Link>
        </EmptyState>
      </div>
    );
  }

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (!form.title.trim() || !form.content.trim() || !form.category) {
      setError('A title, a category and some content are required.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      // Server owns slug/author/timestamps; blank cover/excerpt keep
      // sensible server-side defaults.
      await onUpdate(blog.id, {
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        content: form.content.trim(),
        category: form.category,
        cover: form.cover.trim(),
      });
      navigate(`/blog/${blog.id}`);
    } catch (err) {
      setError(err.message || 'Failed to save your changes. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container narrow">
      <p className="eyebrow">Editing</p>
      <h1 className="page-title">Edit your story</h1>

      <ErrorMessage message={error} />

      <form className="blog-form" onSubmit={handleSubmit}>
        <label className="field">
          Title *
          <input type="text" name="title" required value={form.title} onChange={update} />
        </label>

        <label className="field">
          Short excerpt
          <textarea name="excerpt" rows="2" value={form.excerpt} onChange={update} />
        </label>

        <div className="form-row">
          <label className="field">
            Category *
            <select name="category" required value={form.category} onChange={update}>
              {categories
                .filter((item) => item !== 'All')
                .map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
            </select>
          </label>
          <label className="field">
            Cover image URL
            <input type="url" name="cover" value={form.cover} onChange={update} placeholder="https://…" />
          </label>
        </div>

        <label className="field">
          Story *
          <textarea name="content" rows="12" required value={form.content} onChange={update} />
        </label>

        <div className="form-actions">
          <Link to={`/blog/${blog.id}`} className="btn btn-outline">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary btn-lg" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
