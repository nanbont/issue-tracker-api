// App decides which page to show for each URL (this is called "routing").
// It works like the route files in the backend, but in the browser.
import { Routes, Route, Navigate } from 'react-router-dom';
import RequireAuth from './auth/RequireAuth.jsx';
import { ProjectsProvider } from './auth/ProjectsContext.jsx';
import AppShell from './components/AppShell.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import HomePage from './pages/HomePage.jsx';
import ProjectLayout from './pages/ProjectLayout.jsx';
import BoardPage from './pages/BoardPage.jsx';
import ListPage from './pages/ListPage.jsx';
import MembersPage from './pages/MembersPage.jsx';
import NewProjectPage from './pages/NewProjectPage.jsx';
import IssueDetailPage from './pages/IssueDetailPage.jsx';
import IssueFormPage from './pages/IssueFormPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Pages you can open without logging in */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Every page inside here needs a login and gets the sidebar from AppShell */}
      <Route element={<RequireAuth><ProjectsProvider><AppShell /></ProjectsProvider></RequireAuth>}>
        <Route path="/" element={<HomePage />} />
        <Route path="/projects/new" element={<NewProjectPage />} />
        <Route path="/projects/:projectId" element={<ProjectLayout />}>
          <Route index element={<BoardPage />} />
          <Route path="list" element={<ListPage />} />
          <Route path="members" element={<MembersPage />} />
        </Route>
        <Route path="/issues/new" element={<IssueFormPage mode="create" />} />
        <Route path="/issues/:id" element={<IssueDetailPage />} />
        <Route path="/issues/:id/edit" element={<IssueFormPage mode="edit" />} />
      </Route>

      {/* Old links like /issues still work */}
      <Route path="/issues" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
