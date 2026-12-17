// Keeps the list of projects you can see, for the sidebar and every page.
// reload() is called after you create a project or change its members.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { listProjects } from '../api/client.js';

const ProjectsContext = createContext(null);

export function ProjectsProvider({ children }) {
  const [projects, setProjects] = useState(null); // null = still loading
  const [error, setError] = useState('');

  const reload = useCallback(() => {
    return listProjects()
      .then((body) => { setProjects(body.data); setError(''); })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return (
    <ProjectsContext.Provider value={{ projects, error, reload }}>
      {children}
    </ProjectsContext.Provider>
  );
}

export function useProjects() {
  return useContext(ProjectsContext);
}
