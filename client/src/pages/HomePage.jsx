// "/" sends you to the board of your first project,
// or explains what to do when you are not in any project yet.
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useProjects } from '../auth/ProjectsContext.jsx';
import { canCreateProject } from '../auth/permissions.js';

export default function HomePage() {
  const { user } = useAuth();
  const { projects, error } = useProjects();

  if (error) return <p className="form-error" role="alert">Could not load your projects: {error}</p>;
  if (projects === null) return <p className="loading">Loading your projects…</p>;
  if (projects.length > 0) return <Navigate to={`/projects/${projects[0]._id}`} replace />;

  return (
    <div className="welcome">
      <h1>Welcome, {user.name.split(' ')[0]}</h1>
      {canCreateProject(user) ? (
        <>
          <p>You don't have any projects yet. Create one and invite your team.</p>
          <Link to="/projects/new" className="btn btn-primary">Create project</Link>
        </>
      ) : (
        <p>
          You're not in any project yet. Ask a project manager to add you, using your e-mail
          <strong> {user.email}</strong>. Your projects will show up in the sidebar.
        </p>
      )}
    </div>
  );
}
