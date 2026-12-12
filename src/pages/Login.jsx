import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { useAuth } from '../hooks/useAuth';

export default function Login() {
  const { signIn, isSupabaseConfigured } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const email = form.email.trim().toLowerCase();

    if (!email || !form.password) {
      setError('Please enter your email and password.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    const { error: signInError } = await signIn({ email, password: form.password });
    setIsSubmitting(false);

    if (signInError) {
      setError(signInError);
      return;
    }
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="container narrow">
      <section className="auth-card">
        <p className="eyebrow">Welcome back</p>
        <h1>Log in to BlogSpace</h1>
        <p className="auth-sub">Pick up right where you left off.</p>

        {!isSupabaseConfigured && (
          <p className="alert alert-error" role="alert">
            Authentication is not configured yet. Set the Supabase env vars (see .env.example) and restart the dev server.
          </p>
        )}
        <ErrorMessage message={error} />

        <GoogleSignInButton onError={setError} />
        <div className="auth-divider" aria-hidden="true">
          <span>or continue with email</span>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            Email
            <input type="email" name="email" autoComplete="email" required value={form.email} onChange={update} placeholder="you@example.com" />
          </label>
          <label className="field">
            Password
            <input type="password" name="password" autoComplete="current-password" required value={form.password} onChange={update} placeholder="Your password" />
          </label>
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={isSubmitting}>
            {isSubmitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          New to BlogSpace? <Link to="/signup">Create an account</Link>
        </p>
      </section>
    </div>
  );
}
