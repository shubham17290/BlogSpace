import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import { registerDemoUser } from '../services/demoAuth';

export default function Signup({ onLogin }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    if (!name || !email || !form.password) {
      setError('Please fill in your name, email and a password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const { user, error: authError } = registerDemoUser({ name, email, password: form.password });
    if (authError) {
      setError(authError);
      return;
    }

    onLogin(user);
    navigate('/');
  };

  return (
    <div className="container narrow">
      <section className="auth-card">
        <p className="eyebrow">Join BlogSpace</p>
        <h1>Create your account</h1>
        <p className="auth-sub">Read freely. Write when inspiration strikes.</p>

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            Full name
            <input type="text" name="name" autoComplete="name" required value={form.name} onChange={update} placeholder="Ada Lovelace" />
          </label>
          <label className="field">
            Email
            <input type="email" name="email" autoComplete="email" required value={form.email} onChange={update} placeholder="you@example.com" />
          </label>
          <label className="field">
            Password
            <input type="password" name="password" autoComplete="new-password" required value={form.password} onChange={update} placeholder="At least 6 characters" />
          </label>
          <button type="submit" className="btn btn-primary btn-block btn-lg">
            Create account
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
        <p className="auth-hint">Demo for Phase 01: your account is stored only in this browser. Real authentication arrives with Supabase in Phase 05.</p>
      </section>
    </div>
  );
}
