import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { saveBlobAsFile } from '../../utils/fileHelpers';
import confetti from 'canvas-confetti';
import {
  ClipboardList,
  CheckCircle2,
  Send,
  RefreshCw,
  AlertCircle,
  BarChart3,
  MessageSquareQuote,
  Calendar,
  MapPin,
  Users,
  Download
} from 'lucide-react';

const OUTREACH_OBJECTIVE =
  'To provide meaningful opportunities to translate theological teachings into concrete acts of service, fostering faith-driven social responsibility and compassionate engagement with partner communities.';

const OUTREACH_INDICATORS = [
  'Apply life-long learning skill in facing new challenges.',
  'Prioritize others/nature over personal needs despite some personal inconveniences.',
  'Practice corporal works of mercy/environmental stewardship.',
  "Deepen one's relationship with God.",
  "Bring out the best in one's person.",
  'Strengthen Christian and human values.',
  'Participate conscientiously in collaborative team task.',
  'Utilize leadership skills.',
  'Awaken the sense of mission.',
  'Empower others/nature by bringing hope and inspiration.'
];

const CLASSIFICATIONS = ['Faculty', 'Non-Teaching Personnel', 'Student', 'Guest'];

const RATING_BADGE_COLORS = {
  4: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  3: 'bg-blue-50 text-blue-700 border-blue-200',
  2: 'bg-amber-50 text-amber-700 border-amber-200',
  1: 'bg-red-50 text-red-700 border-red-200'
};

export function OutreachEvaluationPage({ defaultActivityId = null, defaultView = null }) {
  const { user, isCoordinator, isAdmin } = useAuth();
  const isStaff = isCoordinator || isAdmin;

  const [activities, setActivities] = useState([]);
  const [selectedActivityId, setSelectedActivityId] = useState(
    defaultActivityId ? String(defaultActivityId) : ''
  );
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState(defaultView || (isAdmin ? 'summary' : 'form')); // 'form' or 'summary' (staff only)
  const [respondentFilter, setRespondentFilter] = useState('all'); // 'all' | 'students' | 'organizers'

  // Instrument Header Fields (Page 1 of PDF)
  const [evaluatorName, setEvaluatorName] = useState(user?.full_name || '');
  const [department, setDepartment] = useState(user?.course_section || '');
  const [involvement, setInvolvement] = useState(isStaff ? 'Organizer' : 'Volunteer');
  const [classification, setClassification] = useState(isStaff ? 'Faculty' : 'Student');

  // 10 Indicators (1 to 4 scale, 4 being the highest)
  const [indicators, setIndicators] = useState(Array(10).fill(4));

  // III. Narrative Evaluation
  const [likedBest, setLikedBest] = useState('');
  const [likedLeast, setLikedLeast] = useState('');
  const [learningsInsights, setLearningsInsights] = useState('');
  const [suggestionsRecommendations, setSuggestionsRecommendations] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [savedRecord, setSavedRecord] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [downloadingEvalId, setDownloadingEvalId] = useState(null);

  const handleDownloadEvalPdf = async (evalRecord) => {
    try {
      setDownloadingEvalId(evalRecord.id);
      const blob = await api.downloadOutreachEvaluationPdfBlob(evalRecord.id);
      const ident = (evalRecord.student_code || evalRecord.evaluator_name || `eval-${evalRecord.id}`).replace(/[^a-zA-Z0-9_-]+/g, '-');
      saveBlobAsFile(blob, `Outreach-Evaluation-${ident}.pdf`);
    } catch (err) {
      alert('Failed to download Evaluation PDF: ' + err.message);
    } finally {
      setDownloadingEvalId(null);
    }
  };

  const loadActivities = async () => {
    try {
      setLoading(true);
      const list = await api.getOutreachEvaluationActivities();
      setActivities(list || []);
      if (list && list.length > 0 && !selectedActivityId) {
        setSelectedActivityId(String(list[0].id));
      }
    } catch (err) {
      console.error('Failed to load outreach activities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, []);

  useEffect(() => {
    if (!selectedActivityId) return;

    async function loadMyEval() {
      try {
        const existing = await api.getMyOutreachEvaluation(selectedActivityId);
        if (existing) {
          setSavedRecord(existing);
          setEvaluatorName(existing.evaluator_name || user?.full_name || '');
          setDepartment(existing.department || user?.course_section || '');
          setInvolvement(existing.involvement || (isStaff ? 'Organizer' : 'Volunteer'));
          setClassification(existing.classification || (isStaff ? 'Faculty' : 'Student'));
          setIndicators(Array.from({ length: 10 }, (_, idx) => Number(existing[`ind_${idx + 1}`]) || 4));
          setLikedBest(existing.liked_best || '');
          setLikedLeast(existing.liked_least || '');
          setLearningsInsights(existing.learnings_insights || '');
          setSuggestionsRecommendations(existing.suggestions_recommendations || '');
        } else {
          setSavedRecord(null);
          setEvaluatorName(user?.full_name || '');
          setDepartment(user?.course_section || '');
          setInvolvement(isStaff ? 'Organizer' : 'Volunteer');
          setClassification(isStaff ? 'Faculty' : 'Student');
          setIndicators(Array(10).fill(4));
          setLikedBest('');
          setLikedLeast('');
          setLearningsInsights('');
          setSuggestionsRecommendations('');
        }
      } catch (err) {
        console.error('Failed to load existing evaluation:', err);
      }
    }

    async function loadSummary() {
      if (!isStaff) return;
      try {
        setSummaryLoading(true);
        const sum = await api.getOutreachEvaluationSummary(selectedActivityId);
        setSummaryData(sum);
      } catch (err) {
        console.error('Failed to load evaluation summary:', err);
      } finally {
        setSummaryLoading(false);
      }
    }

    loadMyEval();
    loadSummary();
  }, [selectedActivityId, isStaff, user]);

  const currentActivity = activities.find((a) => String(a.id) === String(selectedActivityId));
  const currentAverage = Number(
    (indicators.reduce((sum, v) => sum + Number(v || 0), 0) / 10).toFixed(2)
  );
  const filteredResponses = (summaryData?.responses || []).filter((r) => {
    if (respondentFilter === 'students') {
      return r.involvement === 'Volunteer' || r.classification === 'Student' || r.account_role === 'student';
    }
    if (respondentFilter === 'organizers') {
      return r.involvement === 'Organizer';
    }
    return true;
  });

  const handleRatingChange = (idx, value) => {
    setIndicators((prev) => {
      const next = [...prev];
      next[idx] = value;
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedActivityId) return;

    try {
      setSubmitting(true);
      const res = await api.submitOutreachEvaluation({
        activity_id: parseInt(selectedActivityId, 10),
        evaluator_name: evaluatorName,
        department,
        involvement,
        classification,
        indicators,
        liked_best: likedBest,
        liked_least: likedLeast,
        learnings_insights: learningsInsights,
        suggestions_recommendations: suggestionsRecommendations
      });

      setSavedRecord(res.evaluation);
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
      await loadActivities();
      if (isStaff) {
        const sum = await api.getOutreachEvaluationSummary(selectedActivityId);
        setSummaryData(sum);
      }
    } catch (err) {
      alert('Failed to submit evaluation: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`space-y-6 mx-auto ${activeView === 'summary' ? 'max-w-5xl' : 'max-w-4xl'}`}>
      {/* Page Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700">
            UNIVERSITY OF THE ASSUMPTION • CEVSO
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">
            Community Extension and Outreach Evaluation
          </h1>
          <p className="text-xs text-slate-500">
            Organizer / Volunteer Evaluation Instrument for outreach and extension activities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activities.length > 0 && (
            <select
              value={selectedActivityId}
              onChange={(e) => setSelectedActivityId(e.target.value)}
              className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-ua-navy transition max-w-xs"
            >
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.date}) {a.my_evaluation_id ? '✓' : ''}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={loadActivities}
            className="p-2 text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200"
            title="Refresh Activities"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Staff View Switcher (Form vs Aggregated Responses) */}
      {isStaff && activities.length > 0 && (
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-sm w-fit gap-1">
          <button
            type="button"
            onClick={() => setActiveView('form')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeView === 'form'
                ? 'bg-ua-blue text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Evaluate Outreach</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('summary')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeView === 'summary'
                ? 'bg-ua-blue text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Results & Responses ({summaryData?.totalResponses || 0})</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3 bg-white rounded-2xl border border-slate-200/80">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading outreach evaluation instrument...</p>
        </div>
      ) : activities.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-700 text-sm">No Outreach Activities Available to Evaluate</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {isStaff
              ? 'Publish an outreach activity first before submitting an Organizer evaluation.'
              : 'Once your volunteer application is approved or your attendance is checked in for an outreach activity, you can evaluate the program here.'}
          </p>
        </div>
      ) : activeView === 'summary' && isStaff ? (
        <div className="space-y-6">
          {summaryLoading ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-3 bg-white rounded-2xl border border-slate-200/80">
              <RefreshCw className="w-7 h-7 text-blue-600 animate-spin" />
              <p className="text-xs text-slate-500">Aggregating evaluation results...</p>
            </div>
          ) : !summaryData || summaryData.totalResponses === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-sm space-y-2">
              <BarChart3 className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-700 text-sm">No Evaluations Submitted Yet</h3>
              <p className="text-xs text-slate-500">
                Organizer and volunteer feedback for "{currentActivity?.name}" will appear here once submitted.
              </p>
            </div>
          ) : (
            <>
              {/* Overview Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-ua-blue to-blue-900 text-white rounded-2xl p-5 shadow-sm">
                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                    OVERALL OUTREACH MEAN
                  </div>
                  <div className="text-3xl font-black mt-1">
                    {summaryData.overallAverage} <span className="text-sm font-semibold text-blue-200">/ 4.0</span>
                  </div>
                  <div className="text-[11px] text-blue-200 mt-1">
                    Volunteers Avg: {summaryData.volunteerAverage ?? 0} • Organizers Avg: {summaryData.organizerAverage ?? 0}
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    TOTAL RESPONDENTS
                  </div>
                  <div className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-2">
                    <Users className="w-5 h-5 text-ua-blue" />
                    <span>{summaryData.totalResponses}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {summaryData.organizerCount} Organizer(s) • {summaryData.volunteerCount} Volunteer(s)
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    SELECTED OUTREACH
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-2">
                    {currentActivity?.name}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">{currentActivity?.date}</div>
                </div>
              </div>

              {/* Per-Indicator Means */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
                <h3 className="font-bold text-sm text-slate-900">
                  Indicator Mean Ratings (Scale 1.0 – 4.0)
                </h3>
                <div className="space-y-2.5">
                  {OUTREACH_INDICATORS.map((label, idx) => {
                    const avg = summaryData.indicatorAverages[idx] || 0;
                    const pct = Math.min(100, Math.round((avg / 4) * 100));
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs gap-4">
                          <span className="text-slate-700 font-medium">
                            {idx + 1}. {label}
                          </span>
                          <span className="font-bold text-ua-blue shrink-0">{avg.toFixed(2)} / 4.0</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-ua-blue to-amber-500 h-full rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Per-Student / Individual Respondent Rating Breakdown */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">
                      Individual Student &amp; Respondent Rating Results
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      View each student&apos;s rating across Indicators #1–#10 and their overall mean score.
                    </p>
                  </div>

                  <div className="flex bg-slate-100 p-1 rounded-xl gap-1 w-fit text-[11px] font-bold">
                    {[
                      { id: 'all', label: `All (${summaryData.responses.length})` },
                      {
                        id: 'students',
                        label: `Students / Volunteers (${summaryData.responses.filter((r) => r.involvement === 'Volunteer' || r.classification === 'Student' || r.account_role === 'student').length})`
                      },
                      {
                        id: 'organizers',
                        label: `Organizers (${summaryData.responses.filter((r) => r.involvement === 'Organizer').length})`
                      }
                    ].map((tab) => (
                      <button
                        type="button"
                        key={tab.id}
                        onClick={() => setRespondentFilter(tab.id)}
                        className={`px-2.5 py-1 rounded-lg transition ${
                          respondentFilter === tab.id
                            ? 'bg-white text-ua-blue shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredResponses.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No evaluation records match the selected filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
                        <tr>
                          <th className="py-3 px-4">Student / Respondent</th>
                          <th className="py-3 px-3">Role &amp; Dept</th>
                          {OUTREACH_INDICATORS.map((label, idx) => (
                            <th
                              key={idx}
                              className="py-3 px-1.5 text-center"
                              title={`Indicator ${idx + 1}: ${label}`}
                            >
                              #{idx + 1}
                            </th>
                          ))}
                          <th className="py-3 px-4 text-right">Mean</th>
                          <th className="py-3 px-4 text-right">PDF</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredResponses.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900">{r.evaluator_name}</div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {r.student_code ? `${r.student_code} • ` : ''}
                                {r.account_email}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className="inline-block px-2 py-0.5 rounded-full bg-blue-50 text-ua-blue font-bold text-[10px] border border-blue-200">
                                {r.involvement} • {r.classification}
                              </span>
                              {r.department && (
                                <div className="text-[10px] text-slate-500 mt-0.5">{r.department}</div>
                              )}
                            </td>
                            {Array.from({ length: 10 }, (_, idx) => {
                              const val = Number(r[`ind_${idx + 1}`]) || 0;
                              const colorCls =
                                RATING_BADGE_COLORS[val] || 'bg-slate-50 text-slate-700 border-slate-200';
                              return (
                                <td key={idx} className="py-3 px-1 text-center">
                                  <span
                                    className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-bold text-[11px] border ${colorCls}`}
                                    title={`#${idx + 1} (${OUTREACH_INDICATORS[idx]}): ${val}/4`}
                                  >
                                    {val}
                                  </span>
                                </td>
                              );
                            })}
                            <td className="py-3 px-4 text-right">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-[11px] border border-emerald-200">
                                {Number(r.average_rating).toFixed(2)} / 4.0
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDownloadEvalPdf(r)}
                                disabled={downloadingEvalId === r.id}
                                className="px-2.5 py-1 bg-ua-blue hover:bg-blue-900 text-white font-bold text-[10px] rounded-lg inline-flex items-center gap-1 transition disabled:opacity-50"
                                title="Download full Evaluation Questions & Answers PDF"
                              >
                                <Download className="w-3 h-3" />
                                <span>{downloadingEvalId === r.id ? '...' : 'PDF'}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Individual Narrative Responses */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <MessageSquareQuote className="w-4 h-4 text-amber-500" />
                  <span>Submitted Organizer & Volunteer Narrative Responses</span>
                </h3>
                <div className="space-y-4">
                  {filteredResponses.map((r) => (
                    <div key={r.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900">{r.evaluator_name}</span>
                          {r.student_code && (
                            <span className="ml-2 font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-600">
                              {r.student_code}
                            </span>
                          )}
                          {r.department && <span className="text-slate-500"> • {r.department}</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-ua-blue font-bold text-[10px] border border-blue-200">
                            {r.involvement} • {r.classification}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                            Avg: {Number(r.average_rating).toFixed(2)} / 4.0
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDownloadEvalPdf(r)}
                            disabled={downloadingEvalId === r.id}
                            className="px-2.5 py-1 bg-white hover:bg-blue-50 text-ua-blue border border-blue-200 rounded-lg font-bold text-[10px] inline-flex items-center gap-1 transition disabled:opacity-50"
                          >
                            <Download className="w-3 h-3" />
                            <span>{downloadingEvalId === r.id ? 'Generating...' : 'Download PDF'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Indicator Ratings Strip */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                          Ratings:
                        </span>
                        {Array.from({ length: 10 }, (_, idx) => {
                          const val = Number(r[`ind_${idx + 1}`]) || 0;
                          const colorCls =
                            RATING_BADGE_COLORS[val] || 'bg-white text-slate-700 border-slate-200';
                          return (
                            <span
                              key={idx}
                              className={`px-1.5 py-0.5 rounded-md font-bold text-[10px] border ${colorCls}`}
                              title={`#${idx + 1}: ${OUTREACH_INDICATORS[idx]}`}
                            >
                              #{idx + 1}: {val}
                            </span>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-[11px]">
                        <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                          <div className="font-bold text-slate-600 mb-0.5">1. Liked Best:</div>
                          <div className="text-slate-800">{r.liked_best || <span className="italic text-slate-400">No response</span>}</div>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                          <div className="font-bold text-slate-600 mb-0.5">2. Liked Least:</div>
                          <div className="text-slate-800">{r.liked_least || <span className="italic text-slate-400">No response</span>}</div>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                          <div className="font-bold text-slate-600 mb-0.5">3. Learnings & Insights:</div>
                          <div className="text-slate-800">{r.learnings_insights || <span className="italic text-slate-400">No response</span>}</div>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                          <div className="font-bold text-slate-600 mb-0.5">4. Suggestions / Recommendations:</div>
                          <div className="text-slate-800">{r.suggestions_recommendations || <span className="italic text-slate-400">No response</span>}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          {/* Respondent Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Name</label>
              <input
                type="text"
                value={evaluatorName}
                onChange={(e) => setEvaluatorName(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Department / Course & Section</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. BSIT / CEVSO"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Involvement in the outreach/extension service
              </label>
              <div className="flex flex-wrap gap-2">
                {['Organizer', 'Volunteer'].map((opt) => (
                  <button
                    type="button"
                    key={opt}
                    onClick={() => setInvolvement(opt)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      involvement === opt
                        ? 'bg-ua-blue text-white border-ua-blue shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Classification</label>
              <div className="flex flex-wrap gap-2">
                {CLASSIFICATIONS.map((cls) => (
                  <button
                    type="button"
                    key={cls}
                    onClick={() => setClassification(cls)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      classification === cls
                        ? 'bg-ua-blue text-white border-ua-blue shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* I. Description of Outreach/Extension Service */}
          <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5 text-xs">
            <h3 className="font-extrabold text-slate-900 uppercase tracking-wide text-[11px]">
              I. Description of Outreach/Extension Service
            </h3>
            <p className="text-slate-600 leading-relaxed">
              <strong className="text-slate-800">Objective:</strong> {OUTREACH_OBJECTIVE}
            </p>
            {currentActivity && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200/80">
                <div className="sm:col-span-3">
                  <span className="text-slate-500 font-semibold">Title of the Activity: </span>
                  <span className="font-bold text-ua-blue">{currentActivity.name}</span>
                </div>
                <div className="sm:col-span-2 flex items-center gap-1.5 text-slate-700">
                  <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  <span><strong>Location:</strong> {currentActivity.location}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span><strong>Date:</strong> {currentActivity.date}</span>
                </div>
              </div>
            )}
          </div>

          {/* II. Indicators Table (1 to 4 Scale) */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-slate-900 uppercase tracking-wide text-[11px]">
                  II. Indicators
                </h3>
                <p className="text-xs text-slate-600">
                  Instruction: On a scale of <strong>1 to 4</strong>, <strong>4 being the highest</strong>, select the number that represents the rating based on your opinion and experience.
                </p>
              </div>
              <div className="bg-blue-50 border border-blue-200 px-3.5 py-1.5 rounded-xl text-center shrink-0">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Mean Rating</span>
                <span className="text-sm font-black text-ua-blue">{currentAverage.toFixed(2)} / 4.0</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <div className="bg-slate-100/90 px-4 py-2.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-slate-700 border-b border-slate-200">
                <span>The activity avails opportunity to:</span>
                <span className="w-40 text-center shrink-0">Ratings (1 – 4)</span>
              </div>

              <div className="divide-y divide-slate-100">
                {OUTREACH_INDICATORS.map((text, idx) => (
                  <div
                    key={idx}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition"
                  >
                    <span className="text-xs text-slate-800 font-medium">
                      <strong className="text-slate-900 mr-1.5">{idx + 1}.</strong>
                      {text}
                    </span>

                    <div className="flex items-center justify-center gap-2 shrink-0 w-40">
                      {[1, 2, 3, 4].map((val) => {
                        const isSelected = indicators[idx] === val;
                        return (
                          <button
                            type="button"
                            key={val}
                            onClick={() => handleRatingChange(idx, val)}
                            className={`w-8 h-8 rounded-lg text-xs font-bold border transition ${
                              isSelected
                                ? 'bg-ua-blue text-white border-ua-blue shadow-sm'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* III. Narrative Evaluation */}
          <div className="space-y-4 pt-2">
            <div>
              <h3 className="font-extrabold text-slate-900 uppercase tracking-wide text-[11px]">
                III. Narrative Evaluation
              </h3>
              <p className="text-xs text-slate-500">
                Answer briefly the following questions for each item.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  1. What did you like best about the program/activity?
                </label>
                <textarea
                  rows={3}
                  value={likedBest}
                  onChange={(e) => setLikedBest(e.target.value)}
                  placeholder="Share what worked best in this outreach activity..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  2. What did you like least about the program/activity?
                </label>
                <textarea
                  rows={3}
                  value={likedLeast}
                  onChange={(e) => setLikedLeast(e.target.value)}
                  placeholder="Share aspects that could be improved..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  3. What are your learning/s and insight/s?
                </label>
                <textarea
                  rows={3}
                  value={learningsInsights}
                  onChange={(e) => setLearningsInsights(e.target.value)}
                  placeholder="Reflect on your learnings and insights..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  4. What would you like to suggest or recommend?
                </label>
                <textarea
                  rows={3}
                  value={suggestionsRecommendations}
                  onChange={(e) => setSuggestionsRecommendations(e.target.value)}
                  placeholder="Suggestions or recommendations for future activities..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          {/* Submit Footer */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              {savedRecord && (
                <div className="text-xs text-emerald-700 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>
                    Evaluation Saved (Mean: {Number(savedRecord.average_rating).toFixed(2)} / 4.0)
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? 'Saving...'
                  : savedRecord
                  ? 'Update Outreach Evaluation'
                  : 'Submit Outreach Evaluation'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
