// One issue with its description, comments and details.
// Reads:  GET /api/issues/:id, GET /api/issues/:issueId/comments, GET /api/projects/:id
// Writes: DELETE /api/issues/:id, POST /api/issues/:issueId/comments, DELETE /api/comments/:id
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as api from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { canEditIssue, canDeleteComment } from '../auth/permissions.js';
import StatusBadge from '../components/StatusBadge.jsx';
import PriorityMeter from '../components/PriorityMeter.jsx';
import LabelChip from '../components/LabelChip.jsx';
import { initials } from '../components/Layout.jsx';

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function IssueDetailPage() {
  const { id } = useParams(); // the :id part of the URL
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [project, setProject] = useState(null); // needed to know who manages it
  const [issueComments, setIssueComments] = useState([]);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(''); // a failed delete or comment
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);

  // Ask for the issue and its comments at the same time (Promise.all),
  // then load the project (we need its owner to know who may edit).
  useEffect(() => {
    let cancelled = false;
    setIssue(null);
    setError(null);
    Promise.all([api.getIssue(id), api.listComments(id)])
      .then(async ([issueBody, commentsBody]) => {
        const projectBody = await api.getProject(issueBody.data.project._id);
        if (cancelled) return;
        setIssue(issueBody.data);
        setProject(projectBody.data);
        setIssueComments(commentsBody.data);
      })
      .catch((err) => { if (!cancelled) setError(err); });
    return () => { cancelled = true; };
  }, [id]);

  async function handleDeleteIssue() {
    // window.confirm shows the browser's own "OK / Cancel" box
    if (!window.confirm(`Delete "${issue.title}" and all its comments? This cannot be undone.`)) return;
    try {
      await api.deleteIssue(issue._id);
      navigate(`/issues?project=${issue.project._id}`, { replace: true });
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function handlePostComment(event) {
    event.preventDefault();
    if (!newComment.trim()) return;
    setPosting(true);
    setActionError('');
    try {
      const body = await api.createComment(issue._id, newComment.trim());
      setIssueComments([...issueComments, body.data]); // add it to the end of the list
      setNewComment('');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setPosting(false);
    }
  }

  async function handleDeleteComment(comment) {
    if (!window.confirm('Delete this comment?')) return;
    setActionError('');
    try {
      await api.deleteComment(comment._id);
      setIssueComments(issueComments.filter((c) => c._id !== comment._id));
    } catch (err) {
      setActionError(err.message);
    }
  }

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

  const mayEdit = canEditIssue(issue, project, user);

  return (
    <article className={`detail edge-${issue.status}`}>
      <Link to={`/issues?project=${issue.project._id}`} className="back">Back to issues</Link>
      <header className="detail-head">
        <p className="detail-project">{issue.project.name}</p>
        <h1>{issue.title}</h1>
        {mayEdit && (
          <div className="detail-actions">
            <Link to={`/issues/${issue._id}/edit`} className="btn">Edit issue</Link>
            <button type="button" className="btn btn-danger" onClick={handleDeleteIssue}>Delete issue</button>
          </div>
        )}
      </header>

      {actionError && <p className="form-error" role="alert">{actionError}</p>}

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
                  <div className="comment-body">
                    <p className="comment-head">
                      <strong>{c.author.name}</strong> <time dateTime={c.createdAt}>{formatDate(c.createdAt)}</time>
                      {canDeleteComment(c, project, user) && (
                        <button type="button" className="link-button" onClick={() => handleDeleteComment(c)}>Delete</button>
                      )}
                    </p>
                    <p>{c.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <form className="comment-form" onSubmit={handlePostComment}>
              <label className="field">
                <span>Add a comment</span>
                <textarea rows="3" maxLength={2000} value={newComment} onChange={(e) => setNewComment(e.target.value)} required />
              </label>
              <button type="submit" className="btn btn-primary" disabled={posting}>
                {posting ? 'Posting…' : 'Post comment'}
              </button>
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
