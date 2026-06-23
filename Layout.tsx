import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  LayoutDashboard, 
  FolderKanban, 
  FileText, 
  Lightbulb, 
  CalendarRange, 
  Settings as SettingsIcon, 
  LogOut, 
  Sun, 
  Moon,
  FileDown
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activePage: string;
  setActivePage: (page: string) => void;
  selectedProjectId: number | null;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  activePage, 
  setActivePage,
  selectedProjectId
}) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, requiresProject: true },
    { id: 'projects', name: 'Projects', icon: FolderKanban, requiresProject: false },
    { id: 'requirement', name: 'Requirement Input', icon: FileText, requiresProject: true },
    { id: 'generator', name: 'Story Generator', icon: Lightbulb, requiresProject: true },
    { id: 'sprints', name: 'Sprint Planning', icon: CalendarRange, requiresProject: true },
    { id: 'reports', name: 'Reports & Export', icon: FileDown, requiresProject: true },
    { id: 'settings', name: 'Settings', icon: SettingsIcon, requiresProject: false },
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between z-10">
        <div>
          {/* Logo */}
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              S
            </div>
            <span className="font-bold text-xl text-slate-800 dark:text-white">StoryCraft AI</span>
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const disabled = item.requiresProject && !selectedProjectId;
              const active = activePage === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => !disabled && setActivePage(item.id)}
                  disabled={disabled}
                  className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    active 
                      ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400' 
                      : disabled 
                        ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {/* Theme toggler & Profile */}
          <div className="flex items-center justify-between px-2">
            <div className="flex flex-col">
              <span className="text-xs text-slate-400">Logged in as</span>
              <span className="text-sm font-semibold truncate max-w-[120px]" title={user?.full_name}>
                {user?.full_name}
              </span>
            </div>
            
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>

          {/* Logout */}
          <button
            onClick={logout}
            className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-darkbg-100 p-8">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
