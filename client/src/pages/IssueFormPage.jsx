// One form used for both "create" and "edit", so we write it only once.
// Day 2/3: create = POST /api/projects/:projectId/issues, edit = PATCH /api/issues/:id
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
// Day 3 connects this form to the API. Until then it still uses the sample data.
import { issues, projects, people, labels } from '../data/sampleData.js';
import { STATUSES, PRIORITIES } from '../constants.js';
import { STATUS_TEXT } from '../components/StatusBadge.jsx';
import { PRIORITY_TEXT } from '../components/PriorityMeter.jsx';

export default function IssueFormPage({ mode }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const existing = mode === 'edit' ? issues.find((i) => i._id === id) : null;

  // The form starts with the issue's values when editing, or empty values when creating.
  const [form, setForm] = useState({
    title: existing ? existing.title : '',
    description: existing ? existing.description : '',
    status: existing ? existing.status : 'open',
    priority: existing ? existing.priority : 'medium',
    assignee: existing && existing.assignee ? existing.assignee._id : '',
    labels: existing ? existing.labels.map((l) => l._id) : [],
  });

  // One change handler for every input: it uses the input's "name".
  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function toggleLabel(labelId) {
    const has = form.labels.includes(labelId);
    setForm({ ...form, labels: has ? form.labels.filter((x) => x !== labelId) : [...form.labels, labelId] });
  }

  function handleSubmit(event) {
    event.preventDefault();
    navigate(existing ? `/issues/${existing._id}` : '/issues');
  }

  const cancelTo = existing ? `/issues/${existing._id}` : '/issues';

  return (
    <form className="issue-form panel" onSubmit={handleSubmit}>
      <h1>{existing ? 'Edit issue' : 'New issue'}</h1>

      {!existing && (
        <label className="field">
          <span>Project</span>
          <select name="project" defaultValue={projects[0]._id}>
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
          <select name="status" value={form.status} onChange={update}>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_TEXT[s]}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Priority</span>
          <select name="priority" value={form.priority} onChange={update}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_TEXT[p]}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Assignee</span>
          <select name="assignee" value={form.assignee} onChange={update}>
            <option value="">Unassigned</option>
            {people.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        </label>
      </div>

      <fieldset className="field">
        <legend>Labels</legend>
        <div className="label-picks">
          {labels.map((l) => (
            <label key={l._id} className="label-pick">
              <input type="checkbox" checked={form.labels.includes(l._id)} onChange={() => toggleLabel(l._id)} />
              <span className="label-dot" style={{ background: l.color }} aria-hidden="true" />
              {l.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary">{existing ? 'Save changes' : 'Create issue'}</button>
        <Link to={cancelTo} className="btn">Cancel</Link>
      </div>
    </form>
  );
}
