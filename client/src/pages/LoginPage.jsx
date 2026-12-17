// Log in: POST /api/auth/login (through AuthContext), then go to the page you wanted.
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login } = useAuth();
  // after login, go back to the page you asked for (or the home page)
  const goTo = (location.state && location.state.from) || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(goTo, { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  if (user) return <Navigate to="/" replace />;

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Log in</h1>
        <p className="muted">Welcome back. Log in to see your projects.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <label className="field">
          <span>E-mail</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Logging in…' : 'Log in'}
        </button>
        <p className="auth-switch">New here? <Link to="/signup">Create an account</Link></p>
        <p className="hint demo-hint">Demo accounts: adonai@example.com (project manager) or sanjay@example.com (member), password Password123.</p>
      </form>
    </AuthLayout>
  );
}
