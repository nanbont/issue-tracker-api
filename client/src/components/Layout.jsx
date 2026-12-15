// The frame around every page after login: the top bar,
// and an <Outlet /> where the current page is drawn.
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/issues" className="brand">Issue Tracker</Link>
        <nav className="topbar-nav" aria-label="Main">
          <NavLink to="/issues" end>Issues</NavLink>
          <NavLink to="/issues/new">New issue</NavLink>
        </nav>
        <div className="topbar-user">
          <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
          <span className="topbar-user-name">{user.name}</span>
          <button type="button" className="topbar-logout" onClick={handleLogout}>Log out</button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}

export function initials(name) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}
