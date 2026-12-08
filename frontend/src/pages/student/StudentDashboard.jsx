import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ActivityCard } from '../../components/ActivityCard';
import { 
  Clock, 
  Award, 
  Star, 
  CheckCircle2, 
  Sparkles, 
  Calendar, 
  ArrowRight, 
  QrCode, 
  AlertCircle,
  FileText
} from 'lucide-react';

export function StudentDashboard({ setActiveTab, onOpenQR, onApplyActivity }) {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalHours: 0,
    totalActivities: 0,
    averageRating: 0,
    evalCount: 0,
    pendingApps: 0,
    approvedApps: 0
  });
  const [recommendedActivities, setRecommendedActivities] = useState([]);
  const [upcomingAssignments, setUpcomingAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(false);
        // Load attendance history for verified hours
        const attRes = await api.getMyAttendanceHistory();
        // Load performance summary
        const perfRes = await api.getMyEvaluationSummary();
        // Load my applications
        const myApps = await api.getMyApplications();
        // Load recommended activities
        const acts = await api.getActivities({ recommendedOnly: 'true' });

        const approved = myApps.filter(a => a.status === 'Approved');
        const pending = myApps.filter(a => a.status === 'Pending');

        setStats({
          totalHours: attRes.totalHours || 0,
          totalActivities: attRes.totalActivities || 0,
          averageRating: perfRes.outreachCount > 0 ? perfRes.outreachAverageOverall : 0,
          evalCount: perfRes.outreachCount || 0,
          pendingApps: pending.length,
          approvedApps: approved.length
        });

        setUpcomingAssignments(approved);
        setRecommendedActivities(acts.slice(0, 3));
      } catch (err) {
        console.error('Student dashboard load error:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Welcome Hero Banner */}
      <div className="bg-gradient-to-r from-ua-blue via-ua-navy to-blue-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ua-gold/20 text-amber-300 text-xs font-bold border border-amber-400/30 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Assumption Volunteer Network</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.full_name?.split(' ')[0]}!
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-blue-100 leading-relaxed">
            Your interests in <span className="text-amber-300 font-semibold">{user?.interests?.slice(0, 2).join(', ') || 'Community Outreach'}</span> are actively matching community service opportunities across Pampanga.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('activities')}
              className="px-4 py-2.5 bg-ua-gold hover:bg-amber-400 text-ua-blue font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
            >
              <span>Explore Matching Activities</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {upcomingAssignments.length > 0 && (
              <button
                onClick={() => onOpenQR(upcomingAssignments[0])}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition flex items-center gap-2"
              >
                <QrCode className="w-4 h-4 text-amber-300" />
                <span>Show Next Attendance Pass</span>
              </button>
            )}
          </div>
        </div>

        {/* Decorative Watermark */}
        <div className="absolute right-4 bottom-2 text-white/5 select-none font-serif font-black text-9xl hidden md:block">
          UA
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-100">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{stats.totalHours}</div>
            <div className="text-xs text-slate-500 font-medium">Verified Hours</div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{stats.totalActivities}</div>
            <div className="text-xs text-slate-500 font-medium">Completed Events</div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl border border-amber-100">
            <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">
              {stats.evalCount > 0 ? Number(stats.averageRating).toFixed(2) : '0.00'}
            </div>
            <div className="text-xs text-slate-500 font-medium">Avg Evaluation / 4.0</div>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl border border-purple-100">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{stats.approvedApps}</div>
            <div className="text-xs text-slate-500 font-medium">Approved Duties</div>
          </div>
        </div>

      </div>

      {/* Upcoming Approved Assignments Section */}
      {upcomingAssignments.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-ua-blue" />
              <h2 className="font-bold text-base text-slate-900">Your Approved Volunteer Assignments</h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              {upcomingAssignments.length} Active
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {upcomingAssignments.map((app) => (
              <div key={app.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-ua-navy uppercase">{app.category_name}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-xs text-slate-500">{app.activity_date}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mt-0.5">{app.activity_name}</h4>
                  
                  {app.task_description && (
                    <div className="text-xs text-slate-600 mt-1.5 flex items-center gap-1.5 bg-blue-50/70 text-blue-950 px-2.5 py-1 rounded-lg border border-blue-100">
                      <span className="font-semibold text-blue-700">Assigned Task:</span>
                      <span>{app.task_description}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onOpenQR(app)}
                    className="px-4 py-2 bg-ua-blue hover:bg-blue-900 text-white text-xs font-bold rounded-xl shadow transition flex items-center gap-2"
                  >
                    <QrCode className="w-4 h-4 text-amber-300" />
                    <span>Present QR Pass</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Activities Grid (AI Matching Algorithm Showcase) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="font-bold text-base text-slate-900">Top Matches Based on Your Skills & Interests</h2>
              <p className="text-xs text-slate-500">Evaluated using the CEVSO Skills Matching Engine</p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('activities')}
            className="text-xs font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {recommendedActivities.map((act) => (
            <ActivityCard
              key={act.id}
              activity={act}
              isStudent={true}
              onApply={onApplyActivity}
              onViewQR={onOpenQR}
            />
          ))}
        </div>
      </div>

    </div>
  );
}
