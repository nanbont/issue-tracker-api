// Login screen. Day 1: the form only moves you to /issues.
// Day 2: it will call POST /api/auth/login and save the token.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('adonai@example.com');
  const [password, setPassword] = useState('');

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    navigate('/issues');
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
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        <button type="submit" className="btn btn-primary btn-block">Log in</button>
        <p className="hint">Use one of the seeded accounts, for example adonai@example.com.</p>
      </form>
    </div>
  );
}
