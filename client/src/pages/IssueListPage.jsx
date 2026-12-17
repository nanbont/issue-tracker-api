// The main screen: all issues in a project, with filters and pages.
// Data comes from GET /api/projects (the picker)
// and GET /api/projects/:projectId/issues?status=&priority=&q=&page=
//
// The filters live in the URL (?project=...&status=open&page=2).
// That way the browser's Back button and a copied link keep the same filters.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listProjects, listIssues } from '../api/client.js';
import { STATUSES, PRIORITIES } from '../constants.js';
import StatusBadge, { STATUS_TEXT } from '../components/StatusBadge.jsx';
import PriorityMeter, { PRIORITY_TEXT } from '../components/PriorityMeter.jsx';
import LabelChip from '../components/LabelChip.jsx';
import { initials } from '../components/Layout.jsx';

const PAGE_SIZE = 10;

export default function IssueListPage() {
  const [params, setParams] = useSearchParams();
  const projectId = params.get('project') || '';
  const status = params.get('status') || '';
  const priority = params.get('priority') || '';
  const q = params.get('q') || '';
  const page = Number(params.get('page')) || 1;

  const [projects, setProjects] = useState(null); // null = still loading
  const [result, setResult] = useState(null);     // { data: [...issues], meta: {...} }
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState(q);

  // Change one filter in the URL. Any filter change goes back to page 1.
  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value); else next.delete(name);
    if (name !== 'page') next.delete('page');
    setParams(next);
  }

  // 1) Load the projects you can see, once. Pick the first one if none is chosen.
  useEffect(() => {
    listProjects()
      .then((body) => {
        setProjects(body.data);
        if (!projectId && body.data.length > 0) {
          setParams({ project: body.data[0]._id }, { replace: true });
        }
      })
      .catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Wait until you stop typing for 300 ms before searching,
  //    so we don't send one request per key press.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== q) setFilter('q', searchText.trim());
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // 3) Load the issues every time the project, a filter or the page changes.
  useEffect(() => {
    if (!projectId) return;
    let cancelled = false; // ignore an old answer that arrives after a newer request
    setResult(null);
    setError('');
    listIssues(projectId, { status, priority, q, page, limit: PAGE_SIZE })
      .then((body) => { if (!cancelled) setResult(body); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [projectId, status, priority, q, page]);

  function clearFilters() {
    setSearchText('');
    setParams({ project: projectId });
  }

  if (projects && projects.length === 0) {
    return (
      <div className="empty">
        <p>You are not a member of any project yet. Ask a project manager to add you.</p>
      </div>
    );
  }

  const issues = result ? result.data : [];
  const meta = result ? result.meta : null;
  const hasFilters = status || priority || q;

  return (
    <>
      <div className="page-head">
        <div>
          <select
            className="project-picker"
            aria-label="Project"
            value={projectId}
            onChange={(e) => { setSearchText(''); setParams({ project: e.target.value }); }}
          >
            {(projects || []).map((p) => (
              <option key={p._id} value={p._id}>{p.name} ({p.key})</option>
            ))}
          </select>
          <h1>Issues</h1>
        </div>
        <Link to={projectId ? `/issues/new?project=${projectId}` : '/issues/new'} className="btn btn-primary">New issue</Link>
      </div>

      <div className="filters" role="search">
        <div className="status-tabs" role="group" aria-label="Filter by status">
          <button type="button" className={status === '' ? 'tab active' : 'tab'} onClick={() => setFilter('status', '')}>All</button>
          {STATUSES.map((s) => (
            <button key={s} type="button" className={status === s ? `tab active tab-${s}` : `tab tab-${s}`} onClick={() => setFilter('status', s)}>
              {STATUS_TEXT[s]}
            </button>
          ))}
        </div>
        <select aria-label="Priority" value={priority} onChange={(e) => setFilter('priority', e.target.value)}>
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_TEXT[p]}</option>)}
        </select>
        <input type="search" placeholder="Search titles and descriptions" aria-label="Search issues" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
      </div>

      {error && <p className="form-error" role="alert">Could not load issues: {error}</p>}

      {!error && !result && <p className="loading">Loading issues…</p>}

      {result && issues.length === 0 && (
        <div className="empty">
          {hasFilters ? (
            <>
              <p>No issues match these filters.</p>
              <button type="button" className="btn" onClick={clearFilters}>Clear filters</button>
            </>
          ) : (
            <>
              <p>This project has no issues yet.</p>
              <Link to={`/issues/new?project=${projectId}`} className="btn btn-primary">Create the first issue</Link>
            </>
          )}
        </div>
      )}

      {issues.length > 0 && (
        <ul className="issue-list">
          {issues.map((issue) => (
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

      {meta && meta.pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button type="button" className="btn" disabled={page <= 1} onClick={() => setFilter('page', String(page - 1))}>Previous</button>
          <span>Page {meta.page} of {meta.pages} ({meta.total} issues)</span>
          <button type="button" className="btn" disabled={page >= meta.pages} onClick={() => setFilter('page', String(page + 1))}>Next</button>
        </nav>
      )}
    </>
  );
}
