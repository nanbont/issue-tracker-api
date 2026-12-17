// Keeps track of WHO is logged in, for the whole app.
//
// React "context" is like a notice board: AuthProvider pins the current user
// on it, and any page can read it with useAuth() instead of passing it around.
import { createContext, useContext, useEffect, useState } from 'react';
import * as api from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true while we check a saved token when the page first opens
  const [checking, setChecking] = useState(true);

  // When the app starts: if a token was saved earlier, ask the backend who it belongs to.
  useEffect(() => {
    if (!api.getToken()) {
      setChecking(false);
      return;
    }
    api.getMe()
      .then((data) => setUser(data.user))
      .catch(() => api.clearToken()) // expired or logged-out token: forget it
      .finally(() => setChecking(false));
  }, []);

  async function login(email, password) {
    const data = await api.login(email, password); // { user, token }
    api.saveToken(data.token);
    setUser(data.user);
  }

  // Sign up: the backend creates a plain "member" account and returns a token,
  // so the new person is logged in straight away.
  async function register(name, email, password) {
    const data = await api.register(name, email, password); // { user, token }
    api.saveToken(data.token);
    setUser(data.user);
  }

  async function logout() {
    try {
      await api.logout(); // the backend puts this token on its "revoked" list
    } finally {
      api.clearToken();
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, checking, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
