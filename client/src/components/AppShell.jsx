// The frame around every page after login:
// a dark sidebar on the left (your projects and your account)
// and the current page on the right (drawn where <Outlet /> is).
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useProjects } from '../auth/ProjectsContext.jsx';
import { canCreateProject, ROLE_TEXT } from '../auth/permissions.js';
import Avatar from './Avatar.jsx';
import ProjectBadge from './ProjectBadge.jsx';

export default function AppShell() {
  const { user, logout } = useAuth();
  const { projects } = useProjects();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false); // the sidebar on phones

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className={menuOpen ? 'app menu-open' : 'app'}>
      <aside className="sidebar" aria-label="Projects and account">
        <Link to="/" className="sidebar-brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          Issue Tracker
        </Link>

        <nav className="sidebar-section" aria-label="Projects">
          <p className="sidebar-heading">Projects</p>
          {projects === null && <p className="sidebar-muted">Loading…</p>}
          {projects && projects.length === 0 && <p className="sidebar-muted">No projects yet.</p>}
          <ul className="sidebar-projects">
            {(projects || []).map((p) => (
              <li key={p._id}>
                <NavLink to={`/projects/${p._id}`} onClick={() => setMenuOpen(false)}>
                  <ProjectBadge project={p} />
                  <span className="sidebar-project-name">{p.name}</span>
                </NavLink>
              </li>
            ))}
          </ul>
          {canCreateProject(user) && (
            <Link to="/projects/new" className="sidebar-add" onClick={() => setMenuOpen(false)}>+ Create project</Link>
          )}
        </nav>

        <div className="sidebar-user">
          <Avatar person={user} />
          <div className="sidebar-user-text">
            <strong>{user.name}</strong>
            <span>{ROLE_TEXT[user.role]}</span>
          </div>
          <button type="button" className="sidebar-logout" onClick={handleLogout}>Log out</button>
        </div>
      </aside>

      <div className="main">
        <header className="mobile-bar">
          <button type="button" className="menu-button" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            Menu
          </button>
          <span className="mobile-brand">Issue Tracker</span>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
      {menuOpen && <button type="button" className="scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    </div>
  );
}
