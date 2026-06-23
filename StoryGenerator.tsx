import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  CheckSquare, 
  Sparkles, 
  CornerDownRight, 
  MessageSquare, 
  Send, 
  Plus, 
  ChevronRight,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  FileCheck,
  Edit
} from 'lucide-react';

interface Requirement {
  id: number;
  title: string;
  status: string;
}

interface AcceptanceCriteria {
  id: number;
  criteria: string;
  is_met: boolean;
}

interface Task {
  id: number;
  description: string;
  status: string;
}

interface Comment {
  id: number;
  text: string;
  created_at: string;
  author_id: number;
  author?: {
    email: string;
    full_name: string;
  };
}

interface UserStory {
  id: number;
  epic_id: number;
  requirement_id: number;
  role: string;
  goal: string;
  benefit: string;
  priority: string;
  story_points: number;
  effort_estimation: number;
  risk_estimation: string;
  acceptance_criteria: AcceptanceCriteria[];
  tasks: Task[];
  comments: Comment[];
}

interface Epic {
  id: number;
  title: string;
  description: string;
}

interface StoryGeneratorProps {
  selectedProjectId: number | null;
  lastRequirementId: number | null;
}

export const StoryGenerator: React.FC<StoryGeneratorProps> = ({ 
  selectedProjectId,
  lastRequirementId
}) => {
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [selectedReqId, setSelectedReqId] = useState<number | null>(lastRequirementId);
  const [reqStatus, setReqStatus] = useState<string>('Draft');
  
  const [epics, setEpics] = useState<Epic[]>([]);
  const [activeEpicId, setActiveEpicId] = useState<number | null>(null);
  const [stories, setStories] = useState<UserStory[]>([]);
  
  const [activeStory, setActiveStory] = useState<UserStory | null>(null);
  
  // Refinement Panel
  const [showRefinePanel, setShowRefinePanel] = useState(false);
  const [refineFeedback, setRefineFeedback] = useState('');
  const [refining, setRefining] = useState(false);
  const [refinedPreview, setRefinedPreview] = useState<any>(null);

  // Comments
  const [newComment, setNewComment] = useState('');

  // Editing Story
  const [editingStoryId, setEditingStoryId] = useState<number | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editGoal, setEditGoal] = useState('');
  const [editBenefit, setEditBenefit] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editPoints, setEditPoints] = useState(0);

  // Fetch requirements
  const fetchRequirements = async () => {
    if (!selectedProjectId) return;
    try {
      const res = await api.get(`/requirements/project/${selectedProjectId}`);
      setRequirements(res.data);
      if (res.data.length > 0 && !selectedReqId) {
        setSelectedReqId(res.data[res.data.length - 1].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRequirements();
  }, [selectedProjectId]);

  // Polling requirement status if processing
  useEffect(() => {
    if (!selectedReqId || !selectedProjectId) return;
    
    const req = requirements.find(r => r.id === selectedReqId);
    const currentStatus = req ? req.status : 'Draft';
    
    if (reqStatus !== 'Processing' && reqStatus !== currentStatus) {
      setReqStatus(currentStatus);
    }

    if (reqStatus !== 'Processing') return;

    let isMounted = true;
    const checkStatus = async () => {
      try {
        const res = await api.get(`/requirements/project/${selectedProjectId}`);
        if (!isMounted) return;
        setRequirements(res.data);
        const updated = res.data.find((r: any) => r.id === selectedReqId);
        if (updated) {
          setReqStatus(updated.status);
        }
      } catch (err) {
        console.error(err);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [selectedReqId, reqStatus, requirements, selectedProjectId]);

  // Fetch stories & epics once Completed
  useEffect(() => {
    if (selectedReqId && reqStatus === 'Completed' && selectedProjectId) {
      fetchEpicsAndStories();
    }
  }, [selectedReqId, reqStatus, selectedProjectId]);

  const fetchEpicsAndStories = async () => {
    try {
      const resEpics = await api.get(`/stories/epics?project_id=${selectedProjectId}`);
      setEpics(resEpics.data);
      if (resEpics.data.length > 0) {
        setActiveEpicId(resEpics.data[0].id);
      }

      const resStories = await api.get(`/stories/?project_id=${selectedProjectId}&requirement_id=${selectedReqId}`);
      setStories(resStories.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleTaskToggle = async (taskId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'Done' ? 'Todo' : 'Done';
    try {
      await api.put(`/stories/tasks/${taskId}?status=${nextStatus}`);
      fetchEpicsAndStories();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRefineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStory || !refineFeedback.trim()) return;
    setRefining(true);
    setRefinedPreview(null);

    try {
      const res = await api.post('/stories/refine-story', {
        story_id: activeStory.id,
        feedback: refineFeedback
      });
      setRefinedPreview(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setRefining(false);
    }
  };

  const applyRefinement = async () => {
    if (!refinedPreview) return;
    try {
      // Reload everything
      await fetchEpicsAndStories();
      setActiveStory(null);
      setRefinedPreview(null);
      setRefineFeedback('');
      setShowRefinePanel(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent, storyId: number) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      await api.post('/stories/comments', {
        story_id: storyId,
        text: newComment
      });
      setNewComment('');
      fetchEpicsAndStories();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEstimateStory = async (storyId: number) => {
    try {
      await api.post(`/stories/estimate-story?story_id=${storyId}`);
      fetchEpicsAndStories();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditClick = (story: UserStory) => {
    setEditingStoryId(story.id);
    setEditRole(story.role);
    setEditGoal(story.goal);
    setEditBenefit(story.benefit);
    setEditPriority(story.priority);
    setEditPoints(story.story_points);
  };

  const handleSaveEdit = async (storyId: number) => {
    try {
      await api.put(`/stories/${storyId}`, {
        role: editRole,
        goal: editGoal,
        benefit: editBenefit,
        priority: editPriority,
        story_points: editPoints,
        effort_estimation: editPoints,
        risk_estimation: 'Medium'
      });
      setEditingStoryId(null);
      fetchEpicsAndStories();
    } catch (err) {
      console.error(err);
    }
  };

  // Filter stories for active epic
  const filteredStories = stories.filter(s => s.epic_id === activeEpicId);

  return (
    <div className="space-y-6 relative min-h-[500px]">
      
      {/* Header & Req Switcher */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">AI Story Generator</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Review, refine, and plan generated stories grouped by epic.</p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-semibold uppercase">Requirement:</span>
          <select
            value={selectedReqId || ''}
            onChange={(e) => setSelectedReqId(Number(e.target.value))}
            className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          >
            {requirements.map((r) => (
              <option key={r.id} value={r.id}>{r.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Processing State */}
      {reqStatus === 'Processing' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-16 text-center space-y-6 shadow-sm">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="space-y-2">
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">AI is crafting your agile backlog...</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto">This involves extracting entities via spaCy and generating epic categories and Fibonacci story estimates. Please wait.</p>
          </div>
        </div>
      )}

      {/* Failed State */}
      {reqStatus === 'Failed' && (
        <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-950/40 rounded-2xl p-16 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/20 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">Generation Failed</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto">An error occurred during backend AI prompt execution. Please verify your NLP setup or retry.</p>
          </div>
        </div>
      )}

      {/* Draft State */}
      {reqStatus === 'Draft' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-16 text-center space-y-4 shadow-sm">
          <FileCheck className="w-12 h-12 text-slate-350 mx-auto" />
          <div className="space-y-2">
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">Requirement Draft Ready</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto">This requirement has not been processed yet. Click generate below to initiate AI mapping.</p>
            <button
              onClick={async () => {
                if (selectedReqId) {
                  setReqStatus('Processing');
                  try {
                    await api.post(`/stories/generate-stories?requirement_id=${selectedReqId}`);
                  } catch (err) {
                    console.error(err);
                    setReqStatus('Failed');
                  }
                }
              }}
              className="bg-indigo-650 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
            >
              Generate Stories
            </button>
          </div>
        </div>
      )}

      {/* Completed Active State */}
      {reqStatus === 'Completed' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Epics Navigation list */}
          <div className="lg:col-span-1 space-y-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block px-1">Epics</span>
            <div className="space-y-1">
              {epics.map((epic) => (
                <button
                  key={epic.id}
                  onClick={() => setActiveEpicId(epic.id)}
                  className={`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold flex items-center justify-between border transition-all ${
                    activeEpicId === epic.id
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/20 dark:border-indigo-900/60 dark:text-indigo-400'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-850'
                  }`}
                >
                  <span className="truncate">{epic.title}</span>
                  <ChevronRight className={`w-4 h-4 transition-transform ${activeEpicId === epic.id ? 'rotate-90' : ''}`} />
                </button>
              ))}
            </div>
          </div>

          {/* Stories List */}
          <div className="lg:col-span-3 space-y-6">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Generated User Stories</span>
            
            <div className="space-y-6">
              {filteredStories.map((story) => {
                const isEditing = editingStoryId === story.id;
                return (
                  <div
                    key={story.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6 relative"
                  >
                    {/* Story Header Details */}
                    {isEditing ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 rounded text-sm"
                          placeholder="As a [type of user]"
                        />
                        <input
                          type="text"
                          value={editGoal}
                          onChange={(e) => setEditGoal(e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 rounded text-sm"
                          placeholder="I want to [goal]"
                        />
                        <input
                          type="text"
                          value={editBenefit}
                          onChange={(e) => setEditBenefit(e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 rounded text-sm"
                          placeholder="so that [benefit]"
                        />
                        <div className="flex space-x-3">
                          <select
                            value={editPriority}
                            onChange={(e) => setEditPriority(e.target.value)}
                            className="px-3 py-1.5 bg-slate-50 border rounded text-xs"
                          >
                            <option value="Must Have">Must Have</option>
                            <option value="Should Have">Should Have</option>
                            <option value="Nice to Have">Nice to Have</option>
                          </select>
                          <input
                            type="number"
                            value={editPoints}
                            onChange={(e) => setEditPoints(Number(e.target.value))}
                            className="w-20 px-3 py-1.5 bg-slate-50 border rounded text-xs"
                            placeholder="Points"
                          />
                          <button
                            onClick={() => handleSaveEdit(story.id)}
                            className="bg-indigo-600 text-white px-3 py-1 text-xs rounded font-semibold"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingStoryId(null)}
                            className="border px-3 py-1 text-xs rounded text-slate-500"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <p className="text-slate-800 dark:text-slate-250 font-medium text-base leading-relaxed">
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">As a</span> {story.role},<br />
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">I want to</span> {story.goal},<br />
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">so that</span> {story.benefit}.
                            </p>
                          </div>
                          
                          {/* Actions */}
                          <div className="flex items-center space-x-2 shrink-0">
                            <button
                              onClick={() => handleEditClick(story)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
                              title="Edit user story"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setActiveStory(story);
                                setShowRefinePanel(true);
                              }}
                              className="flex items-center space-x-1 border border-indigo-200 hover:bg-indigo-50 text-indigo-600 dark:border-indigo-900/60 dark:hover:bg-indigo-950/20 dark:text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Refine</span>
                            </button>
                          </div>
                        </div>

                        {/* Metadata Badges */}
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className={`px-2.5 py-1 rounded-full font-semibold border ${
                            story.priority === 'Must Have' 
                              ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400' 
                              : story.priority === 'Should Have'
                                ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/20 dark:border-amber-900/50 dark:text-amber-400'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-400'
                          }`}>
                            {story.priority}
                          </span>
                          
                          <span className="px-2.5 py-1 rounded-full bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold border border-slate-200 dark:border-slate-700 flex items-center space-x-1">
                            <span>Story Points: {story.story_points || 'Unassigned'}</span>
                            {!story.story_points && (
                              <button 
                                onClick={() => handleEstimateStory(story.id)}
                                className="text-indigo-500 hover:underline text-[10px] pl-1 font-bold"
                              >
                                Estimate
                              </button>
                            )}
                          </span>
                          
                          <span className="px-2.5 py-1 rounded-full bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold border border-slate-200 dark:border-slate-700">
                            Risk: {story.risk_estimation || 'Medium'}
                          </span>
                        </div>
                      </>
                    )}

                    {/* Collapsible details (Criteria & Tasks) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                      {/* Criteria */}
                      <div className="space-y-3">
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Acceptance Criteria</span>
                        <ul className="space-y-2">
                          {story.acceptance_criteria.map((ac) => (
                            <li key={ac.id} className="text-xs text-slate-650 dark:text-slate-400 flex items-start space-x-2 leading-relaxed">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                              <span>{ac.criteria}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Tasks */}
                      <div className="space-y-3">
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Tasks checklist</span>
                        <div className="space-y-2">
                          {story.tasks.map((task) => {
                            const isDone = task.status === 'Done';
                            return (
                              <button
                                key={task.id}
                                onClick={() => handleTaskToggle(task.id, task.status)}
                                className="w-full text-left flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-850 dark:hover:text-slate-200 transition-colors"
                              >
                                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  isDone 
                                    ? 'bg-indigo-600 border-indigo-650 text-white' 
                                    : 'border-slate-300 dark:border-slate-750'
                                }`}>
                                  {isDone && <CheckSquare className="w-3 h-3" />}
                                </div>
                                <span className={isDone ? 'line-through text-slate-400 dark:text-slate-600' : ''}>
                                  {task.description}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Collaboration / Comments */}
                    <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block flex items-center space-x-1.5">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Discussion</span>
                      </span>

                      {/* Comments feed */}
                      {story.comments.length > 0 && (
                        <div className="space-y-3 max-h-40 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 rounded-xl">
                          {story.comments.map((comment) => (
                            <div key={comment.id} className="text-xs space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-750 dark:text-slate-300">{comment.author?.full_name || 'Teammate'}</span>
                                <span className="text-slate-400 text-[10px]">{new Date(comment.created_at).toLocaleTimeString()}</span>
                              </div>
                              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{comment.text}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Comment Form */}
                      <form onSubmit={(e) => handleCommentSubmit(e, story.id)} className="flex items-center space-x-2">
                        <input
                          type="text"
                          placeholder="Reply or mention teammates..."
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="submit"
                          className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>
                );
              })}

              {filteredStories.length === 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-16 text-center text-slate-400">
                  Select an Epic from the sidebar list to view its generated user stories.
                </div>
              )}
            </div>
          </div>

        </div>
      )}

      {/* Refine slideover panel */}
      {showRefinePanel && activeStory && (
        <div className="fixed inset-y-0 right-0 w-full md:w-[480px] bg-white dark:bg-slate-900 shadow-2xl z-20 border-l border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            <div className="flex items-center justify-between border-b pb-4">
              <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                <span>Story Refinement Agent</span>
              </h3>
              <button
                onClick={() => {
                  setShowRefinePanel(false);
                  setRefinedPreview(null);
                  setRefineFeedback('');
                }}
                className="text-slate-400 hover:text-slate-600 font-semibold"
              >
                Close
              </button>
            </div>

            {/* Original Story Preview */}
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Active Story</span>
              <p className="text-xs text-slate-600 dark:text-slate-450 leading-relaxed">
                As a {activeStory.role}, I want {activeStory.goal}, so that {activeStory.benefit}.
              </p>
            </div>

            {/* AI Refinement request form */}
            {!refinedPreview ? (
              <form onSubmit={handleRefineSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Refinement feedback</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="e.g. Split this into a mobile user and a desktop user story, and add a criterion for multi-factor login verification."
                    value={refineFeedback}
                    onChange={(e) => setRefineFeedback(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={refining}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{refining ? 'Refining story wording...' : 'Request AI Refinement'}</span>
                </button>
              </form>
            ) : (
              // After Refinement preview comparison
              <div className="space-y-5">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Proposed Refined Story</span>
                
                <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/60 p-4 rounded-xl space-y-2">
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">As a</span> {refinedPreview.role},<br />
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">I want to</span> {refinedPreview.goal},<br />
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">so that</span> {refinedPreview.benefit}.
                  </p>
                </div>

                <div className="space-y-3">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Refined Acceptance Criteria</span>
                  <ul className="space-y-1.5">
                    {refinedPreview.acceptance_criteria.map((ac: string, index: number) => (
                      <li key={index} className="text-xs text-slate-500 dark:text-slate-400 flex items-start space-x-1.5">
                        <CornerDownRight className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{ac}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Refined Tasks</span>
                  <ul className="space-y-1.5">
                    {refinedPreview.tasks.map((task: string, index: number) => (
                      <li key={index} className="text-xs text-slate-500 dark:text-slate-400 flex items-start space-x-1.5">
                        <CheckSquare className="w-3.5 h-3.5 text-slate-450 shrink-0 mt-0.5" />
                        <span>{task}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex space-x-3 pt-2">
                  <button
                    onClick={applyRefinement}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
                  >
                    Accept Changes
                  </button>
                  <button
                    onClick={() => setRefinedPreview(null)}
                    className="px-4 py-2.5 border border-slate-200 dark:border-slate-850 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-500"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
