import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, saveToken } from '../api/client.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleEmailChange(event) {
    setEmail(event.target.value);
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: email, password: password },
      });
      saveToken(data.token);
      navigate('/issues');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login">
      <section className="login-intro">
        <p className="brand brand-large">Issue Tracker</p>
        <p className="login-tagline">Every bug, task and idea for your projects, with who owns it and where it stands.</p>
        <ul className="login-legend" aria-label="Issue statuses">
          <li><span className="edge-swatch edge-open" />Open</li>
          <li><span className="edge-swatch edge-in_progress" />In progress</li>
          <li><span className="edge-swatch edge-resolved" />Resolved</li>
          <li><span className="edge-swatch edge-closed" />Closed</li>
        </ul>
      </section>

      <form className="login-form" onSubmit={handleSubmit}>
        <h1>Log in</h1>
        <label className="field">
          <span>E-mail</span>
          <input type="email" value={email} onChange={handleEmailChange} required autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={handlePasswordChange} required autoComplete="current-password" />
        </label>
        {error && <p className="hint form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Logging in...' : 'Log in'}
        </button>
        <p className="hint">Use one of the seeded accounts, for example adonai@example.com.</p>
      </form>
    </div>
  );
}