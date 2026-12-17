// The Board: one column per status, one card per issue.
// A project manager can drag a card to another column to change its status
// (that sends PATCH /api/issues/:id with { status }).
// Data: GET /api/projects/:projectId/issues?limit=100&q=&priority=&assignee=
import { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { listIssues, updateIssue } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { canManageProject } from '../auth/permissions.js';
import { STATUSES } from '../constants.js';
import { STATUS_TEXT } from '../components/StatusBadge.jsx';
import IssueFilters, { readFilters } from '../components/IssueFilters.jsx';
import PriorityMeter from '../components/PriorityMeter.jsx';
import LabelChip from '../components/LabelChip.jsx';
import Avatar from '../components/Avatar.jsx';
import IssueKey from '../components/IssueKey.jsx';

export default function BoardPage() {
  const { project } = useOutletContext();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);

  const [issues, setIssues] = useState(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [dragId, setDragId] = useState(null);    // the card being dragged
  const [overColumn, setOverColumn] = useState(null);

  const canMove = canManageProject(project, user);

  useEffect(() => {
    let cancelled = false;
    setError('');
    listIssues(project._id, { ...filters, limit: 100, sort: '-updatedAt' })
      .then((body) => {
        if (cancelled) return;
        setIssues(body.data);
        setTotal(body.meta.total);
      })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project._id, filters.q, filters.priority, filters.assignee]);

  // Move a card: show the change right away, then tell the backend.
  // If the backend says no, put the card back and show why.
  async function moveIssue(issueId, newStatus) {
    const issue = issues.find((i) => i._id === issueId);
    if (!issue || issue.status === newStatus) return;
    const before = issues;
    setIssues(issues.map((i) => (i._id === issueId ? { ...i, status: newStatus } : i)));
    try {
      await updateIssue(issueId, { status: newStatus });
    } catch (err) {
      setIssues(before);
      setError(`Could not move the issue: ${err.message}`);
    }
  }

  return (
    <>
      <IssueFilters
        params={params}
        setParams={setParams}
        extra={canMove ? <span className="hint board-hint">Drag cards between columns to change their status.</span> : null}
      />
      {error && <p className="form-error banner" role="alert">{error}</p>}
      {issues === null && !error && <p className="loading">Loading board…</p>}
      {issues && total > issues.length && (
        <p className="hint">Showing the 100 most recently updated of {total} issues. Use search or the List view to find older ones.</p>
      )}

      {issues && (
        <div className="board">
          {STATUSES.map((status) => {
            const cards = issues.filter((i) => i.status === status);
            return (
              <section
                key={status}
                className={`column column-${status}${overColumn === status ? ' drop-target' : ''}`}
                aria-label={STATUS_TEXT[status]}
                onDragOver={(e) => { if (dragId) { e.preventDefault(); setOverColumn(status); } }}
                onDragLeave={() => setOverColumn(null)}
                onDrop={(e) => { e.preventDefault(); setOverColumn(null); if (dragId) moveIssue(dragId, status); setDragId(null); }}
              >
                <header className="column-head">
                  <span className="column-dot" aria-hidden="true" />
                  <h2>{STATUS_TEXT[status]}</h2>
                  <span className="column-count">{cards.length}</span>
                </header>
                <ol className="cards">
                  {cards.map((issue) => (
                    <li
                      key={issue._id}
                      className={`card edge-${issue.status}${dragId === issue._id ? ' dragging' : ''}`}
                      draggable={canMove}
                      onDragStart={() => setDragId(issue._id)}
                      onDragEnd={() => { setDragId(null); setOverColumn(null); }}
                    >
                      <Link to={`/issues/${issue._id}`} className="card-title">{issue.title}</Link>
                      {issue.labels.length > 0 && (
                        <div className="card-labels">
                          {issue.labels.map((l) => <LabelChip key={l._id} label={l} />)}
                        </div>
                      )}
                      <div className="card-foot">
                        <IssueKey issue={issue} />
                        <PriorityMeter priority={issue.priority} compact />
                        <Avatar person={issue.assignee} size="sm" />
                      </div>
                    </li>
                  ))}
                </ol>
                {cards.length === 0 && <p className="column-empty">No issues</p>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
