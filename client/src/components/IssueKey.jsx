// A short reference for an issue, like "WEB-3F2A": the project key
// plus the last 4 characters of its database id. Handy to say out loud in a demo.
export function issueKey(issue) {
  const key = issue.project && issue.project.key ? issue.project.key : 'ISS';
  return `${key}-${String(issue._id).slice(-4).toUpperCase()}`;
}

export default function IssueKey({ issue }) {
  return <span className="issue-key">{issueKey(issue)}</span>;
}
