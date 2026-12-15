// One issue with its description, comments and details.
// Data comes from GET /api/issues/:id and GET /api/issues/:issueId/comments
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getIssue, listComments } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import PriorityMeter from '../components/PriorityMeter.jsx';
import LabelChip from '../components/LabelChip.jsx';
import { initials } from '../components/Layout.jsx';

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function IssueDetailPage() {
  const { id } = useParams(); // the :id part of the URL
  const [issue, setIssue] = useState(null);
  const [issueComments, setIssueComments] = useState([]);
  const [error, setError] = useState(null);

  // Ask for the issue and its comments at the same time (Promise.all),
  // then show the page once both answers are back.
  useEffect(() => {
    let cancelled = false;
    setIssue(null);
    setError(null);
    Promise.all([getIssue(id), listComments(id)])
      .then(([issueBody, commentsBody]) => {
        if (cancelled) return;
        setIssue(issueBody.data);
        setIssueComments(commentsBody.data);
      })
      .catch((err) => { if (!cancelled) setError(err); });
    return () => { cancelled = true; };
  }, [id]);

  if (error && error.status !== 404 && error.status !== 400) {
    return <p className="form-error" role="alert">Could not load this issue: {error.message}</p>;
  }

  if (!issue && !error) {
    return <p className="loading">Loading issue…</p>;
  }

  // The backend answers 404 both when the issue does not exist and when
  // you are not in its project, so it never leaks that a hidden issue exists.
  if (error) {
    return (
      <div className="empty">
        <p>This issue does not exist, or you are not a member of its project.</p>
        <Link to="/issues" className="btn">Back to issues</Link>
      </div>
    );
  }

  return (
    <article className={`detail edge-${issue.status}`}>
      <Link to="/issues" className="back">Back to issues</Link>
      <header className="detail-head">
        <p className="detail-project">{issue.project.name}</p>
        <h1>{issue.title}</h1>
        <div className="detail-actions">
          <Link to={`/issues/${issue._id}/edit`} className="btn">Edit issue</Link>
          <button type="button" className="btn btn-danger">Delete issue</button>
        </div>
      </header>

      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel">
            <h2>Description</h2>
            {issue.description
              ? issue.description.split('\n\n').map((para, n) => <p key={n}>{para}</p>)
              : <p className="muted">No description yet.</p>}
          </section>

          <section className="panel">
            <h2>Comments ({issueComments.length})</h2>
            {issueComments.length === 0 && <p className="muted">No comments yet.</p>}
            <ol className="comments">
              {issueComments.map((c) => (
                <li key={c._id} className="comment">
                  <span className="avatar">{initials(c.author.name)}</span>
                  <div>
                    <p className="comment-head"><strong>{c.author.name}</strong> <time dateTime={c.createdAt}>{formatDate(c.createdAt)}</time></p>
                    <p>{c.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <form className="comment-form" onSubmit={(e) => e.preventDefault()}>
              <label className="field">
                <span>Add a comment</span>
                <textarea rows="3" maxLength={2000} />
              </label>
              <button type="submit" className="btn btn-primary">Post comment</button>
            </form>
          </section>
        </div>

        <aside className="detail-side panel">
          <dl className="facts">
            <dt>Status</dt><dd><StatusBadge status={issue.status} /></dd>
            <dt>Priority</dt><dd><PriorityMeter priority={issue.priority} /></dd>
            <dt>Assignee</dt><dd>{issue.assignee ? issue.assignee.name : 'Unassigned'}</dd>
            <dt>Reporter</dt><dd>{issue.reporter.name}</dd>
            <dt>Labels</dt>
            <dd className="facts-labels">
              {issue.labels.length ? issue.labels.map((l) => <LabelChip key={l._id} label={l} />) : 'None'}
            </dd>
            <dt>Created</dt><dd>{formatDate(issue.createdAt)}</dd>
            <dt>Updated</dt><dd>{formatDate(issue.updatedAt)}</dd>
          </dl>
          {issue.attachments.length > 0 && (
            <>
              <h2>Attachments</h2>
              <ul className="attachments">
                {issue.attachments.map((a) => (
                  <li key={a._id}><a href={a.url} target="_blank" rel="noreferrer">{a.filename}</a></li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
    </article>
  );
}
