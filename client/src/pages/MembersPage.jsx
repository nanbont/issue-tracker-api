// Who is in this project. Everyone can see the team;
// only the project's manager (or an admin) can add and remove people.
// Add:    GET /api/users?q=  then  POST /api/projects/:id/members { userId }
// Remove: DELETE /api/projects/:id/members/:userId
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { addMember, listUsers, removeMember } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useProjects } from '../auth/ProjectsContext.jsx';
import { canManageProject, ROLE_TEXT } from '../auth/permissions.js';
import Avatar from '../components/Avatar.jsx';

export default function MembersPage() {
  const { project, reloadProject } = useOutletContext();
  const { user } = useAuth();
  const { reload: reloadSidebar } = useProjects();
  const isManager = canManageProject(project, user);

  const [search, setSearch] = useState('');
  const [found, setFound] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const team = [project.owner, ...project.members.filter((m) => m._id !== project.owner._id)];
  const teamIds = new Set(team.map((p) => p._id));

  // Search the people who have an account, but are not in this project yet.
  useEffect(() => {
    if (!isManager) return;
    const timer = setTimeout(() => {
      listUsers(search.trim())
        .then((body) => setFound(body.data.filter((u) => !teamIds.has(u._id))))
        .catch((err) => setError(err.message));
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, isManager, project.members.length]);

  async function handleAdd(person) {
    setBusyId(person._id); setError(''); setMessage('');
    try {
      await addMember(project._id, person._id);
      await reloadProject();
      reloadSidebar();
      setMessage(`${person.name} was added to ${project.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(person) {
    if (!window.confirm(`Remove ${person.name} from ${project.name}? Their issues here become unassigned.`)) return;
    setBusyId(person._id); setError(''); setMessage('');
    try {
      await removeMember(project._id, person._id);
      await reloadProject();
      setMessage(`${person.name} was removed from ${project.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className={isManager ? 'members-grid' : 'members-grid single'}>
      <section className="panel">
        <h2>Team ({team.length})</h2>
        {message && <p className="success" role="status">{message}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <ul className="people">
          {team.map((person) => (
            <li key={person._id}>
              <Avatar person={person} />
              <div className="people-text">
                <strong>{person.name}</strong>
                <span>{person.email}</span>
              </div>
              <span className="role-tag">{person._id === project.owner._id ? 'Owner' : ROLE_TEXT[person.role] || 'Member'}</span>
              {isManager && person._id !== project.owner._id && (
                <button type="button" className="btn btn-small" disabled={busyId === person._id} onClick={() => handleRemove(person)}>Remove</button>
              )}
            </li>
          ))}
        </ul>
        {!isManager && <p className="hint">Only the project manager can add or remove people.</p>}
      </section>

      {isManager && (
        <section className="panel">
          <h2>Add people</h2>
          <p className="hint">Anyone who has signed up can be added. Search by name or e-mail.</p>
          <input type="search" className="full" placeholder="Search people" aria-label="Search people" value={search} onChange={(e) => setSearch(e.target.value)} />
          <ul className="people">
            {found.length === 0 && <li className="muted">Nobody else found.</li>}
            {found.map((person) => (
              <li key={person._id}>
                <Avatar person={person} />
                <div className="people-text">
                  <strong>{person.name}</strong>
                  <span>{person.email}</span>
                </div>
                <button type="button" className="btn btn-small btn-primary" disabled={busyId === person._id} onClick={() => handleAdd(person)}>Add</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
