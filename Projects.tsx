import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { FolderPlus, FolderOpen, Trash2, Plus, Sparkles } from 'lucide-react';

interface Project {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

interface ProjectsProps {
  selectedProjectId: number | null;
  setSelectedProjectId: (id: number | null) => void;
  setActivePage: (page: string) => void;
}

export const Projects: React.FC<ProjectsProps> = ({
  selectedProjectId,
  setSelectedProjectId,
  setActivePage
}) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
      // Auto-select first project if none is selected
      if (res.data.length > 0 && !selectedProjectId) {
        setSelectedProjectId(res.data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.strip && !name.trim()) return;
    setLoading(true);

    try {
      const res = await api.post('/projects', { name, description });
      setName('');
      setDescription('');
      setShowAddForm(false);
      await fetchProjects();
      setSelectedProjectId(res.data.id);
      setActivePage('dashboard');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent selection when clicking delete
    if (!confirm('Are you sure you want to delete this project and all its requirements/stories?')) return;

    try {
      await api.delete(`/projects/${id}`);
      if (selectedProjectId === id) {
        setSelectedProjectId(null);
      }
      fetchProjects();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">Workspace Projects</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Select an active workspace project or create a new one.</p>
        </div>
        
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-md shadow-indigo-600/10 transition-all active:translate-y-[1px]"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Add Project Form */}
      {showAddForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            <span>Create New Workspace</span>
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">Project Name</label>
              <input
                type="text"
                required
                placeholder="e.g. FitTracker App"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">Description</label>
              <input
                type="text"
                placeholder="e.g. Build fitness workout and meal planning app"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center space-x-3 justify-end pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-350 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 text-white rounded-lg text-sm font-semibold transition-colors"
            >
              {loading ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      )}

      {/* Grid of Projects */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {projects.map((proj) => {
          const isActive = selectedProjectId === proj.id;
          return (
            <div
              key={proj.id}
              onClick={() => {
                setSelectedProjectId(proj.id);
                setActivePage('dashboard');
              }}
              className={`group border rounded-2xl p-6 bg-white dark:bg-slate-900 cursor-pointer shadow-sm relative overflow-hidden transition-all duration-300 hover:shadow-md ${
                isActive 
                  ? 'border-indigo-500 ring-2 ring-indigo-500/10' 
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Highlight bar for active project */}
              <div className={`absolute left-0 top-0 bottom-0 w-1.5 transition-colors ${
                isActive ? 'bg-indigo-500' : 'bg-transparent'
              }`} />

              <div className="flex justify-between items-start mb-4">
                <div className={`p-2.5 rounded-xl ${
                  isActive 
                    ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' 
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}>
                  <FolderOpen className="w-6 h-6" />
                </div>

                <button
                  onClick={(e) => handleDelete(proj.id, e)}
                  className="p-1 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-850 opacity-0 group-hover:opacity-100 transition-all"
                  title="Delete workspace"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>
              </div>

              <h3 className="font-bold text-lg text-slate-850 dark:text-slate-100 truncate">{proj.name}</h3>
              <p className="text-slate-400 text-sm mt-1 h-10 overflow-hidden line-clamp-2">{proj.description || 'No description provided.'}</p>
              
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>Created {new Date(proj.created_at).toLocaleDateString()}</span>
                {isActive && (
                  <span className="bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 px-2.5 py-0.5 rounded-full font-semibold">
                    Active
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {projects.length === 0 && (
          <div className="col-span-full py-16 flex flex-col items-center justify-center border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900/40 text-center">
            <div className="p-4 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-full mb-4">
              <FolderPlus className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">No project workspaces yet</h3>
            <p className="text-slate-400 text-sm max-w-sm mt-1">Create your first project workspace to start generating user stories with AI.</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
            >
              Add Project
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
