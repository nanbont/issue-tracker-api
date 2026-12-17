// One small helper for talking to the backend.
// Day 1: it exists but the pages still use fake data.
// Day 2: the pages will switch to these functions.

const TOKEN_KEY = 'issue-tracker-token';

// Where the backend lives.
// On your laptop this is empty, so requests go to /api and Vite forwards them to port 3000.
// Online, the hosting site sets VITE_API_URL to the backend's address,
// for example https://issue-tracker-api.onrender.com
const API_URL = import.meta.env.VITE_API_URL || '';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// apiRequest('/issues') calls GET /api/issues and returns the JSON body.
// If we have a token, it is sent in the Authorization header,
// exactly what the backend's auth middleware expects: "Bearer <token>".
export async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  // DELETE returns 204 (no body), so there is nothing to read.
  if (response.status === 204) {
    return null;
  }

  const data = await response.json();
  if (!response.ok) {
    // The backend's errorHandler always sends { status: 'error', message, details? }
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    error.details = data.details;
    throw error;
  }
  return data;
}

// ---------- Small named helpers, one per backend endpoint ----------
// They make the pages easier to read: getIssue(id) instead of apiRequest(`/issues/${id}`).

// Turns { status: 'open', q: '' } into "?status=open" (empty values are skipped).
function toQuery(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

export function login(email, password) {
  return apiRequest('/auth/login', { method: 'POST', body: { email, password } });
}

export function getMe() {
  return apiRequest('/auth/me');
}

export function logout() {
  return apiRequest('/auth/logout', { method: 'POST' });
}

export function listProjects() {
  return apiRequest(`/projects${toQuery({ limit: 100 })}`);
}

// params can have: status, priority, q, page, limit
export function listIssues(projectId, params) {
  return apiRequest(`/projects/${projectId}/issues${toQuery(params)}`);
}

export function getIssue(id) {
  return apiRequest(`/issues/${id}`);
}

export function listComments(issueId) {
  return apiRequest(`/issues/${issueId}/comments${toQuery({ limit: 100 })}`);
}

// ---------- Day 3: create, edit and delete ----------

export function getProject(id) {
  return apiRequest(`/projects/${id}`); // includes owner and members (name, email, role)
}

export function listLabels(projectId) {
  return apiRequest(`/projects/${projectId}/labels`);
}

export function createIssue(projectId, data) {
  return apiRequest(`/projects/${projectId}/issues`, { method: 'POST', body: data });
}

export function updateIssue(id, data) {
  return apiRequest(`/issues/${id}`, { method: 'PATCH', body: data });
}

export function deleteIssue(id) {
  return apiRequest(`/issues/${id}`, { method: 'DELETE' });
}

export function createComment(issueId, body) {
  return apiRequest(`/issues/${issueId}/comments`, { method: 'POST', body: { body } });
}

export function deleteComment(id) {
  return apiRequest(`/comments/${id}`, { method: 'DELETE' });
}

// ---------- Sign up, projects and members ----------

export function register(name, email, password) {
  return apiRequest('/auth/register', { method: 'POST', body: { name, email, password } });
}

export function createProject(data) {
  return apiRequest('/projects', { method: 'POST', body: data }); // { name, key, description }
}

// Only admins and project managers may list users (the backend checks this).
export function listUsers(q) {
  return apiRequest(`/users${toQuery({ q, limit: 100 })}`);
}

export function addMember(projectId, userId) {
  return apiRequest(`/projects/${projectId}/members`, { method: 'POST', body: { userId } });
}

export function removeMember(projectId, userId) {
  return apiRequest(`/projects/${projectId}/members/${userId}`, { method: 'DELETE' });
}
