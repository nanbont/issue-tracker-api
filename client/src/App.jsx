// App decides which page to show for each URL (this is called "routing").
// It works like the route files in the backend, but in the browser.
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import IssueListPage from './pages/IssueListPage.jsx';
import IssueDetailPage from './pages/IssueDetailPage.jsx';
import IssueFormPage from './pages/IssueFormPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* The login page has no top bar, so it sits outside the Layout */}
      <Route path="/login" element={<LoginPage />} />

      {/* Every page inside here gets the top bar from Layout */}
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/issues" replace />} />
        <Route path="/issues" element={<IssueListPage />} />
        <Route path="/issues/new" element={<IssueFormPage mode="create" />} />
        <Route path="/issues/:id" element={<IssueDetailPage />} />
        <Route path="/issues/:id/edit" element={<IssueFormPage mode="edit" />} />
      </Route>

      <Route path="*" element={<Navigate to="/issues" replace />} />
    </Routes>
  );
}
