// The List: every issue of the project in a table, 15 per page.
// Data: GET /api/projects/:projectId/issues?status=&priority=&assignee=&q=&page=&sort=
import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { listIssues } from '../api/client.js';
import { STATUSES } from '../constants.js';
import StatusBadge, { STATUS_TEXT } from '../components/StatusBadge.jsx';
import PriorityMeter from '../components/PriorityMeter.jsx';
import LabelChip from '../components/LabelChip.jsx';
import Avatar from '../components/Avatar.jsx';
import IssueKey from '../components/IssueKey.jsx';
import IssueFilters, { readFilters } from '../components/IssueFilters.jsx';

const PAGE_SIZE = 15;

function formatDay(iso) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export default function ListPage() {
  const { project } = useOutletContext();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const status = params.get('status') || '';
  const sort = params.get('sort') || '-updatedAt';
  const page = Number(params.get('page')) || 1;

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function setParam(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value); else next.delete(name);
    if (name !== 'page') next.delete('page');
    setParams(next, { replace: name !== 'page' });
  }

  useEffect(() => {
    let cancelled = false;
    setResult(null);
    setError('');
    listIssues(project._id, { ...filters, status, sort, page, limit: PAGE_SIZE })
      .then((body) => { if (!cancelled) setResult(body); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project._id, filters.q, filters.priority, filters.assignee, status, sort, page]);

  const statusSelect = (
    <select aria-label="Status" value={status} onChange={(e) => setParam('status', e.target.value)}>
      <option value="">All statuses</option>
      {STATUSES.map((s) => <option key={s} value={s}>{STATUS_TEXT[s]}</option>)}
    </select>
  );

  return (
    <>
      <IssueFilters params={params} setParams={setParams} extra={statusSelect} />
      {error && <p className="form-error banner" role="alert">Could not load issues: {error}</p>}
      {!result && !error && <p className="loading">Loading issues…</p>}

      {result && result.data.length === 0 && (
        <div className="empty">
          <p>No issues here yet. Try other filters, or create one.</p>
          <Link to={`/issues/new?project=${project._id}`} className="btn btn-primary">Create issue</Link>
        </div>
      )}

      {result && result.data.length > 0 && (
        <div className="table-wrap">
          <table className="issue-table">
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">Title</th>
                <th scope="col">Status</th>
                <th scope="col">Priority</th>
                <th scope="col">Assignee</th>
                <th scope="col">
                  <button type="button" className="sort-button" onClick={() => setParam('sort', sort === '-updatedAt' ? 'updatedAt' : '-updatedAt')}>
                    Updated {sort === '-updatedAt' ? '(newest)' : '(oldest)'}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((issue) => (
                // The whole row opens the issue; the title is also a real link for keyboard users.
                <tr key={issue._id} className={`edge-${issue.status}`} onClick={() => navigate(`/issues/${issue._id}`)}>
                  <td><IssueKey issue={issue} /></td>
                  <td className="cell-title">
                    <Link to={`/issues/${issue._id}`} onClick={(e) => e.stopPropagation()}>{issue.title}</Link>
                    {issue.labels.map((l) => <LabelChip key={l._id} label={l} />)}
                  </td>
                  <td><StatusBadge status={issue.status} /></td>
                  <td><PriorityMeter priority={issue.priority} /></td>
                  <td>
                    <span className="person">
                      <Avatar person={issue.assignee} size="sm" />
                      {issue.assignee ? issue.assignee.name : <span className="muted">Unassigned</span>}
                    </span>
                  </td>
                  <td className="muted">{formatDay(issue.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result && result.meta.pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button type="button" className="btn" disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}>Previous</button>
          <span>Page {result.meta.page} of {result.meta.pages} ({result.meta.total} issues)</span>
          <button type="button" className="btn" disabled={page >= result.meta.pages} onClick={() => setParam('page', String(page + 1))}>Next</button>
        </nav>
      )}
    </>
  );
}
