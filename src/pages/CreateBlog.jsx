import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import { categories } from '../data/blogs';
import { createBlogId, slugify } from '../utils/blogUtils';

const EMPTY_FORM = { title: '', excerpt: '', content: '', category: 'Technology', cover: '' };

export default function CreateBlog({ user, onCreate }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (!form.title.trim() || !form.content.trim() || !form.category) {
      setError('A title, a category and some content are required.');
      return;
    }

    setIsSubmitting(true);
    const now = new Date().toISOString();
    const slug = slugify(form.title);
    const blog = {
      id: createBlogId(),
      title: form.title.trim(),
      slug,
      excerpt: form.excerpt.trim() || `${form.content.trim().slice(0, 140)}…`,
      content: form.content.trim(),
      category: form.category,
      author: { id: user.id, name: user.name },
      cover: form.cover.trim() || `https://picsum.photos/seed/${slug}/1200/800`,
      createdAt: now,
      updatedAt: now,
      tags: [],
    };

    const id = onCreate(blog);
    navigate(`/blog/${id}`);
  };

  return (
    <div className="container narrow">
      <p className="eyebrow">New story</p>
      <h1 className="page-title">Write your story</h1>

      <ErrorMessage message={error} />

      <form className="blog-form" onSubmit={handleSubmit}>
        <label className="field">
          Title *
          <input type="text" name="title" required value={form.title} onChange={update} placeholder="A title worth clicking" />
        </label>

        <label className="field">
          Short excerpt
          <textarea name="excerpt" rows="2" value={form.excerpt} onChange={update} placeholder="One or two sentences that sell the story…" />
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
            Cover image URL <span className="optional">(optional)</span>
            <input type="url" name="cover" value={form.cover} onChange={update} placeholder="https://…" />
          </label>
        </div>

        <label className="field">
          Story *
          <textarea name="content" rows="12" required value={form.content} onChange={update} placeholder="Start with the sentence you cannot shake…" />
        </label>

        <div className="form-actions">
          <Link to="/dashboard" className="btn btn-outline">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary btn-lg" disabled={isSubmitting}>
            {isSubmitting ? 'Publishing…' : 'Publish story'}
          </button>
        </div>
      </form>
    </div>
  );
}
