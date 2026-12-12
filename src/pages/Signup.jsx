import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { useAuth } from '../hooks/useAuth';

export default function Signup() {
  const { signUp, isSupabaseConfigured } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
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

    setIsSubmitting(true);
    setError('');
    setNotice('');
    const { error: signUpError, needsConfirmation } = await signUp({ name, email, password: form.password });
    setIsSubmitting(false);

    if (signUpError) {
      setError(signUpError);
      return;
    }
    if (needsConfirmation) {
      setNotice('Account created — check your email for a confirmation link, then log in.');
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="container narrow">
      <section className="auth-card">
        <p className="eyebrow">Join BlogSpace</p>
        <h1>Create your account</h1>
        <p className="auth-sub">Read freely. Write when inspiration strikes.</p>

        {!isSupabaseConfigured && (
          <p className="alert alert-error" role="alert">
            Authentication is not configured yet. Set the Supabase env vars (see .env.example) and restart the dev server.
          </p>
        )}
        <ErrorMessage message={error} />
        {notice && (
          <p className="alert alert-success" role="status">
            {notice}
          </p>
        )}

        <GoogleSignInButton
          onError={(message) => {
            setNotice('');
            setError(message);
          }}
        />
        <div className="auth-divider" aria-hidden="true">
          <span>or continue with email</span>
        </div>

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
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
    </div>
  );
}
