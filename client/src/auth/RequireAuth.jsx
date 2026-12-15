// A "guard" around pages that need a logged-in user.
// Like the backend's authenticate middleware, but in the browser:
// no user means we send you to /login.
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

export default function RequireAuth({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return <p className="loading">Checking your login…</p>;
  }
  if (!user) {
    // remember where you wanted to go, so login can bring you back
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}
