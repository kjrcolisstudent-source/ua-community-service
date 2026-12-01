import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { 
  Star, 
  Award, 
  CheckCircle2, 
  MessageSquareQuote, 
  Calendar, 
  User, 
  Sparkles,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

export function MyPerformance() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = async () => {
    try {
      setLoading(true);
      const res = await api.getMyEvaluationSummary();
      setSummary(res);
    } catch (err) {
      console.error('Failed to load performance summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const criteria = [
    { key: 'punctuality', label: 'Punctuality & Attendance', value: summary?.criteriaAverages?.punctuality || 5.0, desc: 'Timeliness of arrival, adherence to schedule and call-times.' },
    { key: 'teamwork', label: 'Teamwork & Cooperation', value: summary?.criteriaAverages?.teamwork || 5.0, desc: 'Collaboration with peers, willingness to assist other stations.' },
    { key: 'initiative', label: 'Initiative & Problem Solving', value: summary?.criteriaAverages?.initiative || 4.8, desc: 'Proactive mindset, addressing bottlenecks without waiting for prompts.' },
    { key: 'taskQuality', label: 'Task Completion & Quality', value: summary?.criteriaAverages?.taskQuality || 5.0, desc: 'Accuracy and diligence in executing assigned volunteer duties.' },
    { key: 'conduct', label: 'Conduct & Assumptionist Values', value: summary?.criteriaAverages?.conduct || 5.0, desc: 'Upholding "Virtus, Scientia, Comitas" and respect towards beneficiaries.' }
  ];

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Volunteer Performance & Rating Rubric</h1>
          <p className="text-xs text-slate-500">
            Standardized post-activity evaluations conducted by authorized CEVSO coordinators.
          </p>
        </div>

        <button
          onClick={loadSummary}
          className="self-start sm:self-auto px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Ratings</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading evaluation history...</p>
        </div>
      ) : (
        <>
          {/* Top Score Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Overall Rating Card */}
            <div className="bg-gradient-to-br from-ua-blue to-blue-900 text-white rounded-2xl p-6 shadow-md flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                  OVERALL RATING
                </span>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-5xl font-black text-white">{summary?.averageOverall || '5.0'}</span>
                  <span className="text-lg text-blue-200 font-bold">/ 5.0</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="w-5 h-5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-blue-200">
                <span>Evaluations Count:</span>
                <span className="font-bold text-white">{summary?.count || 1} Completed</span>
              </div>
            </div>

            {/* Criteria Breakdown */}
            <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-ua-blue" />
                <span>Core Competencies Rubric Breakdown</span>
              </h3>

              <div className="space-y-3">
                {criteria.map((c) => {
                  const percent = Math.min(100, Math.round((c.value / 5) * 100));
                  return (
                    <div key={c.key} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-800">{c.label}</span>
                        <span className="font-black text-ua-navy">{c.value.toFixed(1)} / 5.0</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-ua-blue to-amber-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">{c.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Qualitative Written Feedback Section */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <MessageSquareQuote className="w-4 h-4 text-ua-gold" />
              <span>Coordinator Commendations & Field Notes</span>
            </h3>

            {summary?.evaluations?.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No written evaluation notes yet.</p>
            ) : (
              <div className="space-y-4">
                {summary?.evaluations?.map((ev) => (
                  <div key={ev.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="font-bold text-xs text-slate-900">{ev.activity_name}</div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-ua-navy">{ev.coordinator_name || 'Activity Coordinator'}</span>
                        <span>•</span>
                        <span>{new Date(ev.evaluated_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {ev.commendations && (
                      <p className="text-xs text-slate-700 italic bg-white p-3 rounded-xl border border-slate-100">
                        "{ev.commendations}"
                      </p>
                    )}

                    {ev.areas_for_improvement && (
                      <div className="text-[11px] text-slate-500">
                        <strong>Growth Opportunity:</strong> {ev.areas_for_improvement}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

    </div>
  );
}
