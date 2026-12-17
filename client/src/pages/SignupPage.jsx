// Sign up: POST /api/auth/register. The backend always makes a plain "member",
// so nobody can make themselves an admin. You're logged in straight away.
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function SignupPage() {
  const navigate = useNavigate();
  const { user, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [details, setDetails] = useState([]);
  const [loading, setLoading] = useState(false);

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  // The same password rule as the backend's Joi schema, checked before sending.
  const passwordOk = form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /\d/.test(form.password);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!passwordOk) {
      setError('Password must be at least 8 characters and contain a letter and a number.');
      return;
    }
    setError('');
    setDetails([]);
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message); // e.g. "E-mail is already registered"
      setDetails(err.details || []);
      setLoading(false);
    }
  }

  if (user) return <Navigate to="/" replace />;

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Create your account</h1>
        <p className="muted">You'll join as a member. A project manager can then add you to their projects.</p>
        {error && (
          <div className="form-error" role="alert">
            <p>{error}</p>
            {details.length > 0 && <ul>{details.map((d, n) => <li key={n}>{d.message}</li>)}</ul>}
          </div>
        )}
        <label className="field">
          <span>Full name</span>
          <input name="name" value={form.name} onChange={update} required minLength={2} maxLength={80} autoComplete="name" />
        </label>
        <label className="field">
          <span>E-mail</span>
          <input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" value={form.password} onChange={update} required maxLength={72} autoComplete="new-password" aria-describedby="password-rule" />
          <small id="password-rule" className={form.password && !passwordOk ? 'hint warn' : 'hint'}>
            At least 8 characters, with a letter and a number.
          </small>
        </label>
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
        <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
      </form>
    </AuthLayout>
  );
}
