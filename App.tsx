import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { RequirementInput } from './pages/RequirementInput';
import { StoryGenerator } from './pages/StoryGenerator';
import { SprintPlanning } from './pages/SprintPlanning';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';

const MainApp: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [activePage, setActivePage] = useState<string>('projects');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [lastRequirementId, setLastRequirementId] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard selectedProjectId={selectedProjectId} setActivePage={setActivePage} />;
      case 'projects':
        return (
          <Projects 
            selectedProjectId={selectedProjectId} 
            setSelectedProjectId={setSelectedProjectId} 
            setActivePage={setActivePage}
          />
        );
      case 'requirement':
        return (
          <RequirementInput 
            selectedProjectId={selectedProjectId} 
            setActivePage={setActivePage} 
            setLastRequirementId={setLastRequirementId}
          />
        );
      case 'generator':
        return <StoryGenerator selectedProjectId={selectedProjectId} lastRequirementId={lastRequirementId} />;
      case 'sprints':
        return <SprintPlanning selectedProjectId={selectedProjectId} />;
      case 'reports':
        return <Reports selectedProjectId={selectedProjectId} />;
      case 'settings':
        return <Settings />;
      default:
        return <Projects selectedProjectId={selectedProjectId} setSelectedProjectId={setSelectedProjectId} setActivePage={setActivePage} />;
    }
  };

  return (
    <Layout 
      activePage={activePage} 
      setActivePage={setActivePage}
      selectedProjectId={selectedProjectId}
    >
      {renderPage()}
    </Layout>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
