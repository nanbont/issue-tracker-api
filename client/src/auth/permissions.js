// The same rules as the backend's src/services/accessPolicy.js,
// copied here only to decide which buttons to SHOW.
// The backend still checks every request, so hiding a button is not the security:
// it just stops people from clicking something that would fail.

function idOf(value) {
  return value && value._id ? String(value._id) : String(value);
}

// Admin, or the project manager who owns this project
export function canManageProject(project, user) {
  if (!project || !user) return false;
  if (user.role === 'admin') return true;
  return user.role === 'project_manager' && idOf(project.owner) === idOf(user._id);
}

// The person who reported the issue, or a manager of its project
export function canEditIssue(issue, project, user) {
  return idOf(issue.reporter) === idOf(user._id) || canManageProject(project, user);
}

// Your own comment, or any comment if you manage the project
export function canDeleteComment(comment, project, user) {
  return idOf(comment.author) === idOf(user._id) || canManageProject(project, user);
}

// Admins and project managers may create projects (POST /api/projects)
export function canCreateProject(user) {
  return user && (user.role === 'admin' || user.role === 'project_manager');
}

export const ROLE_TEXT = { admin: 'Administrator', project_manager: 'Project manager', member: 'Member' };
