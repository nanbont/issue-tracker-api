// Shows an issue status as a small colored pill, e.g. "In progress".
// The colors live in styles/tokens.css (--status-open, --status-in_progress, ...).
export const STATUS_TEXT = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function StatusBadge({ status }) {
  return <span className={`status status-${status}`}>{STATUS_TEXT[status]}</span>;
}
