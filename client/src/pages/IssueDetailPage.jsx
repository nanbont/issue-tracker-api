// One issue with its description, comments and details.
// Day 2: GET /api/issues/:id and GET /api/issues/:id/comments
import { Link, useParams } from 'react-router-dom';
import { issues, comments } from '../data/sampleData.js';
import StatusBadge from '../components/StatusBadge.jsx';
import PriorityMeter from '../components/PriorityMeter.jsx';
import LabelChip from '../components/LabelChip.jsx';
import { initials } from '../components/Layout.jsx';

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function IssueDetailPage() {
  const { id } = useParams(); // the :id part of the URL
  const issue = issues.find((i) => i._id === id);

  if (!issue) {
    return (
      <div className="empty">
        <p>This issue does not exist, or you are not a member of its project.</p>
        <Link to="/issues" className="btn">Back to issues</Link>
      </div>
    );
  }

  const issueComments = comments.filter((c) => c.issue === issue._id);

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
