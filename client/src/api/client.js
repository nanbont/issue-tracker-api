// One small helper for talking to the backend.
// Day 1: it exists but the pages still use fake data.
// Day 2: the pages will switch to these functions.

const TOKEN_KEY = 'issue-tracker-token';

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

  const response = await fetch(`/api${path}`, {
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
