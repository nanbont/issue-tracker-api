// One form used for both "create" and "edit", so we write it only once.
// Create: POST  /api/projects/:projectId/issues
// Edit:   PATCH /api/issues/:id
// It also loads GET /api/projects/:id (for the members you can assign)
// and GET /api/projects/:projectId/labels (for the label checkboxes).
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as api from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { canManageProject } from '../auth/permissions.js';
import { STATUSES, PRIORITIES } from '../constants.js';
import { STATUS_TEXT } from '../components/StatusBadge.jsx';
import { PRIORITY_TEXT } from '../components/PriorityMeter.jsx';

const EMPTY_FORM = { title: '', description: '', status: 'open', priority: 'medium', assignee: '', labels: [] };

export default function IssueFormPage({ mode }) {
  const isEdit = mode === 'edit';
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [projects, setProjects] = useState([]);   // for the project picker (create only)
  const [projectId, setProjectId] = useState(searchParams.get('project') || '');
  const [project, setProject] = useState(null);   // the chosen project, with its members
  const [labels, setLabels] = useState([]);       // labels of the chosen project
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState([]); // details from a 400 Validation failed

  // 1) Edit: load the issue and fill the form. Create: load your projects for the picker.
  useEffect(() => {
    if (isEdit) {
      api.getIssue(id)
        .then((body) => {
          const issue = body.data;
          setProjectId(issue.project._id);
          setForm({
            title: issue.title,
            description: issue.description,
            status: issue.status,
            priority: issue.priority,
            assignee: issue.assignee ? issue.assignee._id : '',
            labels: issue.labels.map((l) => l._id),
          });
        })
        .catch((err) => { setError(err.message); setLoading(false); });
    } else {
      api.listProjects()
        .then((body) => {
          setProjects(body.data);
          if (!projectId && body.data.length > 0) setProjectId(body.data[0]._id);
          if (body.data.length === 0) setLoading(false);
        })
        .catch((err) => { setError(err.message); setLoading(false); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);

  // 2) Whenever the project changes, load its members and labels.
  useEffect(() => {
    if (!projectId) return;
    Promise.all([api.getProject(projectId), api.listLabels(projectId)])
      .then(([projectBody, labelsBody]) => {
        setProject(projectBody.data);
        setLabels(labelsBody.data);
        setLoading(false);
      })
      .catch((err) => { setError(err.message); setLoading(false); });
  }, [projectId]);

  // Only the project's manager (or an admin) may set status, priority and assignee.
  // Everyone else sees those fields locked, and we don't send them.
  const isManager = canManageProject(project, user);

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function toggleLabel(labelId) {
    const has = form.labels.includes(labelId);
    setForm({ ...form, labels: has ? form.labels.filter((x) => x !== labelId) : [...form.labels, labelId] });
  }

  function changeProject(event) {
    // Labels and assignee belong to one project, so reset them when the project changes.
    setProjectId(event.target.value);
    setForm({ ...form, labels: [], assignee: '' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors([]);

    const data = { title: form.title, description: form.description, labels: form.labels };
    if (isManager) {
      data.status = form.status;
      data.priority = form.priority;
      data.assignee = form.assignee || null; // the backend uses null for "Unassigned"
    }

    try {
      const body = isEdit ? await api.updateIssue(id, data) : await api.createIssue(projectId, data);
      navigate(`/issues/${body.data._id}`);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.details || []);
      setSaving(false);
    }
  }

  const cancelTo = isEdit ? `/issues/${id}` : projectId ? `/projects/${projectId}` : '/';
  const members = project ? uniqueById([project.owner, ...project.members]) : [];

  if (loading) {
    return <p className="loading">Loading form…</p>;
  }

  if (!isEdit && projects.length === 0 && !error) {
    return (
      <div className="empty">
        <p>You need to be a member of a project before you can create issues.</p>
        <Link to="/" className="btn">Go to your projects</Link>
      </div>
    );
  }

  return (
    <form className="issue-form panel" onSubmit={handleSubmit}>
      <h1>{isEdit ? 'Edit issue' : 'New issue'}</h1>

      {error && (
        <div className="form-error" role="alert">
          <p>{error}</p>
          {fieldErrors.length > 0 && (
            <ul>{fieldErrors.map((d, n) => <li key={n}>{d.message}</li>)}</ul>
          )}
        </div>
      )}

      {!isEdit && (
        <label className="field">
          <span>Project</span>
          <select name="project" value={projectId} onChange={changeProject}>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.key})</option>)}
          </select>
        </label>
      )}

      {/* Same limits as the backend's Joi schema: title 3 to 150 characters */}
      <label className="field">
        <span>Title</span>
        <input name="title" value={form.title} onChange={update} required minLength={3} maxLength={150} />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea name="description" rows="6" value={form.description} onChange={update} maxLength={5000} />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Status</span>
          <select name="status" value={form.status} onChange={update} disabled={!isManager}>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_TEXT[s]}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Priority</span>
          <select name="priority" value={form.priority} onChange={update} disabled={!isManager}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_TEXT[p]}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Assignee</span>
          <select name="assignee" value={form.assignee} onChange={update} disabled={!isManager}>
            <option value="">Unassigned</option>
            {members.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        </label>
      </div>
      {!isManager && (
        <p className="hint">Only the project manager can change status, priority and assignee.</p>
      )}

      <fieldset className="field">
        <legend>Labels</legend>
        {labels.length === 0 ? (
          <p className="hint">This project has no labels yet.</p>
        ) : (
          <div className="label-picks">
            {labels.map((l) => (
              <label key={l._id} className="label-pick">
                <input type="checkbox" checked={form.labels.includes(l._id)} onChange={() => toggleLabel(l._id)} />
                <span className="label-dot" style={{ background: l.color }} aria-hidden="true" />
                {l.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create issue'}
        </button>
        <Link to={cancelTo} className="btn">Cancel</Link>
      </div>
    </form>
  );
}

// The owner may also be in the members list; show each person once.
function uniqueById(people) {
  const seen = new Set();
  return people.filter((p) => {
    if (!p || seen.has(p._id)) return false;
    seen.add(p._id);
    return true;
  });
}
