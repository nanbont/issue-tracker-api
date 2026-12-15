// The main screen: all issues in a project, with filters.
// Day 2: data will come from GET /api/projects/:projectId/issues?status=&priority=&q=
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { issues, projects, STATUSES, PRIORITIES } from '../data/sampleData.js';
import StatusBadge, { STATUS_TEXT } from '../components/StatusBadge.jsx';
import PriorityMeter, { PRIORITY_TEXT } from '../components/PriorityMeter.jsx';
import LabelChip from '../components/LabelChip.jsx';
import { initials } from '../components/Layout.jsx';

export default function IssueListPage() {
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');

  // Day 1 filters the fake list in the browser.
  // Day 2 sends these same values to the backend as query parameters.
  const visible = issues.filter((issue) => {
    if (status && issue.status !== status) return false;
    if (priority && issue.priority !== priority) return false;
    if (search && !issue.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <>
      <div className="page-head">
        <div>
          <select className="project-picker" aria-label="Project" defaultValue={projects[0]._id}>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.name} ({p.key})</option>
            ))}
          </select>
          <h1>Issues</h1>
        </div>
        <Link to="/issues/new" className="btn btn-primary">New issue</Link>
      </div>

      <div className="filters" role="search">
        <div className="status-tabs" role="group" aria-label="Filter by status">
          <button type="button" className={status === '' ? 'tab active' : 'tab'} onClick={() => setStatus('')}>All</button>
          {STATUSES.map((s) => (
            <button key={s} type="button" className={status === s ? `tab active tab-${s}` : `tab tab-${s}`} onClick={() => setStatus(s)}>
              {STATUS_TEXT[s]}
            </button>
          ))}
        </div>
        <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_TEXT[p]}</option>)}
        </select>
        <input type="search" placeholder="Search titles" aria-label="Search titles" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <p>No issues match these filters.</p>
          <button type="button" className="btn" onClick={() => { setStatus(''); setPriority(''); setSearch(''); }}>Clear filters</button>
        </div>
      ) : (
        <ul className="issue-list">
          {visible.map((issue) => (
            <li key={issue._id} className={`issue-row edge-${issue.status}`}>
              <div className="issue-row-main">
                <Link to={`/issues/${issue._id}`} className="issue-title">{issue.title}</Link>
                <div className="issue-meta">
                  <StatusBadge status={issue.status} />
                  {issue.labels.map((l) => <LabelChip key={l._id} label={l} />)}
                </div>
              </div>
              <PriorityMeter priority={issue.priority} />
              <span className="assignee" title={issue.assignee ? issue.assignee.name : 'Unassigned'}>
                {issue.assignee
                  ? <span className="avatar">{initials(issue.assignee.name)}</span>
                  : <span className="avatar avatar-empty">?</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
