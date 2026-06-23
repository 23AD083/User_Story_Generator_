import React, { useState } from 'react';
import api from '../services/api';
import { 
  FileText, 
  FileDown, 
  Table, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';

interface ReportsProps {
  selectedProjectId: number | null;
}

export const Reports: React.FC<ReportsProps> = ({ selectedProjectId }) => {
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleExport = async (format: string) => {
    if (!selectedProjectId) {
      setError('Please select a project first.');
      return;
    }
    setError(null);
    setSuccess(null);
    setDownloadingFormat(format);

    try {
      const res = await api.post('/export/', {
        project_id: selectedProjectId,
        format: format
      }, {
        responseType: 'blob'
      });

      // Retrieve filename from header or use default
      let filename = `project_stories.${format === 'excel' ? 'xlsx' : format}`;
      
      const blob = new Blob([res.data], { type: res.headers['content-type'] });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      setSuccess(`Export package successfully generated in ${format.toUpperCase()} format!`);
    } catch (err) {
      setError('Failed to generate export file. Verify that your backend dependencies (reportlab, python-docx, openpyxl) are installed.');
    } finally {
      setDownloadingFormat(null);
    }
  };

  const formats = [
    { id: 'pdf', name: 'PDF Document', desc: 'Sleek structured report containing cover page, story descriptions, priority matrices, criteria lists, and tasks.', icon: FileText, color: 'border-red-250 dark:border-red-950/40 text-red-600 bg-red-50 dark:bg-red-950/20' },
    { id: 'docx', name: 'Microsoft Word (DOCX)', desc: 'Standard editable MS Word document matching default enterprise specifications. Bullet criteria and checklists.', icon: FileText, color: 'border-blue-250 dark:border-blue-950/40 text-blue-600 bg-blue-50 dark:bg-blue-950/20' },
    { id: 'excel', name: 'Microsoft Excel (XLSX)', desc: 'Tabular format with styled headers and wrapped cells. Ideal for bulk edits or importing to Azure DevOps.', icon: Table, color: 'border-emerald-250 dark:border-emerald-950/40 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20' },
    { id: 'csv', name: 'Standard CSV', desc: 'Simple comma-separated format. Perfect for import integration tools like Jira Cloud Backlog Upload.', icon: FileDown, color: 'border-indigo-250 dark:border-indigo-950/40 text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">Reports & Exports</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Export generated agile metrics into various formatted documents for offline sharing or tool uploads.</p>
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
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {formats.map((fmt) => {
          const Icon = fmt.icon;
          const isDownloading = downloadingFormat === fmt.id;
          return (
            <div
              key={fmt.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className={`p-3 rounded-xl border ${fmt.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white">{fmt.name}</h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{fmt.desc}</p>
              </div>

              <button
                onClick={() => handleExport(fmt.id)}
                disabled={downloadingFormat !== null}
                className="mt-6 w-full py-2.5 bg-slate-50 hover:bg-slate-100 disabled:bg-slate-50 border border-slate-200 dark:bg-slate-950 dark:hover:bg-slate-850 dark:border-slate-850 text-slate-700 dark:text-slate-350 text-xs font-semibold rounded-xl flex items-center justify-center space-x-2 transition-colors"
              >
                <FileDown className="w-4 h-4" />
                <span>{isDownloading ? 'Generating...' : 'Export File'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
