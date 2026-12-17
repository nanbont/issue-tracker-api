// The header shared by a project's Board, List and Members tabs.
// It loads the project once (GET /api/projects/:id, with owner and members)
// and hands it to the tab underneath through the Outlet "context".
import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import { getProject } from '../api/client.js';
import ProjectBadge from '../components/ProjectBadge.jsx';
import Avatar from '../components/Avatar.jsx';

export default function ProjectLayout() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [error, setError] = useState(null);

  const reloadProject = useCallback(() => {
    return getProject(projectId)
      .then((body) => { setProject(body.data); setError(null); })
      .catch((err) => setError(err));
  }, [projectId]);

  useEffect(() => {
    setProject(null);
    reloadProject();
  }, [reloadProject]);

  if (error) {
    return (
      <div className="empty">
        <p>{error.status === 404 ? 'This project does not exist, or you are not a member of it.' : error.message}</p>
        <Link to="/" className="btn">Go to your projects</Link>
      </div>
    );
  }
  if (!project) return <p className="loading">Loading project…</p>;

  const team = [project.owner, ...project.members.filter((m) => m._id !== project.owner._id)];

  return (
    <>
      <header className="project-head">
        <p className="breadcrumb"><Link to="/">Projects</Link> <span aria-hidden="true">/</span> {project.name}</p>
        <div className="project-title-row">
          <ProjectBadge project={project} large />
          <div className="project-title">
            <h1>{project.name}</h1>
            {project.description && <p>{project.description}</p>}
          </div>
          <div className="team-stack" aria-label={`${team.length} people in this project`}>
            {team.slice(0, 5).map((person) => <Avatar key={person._id} person={person} size="sm" />)}
            {team.length > 5 && <span className="avatar avatar-sm avatar-more">+{team.length - 5}</span>}
          </div>
          <Link to={`/issues/new?project=${project._id}`} className="btn btn-primary">Create issue</Link>
        </div>
        <nav className="tabs" aria-label="Project views">
          <NavLink to={`/projects/${project._id}`} end>Board</NavLink>
          <NavLink to={`/projects/${project._id}/list`}>List</NavLink>
          <NavLink to={`/projects/${project._id}/members`}>Members <span className="tab-count">{team.length}</span></NavLink>
        </nav>
      </header>
      <Outlet context={{ project, reloadProject }} />
    </>
  );
}
