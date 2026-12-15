// The frame around every page after login: the top bar,
// and an <Outlet /> where the current page is drawn.
import { NavLink, Outlet, Link } from 'react-router-dom';
import { currentUser } from '../data/sampleData.js';

export default function Layout() {
  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/issues" className="brand">Issue Tracker</Link>
        <nav className="topbar-nav" aria-label="Main">
          <NavLink to="/issues" end>Issues</NavLink>
          <NavLink to="/issues/new">New issue</NavLink>
        </nav>
        <div className="topbar-user">
          <span className="avatar" aria-hidden="true">{initials(currentUser.name)}</span>
          <span className="topbar-user-name">{currentUser.name}</span>
          <Link to="/login" className="topbar-logout">Log out</Link>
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
