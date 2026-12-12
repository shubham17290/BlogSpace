import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import { authenticateDemoUser } from '../services/demoAuth';

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = (event) => {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();

    if (!email || !form.password) {
      setError('Please enter your email and password.');
      return;
    }

    const { user, error: authError } = authenticateDemoUser(email, form.password);
    if (authError) {
      setError(authError);
      return;
    }

    onLogin(user);
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="container narrow">
      <section className="auth-card">
        <p className="eyebrow">Welcome back</p>
        <h1>Log in to BlogSpace</h1>
        <p className="auth-sub">Pick up right where you left off.</p>

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            Email
            <input type="email" name="email" autoComplete="email" required value={form.email} onChange={update} placeholder="you@example.com" />
          </label>
          <label className="field">
            Password
            <input type="password" name="password" autoComplete="current-password" required value={form.password} onChange={update} placeholder="Your password" />
          </label>
          <button type="submit" className="btn btn-primary btn-block btn-lg">
            Log in
          </button>
        </form>

        <p className="auth-switch">
          New to BlogSpace? <Link to="/signup">Create an account</Link>
        </p>
        <p className="auth-hint">Demo for Phase 01: sign up once, then log in with the same email and password. Real authentication arrives with Supabase in Phase 05.</p>
      </section>
    </div>
  );
}
