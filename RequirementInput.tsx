import React, { useState } from 'react';
import api from '../services/api';
import { FileUp, Sparkles, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';

interface RequirementInputProps {
  selectedProjectId: number | null;
  setActivePage: (page: string) => void;
  setLastRequirementId: (id: number | null) => void;
}

export const RequirementInput: React.FC<RequirementInputProps> = ({
  selectedProjectId,
  setActivePage,
  setLastRequirementId
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      const ext = selectedFile.name.split('.').pop()?.toLowerCase();
      if (!['pdf', 'docx', 'txt'].includes(ext || '')) {
        setError('Unsupported document format. Only PDF, DOCX, and TXT are supported.');
        setFile(null);
      } else {
        setError(null);
        setFile(selectedFile);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) {
      setError('No active project workspace selected.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      // 1. Upload requirement
      const formData = new FormData();
      formData.append('project_id', String(selectedProjectId));
      formData.append('title', title);
      formData.append('description', description);
      if (file) {
        formData.append('file', file);
      }

      const resReq = await api.post('/requirements', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      const requirementId = resReq.data.id;
      setLastRequirementId(requirementId);

      // 2. Trigger generation task
      await api.post(`/stories/generate-stories?requirement_id=${requirementId}`);

      setSuccess(true);
      setTimeout(() => {
        setActivePage('generator');
      }, 1500);

    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit requirement specs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">Requirements Specification</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Provide business scope, upload specifications, and kick off AI story modeling.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-950/20 border border-red-900/40 text-red-400 text-sm rounded-xl flex items-center space-x-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-950/20 border border-emerald-900/40 text-emerald-400 text-sm rounded-xl flex items-center space-x-3">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Requirement logged! Redirecting to AI generator...</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form specs */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Requirement Summary Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Fitness Workout Tracking Module"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Raw Requirement Details / User Persona Scope</label>
            <textarea
              required
              rows={8}
              placeholder="Describe your goals, workflow context, user personas, or paste raw meeting notes. Example: Build a workout app where users can log details of daily workouts (sets, reps, weights), calculate progress matrices, and allow deleting history logs..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-sans"
            />
          </div>

          {/* File Upload Area */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Supporting Documentation (Optional)</label>
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center hover:border-indigo-500 transition-colors relative cursor-pointer">
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <FileUp className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">
                {file ? file.name : 'Select or drag document specs'}
              </p>
              <p className="text-xs text-slate-400 mt-1">Supported formats: PDF, DOCX, TXT (Max 5MB)</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || success}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 text-white rounded-xl text-sm font-semibold flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/10 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? 'Processing Specs...' : 'Trigger AI Engine'}</span>
          </button>
        </form>

        {/* Guides sidebar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm h-fit space-y-5">
          <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center space-x-2">
            <HelpCircle className="w-5 h-5 text-indigo-500" />
            <span>Agile Modeling Guide</span>
          </h3>
          
          <div className="space-y-4 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <div>
              <h4 className="font-semibold text-slate-700 dark:text-slate-300">NLP Analysis</h4>
              <p className="mt-1">The system runs spaCy entity extraction and NLTK phrase analyzers to deduct active actors (e.g. Guest User vs. Admin) and classify features.</p>
            </div>
            
            <div>
              <h4 className="font-semibold text-slate-700 dark:text-slate-300">Formatting Standard</h4>
              <p className="mt-1">AI models structure User Stories automatically using standard format: As a [User Type], I want [Action], so that [Benefit].</p>
            </div>

            <div>
              <h4 className="font-semibold text-slate-700 dark:text-slate-300">Acceptance Criteria</h4>
              <p className="mt-1">Each generated card populates with 3-5 measurable acceptance criteria following Agile verification guidelines.</p>
            </div>

            <div>
              <h4 className="font-semibold text-slate-700 dark:text-slate-300">Effort Weights</h4>
              <p className="mt-1">Risk profiles are estimated and story point efforts are assigned automatically following the Fibonacci scale (1, 2, 3, 5, 8, 13, 21).</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
