// The small square with a project's key letters, e.g. "WE" for WEB.
export default function ProjectBadge({ project, large = false }) {
  return (
    <span className={large ? 'project-badge large' : 'project-badge'} aria-hidden="true">
      {(project.key || '?').slice(0, 2)}
    </span>
  );
}
