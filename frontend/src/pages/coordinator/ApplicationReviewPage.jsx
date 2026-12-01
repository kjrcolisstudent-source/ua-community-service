import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { 
  ClipboardCheck, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  User, 
  Sparkles, 
  Filter, 
  RefreshCw, 
  Edit3,
  X,
  Send
} from 'lucide-react';

export function ApplicationReviewPage() {
  const [activities, setActivities] = useState([]);
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Review Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [targetApp, setTargetApp] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [taskDescription, setTaskDescription] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadActivities = async () => {
    try {
      setLoading(true);
      const acts = await api.getActivities();
      setActivities(acts);
      if (acts.length > 0 && !selectedActivityId) {
        setSelectedActivityId(String(acts[0].id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadApplications = async (activityId) => {
    if (!activityId) return;
    try {
      setLoading(true);
      const apps = await api.getActivityApplications(activityId);
      setApplications(apps);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, []);

  useEffect(() => {
    if (selectedActivityId) {
      loadApplications(selectedActivityId);
    }
  }, [selectedActivityId]);

  const handleOpenReview = (app, status) => {
    setTargetApp(app);
    setReviewStatus(status);
    setTaskDescription(app.task_description || 'General Community Outreach Support');
    setReviewNotes('');
    setReviewModalOpen(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!targetApp) return;

    try {
      setSubmitting(true);
      await api.reviewApplication(targetApp.id, {
        status: reviewStatus,
        task_description: taskDescription,
        review_notes: reviewNotes
      });

      setReviewModalOpen(false);
      loadApplications(selectedActivityId);
      loadActivities();
    } catch (err) {
      alert('Review submission failed: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const currentActivity = activities.find(a => String(a.id) === String(selectedActivityId));

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Volunteer Application Review & Task Assignment</h1>
          <p className="text-xs text-slate-500">
            Review applicant competencies, allocate activity capacity slots atomically, and assign specific venue tasks.
          </p>
        </div>

        {/* Activity Selector */}
        <div className="flex items-center gap-2">
          <select
            value={selectedActivityId}
            onChange={(e) => setSelectedActivityId(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-ua-navy transition max-w-xs"
          >
            {activities.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.volunteers_assigned}/{a.volunteers_required} slots)
              </option>
            ))}
          </select>

          <button
            onClick={() => loadApplications(selectedActivityId)}
            className="p-2 text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Activity Capacity Telemetry Banner */}
      {currentActivity && (
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">{currentActivity.name}</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-500">{currentActivity.date}</span>
          </div>

          <div className="flex items-center gap-4">
            <span>
              Capacity: <strong className="text-slate-900">{currentActivity.volunteers_assigned}</strong> / {currentActivity.volunteers_required} slots allocated
            </span>
            <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${
              currentActivity.volunteers_assigned >= currentActivity.volunteers_required
                ? 'bg-red-100 text-red-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}>
              {currentActivity.volunteers_assigned >= currentActivity.volunteers_required ? 'CAPACITY FULL' : `${currentActivity.volunteers_required - currentActivity.volunteers_assigned} SLOTS REMAINING`}
            </span>
          </div>
        </div>
      )}

      {/* Applications Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Fetching applicants...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <ClipboardCheck className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No applications submitted for this activity yet</p>
            <p className="text-[11px] text-slate-400">Applications will appear here once students apply.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {applications.map((app) => (
              <div key={app.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/50 transition">
                
                {/* Left Info */}
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sm text-slate-900">{app.full_name}</span>
                    <span className="font-mono text-xs text-blue-900 bg-blue-50 px-2 py-0.5 rounded font-semibold">
                      {app.student_code}
                    </span>
                    <span className="text-xs text-slate-500">{app.course_section}</span>

                    {/* Status Badge */}
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      app.status === 'Approved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : app.status === 'Pending'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {app.status}
                    </span>
                  </div>

                  {/* Student Skills Chips */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-slate-400 font-medium">Declared Skills:</span>
                    {app.skills?.map((s, idx) => (
                      <span key={idx} className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                        {s}
                      </span>
                    ))}
                  </div>

                  {/* Statement of Interest */}
                  {app.statement_of_interest && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 italic">
                      "{app.statement_of_interest}"
                    </p>
                  )}

                  {/* Assigned Task if approved */}
                  {app.status === 'Approved' && app.task_description && (
                    <div className="text-xs text-ua-navy bg-blue-50/80 p-2.5 rounded-xl border border-blue-100">
                      <strong>Assigned Task:</strong> {app.task_description}
                    </div>
                  )}
                </div>

                {/* Right Actions */}
                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0">
                  {app.status === 'Pending' && (
                    <>
                      <button
                        onClick={() => handleOpenReview(app, 'Approved')}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve & Assign Task</span>
                      </button>

                      <button
                        onClick={() => handleOpenReview(app, 'Rejected')}
                        className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs rounded-xl border border-red-200 transition"
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {app.status === 'Approved' && (
                    <button
                      onClick={() => handleOpenReview(app, 'Approved')}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Assigned Task</span>
                    </button>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {reviewModalOpen && targetApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            
            <div className="bg-ua-blue text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm sm:text-base">
                  {reviewStatus === 'Approved' ? 'Approve & Assign Volunteer Duty' : 'Reject Volunteer Application'}
                </h3>
                <p className="text-xs text-blue-200">{targetApp.full_name} ({targetApp.student_code})</p>
              </div>
              <button 
                onClick={() => setReviewModalOpen(false)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="p-6 space-y-4">
              {reviewStatus === 'Approved' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Assign Specific Task / Venue Duty:
                  </label>
                  <input
                    type="text"
                    value={taskDescription}
                    onChange={(e) => setTaskDescription(e.target.value)}
                    placeholder="e.g. Lead Volunteer - Triage & Vital Signs Desk"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                    required
                  />
                  <p className="text-[11px] text-slate-400">
                    This task will be visible to the volunteer on their schedule and displayed during QR check-in.
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Coordinator Notes (Optional):
                </label>
                <textarea
                  rows={2}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Feedback or briefing instructions..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-5 py-2 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2 ${
                    reviewStatus === 'Approved' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Saving...' : `Confirm ${reviewStatus}`}</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
