// Create a project (project managers and admins only).
// POST /api/projects { name, key, description }. You become its owner.
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { createProject } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useProjects } from '../auth/ProjectsContext.jsx';
import { canCreateProject } from '../auth/permissions.js';

export default function NewProjectPage() {
  const { user } = useAuth();
  const { reload } = useProjects();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', key: '', description: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!canCreateProject(user)) return <Navigate to="/" replace />;

  function update(event) {
    const { name, value } = event.target;
    // The key is always capital letters and digits, like the backend's rule.
    setForm({ ...form, [name]: name === 'key' ? value.toUpperCase().replace(/[^A-Z0-9]/g, '') : value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = await createProject(form);
      await reload();
      navigate(`/projects/${body.data._id}/members`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="issue-form panel" onSubmit={handleSubmit}>
      <h1>Create project</h1>
      {error && <div className="form-error" role="alert"><p>{error}</p></div>}
      <label className="field">
        <span>Name</span>
        <input name="name" value={form.name} onChange={update} required minLength={2} maxLength={100} placeholder="Website Redesign" />
      </label>
      <label className="field">
        <span>Key</span>
        <input name="key" value={form.key} onChange={update} required pattern="[A-Z][A-Z0-9]{1,9}" maxLength={10} placeholder="WEB" />
        <small className="hint">2 to 10 capital letters or digits, starting with a letter. It appears on every issue, like WEB-3F2A.</small>
      </label>
      <label className="field">
        <span>Description</span>
        <textarea name="description" rows="3" value={form.description} onChange={update} maxLength={1000} />
      </label>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create project'}</button>
        <Link to="/" className="btn">Cancel</Link>
      </div>
    </form>
  );
}
