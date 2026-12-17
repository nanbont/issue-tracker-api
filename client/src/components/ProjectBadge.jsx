// The small colored square with a project's key letters, e.g. "WE" for WEB.
const COLORS = ['#2f6fde', '#1e8e5a', '#c77c02', '#8a4fd8', '#0f8a9d', '#c8323c'];

export default function ProjectBadge({ project, large = false }) {
  let sum = 0;
  for (const char of project.key || '') sum += char.charCodeAt(0);
  return (
    <span className={large ? 'project-badge large' : 'project-badge'} style={{ background: COLORS[sum % COLORS.length] }} aria-hidden="true">
      {(project.key || '?').slice(0, 2)}
    </span>
  );
}
