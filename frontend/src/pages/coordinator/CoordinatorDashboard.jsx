import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { 
  ScanLine, 
  ClipboardCheck, 
  Users, 
  Calendar, 
  Star, 
  ArrowRight, 
  Clock, 
  MapPin,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';

export function CoordinatorDashboard({ setActiveTab }) {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState({
    activeActivities: 0,
    pendingApps: 0,
    totalScans: 0,
    totalCertificates: 0
  });
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const m = await api.getAdminMetrics();
      const acts = await api.getActivities();

      setMetrics({
        activeActivities: m.activeActivities || 0,
        pendingApps: m.pendingApplications || 0,
        totalScans: m.totalAttendanceScans || 0,
        totalCertificates: m.totalCertificates || 0
      });

      setActivities(acts.filter(a => a.status === 'Published' || a.status === 'Ongoing'));
    } catch (err) {
      console.error('Coordinator hub load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-ua-blue via-ua-navy to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ua-gold/20 text-amber-300 text-xs font-bold border border-amber-400/30 mb-2">
            <span>CEVSO Field Coordinator Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {user?.full_name}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-xl">
            Manage volunteer assignments, verify event attendance using AES-256 encrypted QR codes, and submit student performance evaluations.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('qr-scanner')}
          className="px-5 py-3.5 bg-gradient-to-r from-ua-gold to-amber-400 text-ua-blue font-extrabold text-sm rounded-2xl shadow-lg hover:shadow-xl transition transform hover:-translate-y-0.5 flex items-center justify-center gap-2.5 shrink-0"
        >
          <ScanLine className="w-5 h-5 text-ua-blue" />
          <span>Launch QR Scanner</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{metrics.activeActivities}</div>
            <div className="text-xs text-slate-500 font-medium">Active Events</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{metrics.pendingApps}</div>
            <div className="text-xs text-slate-500 font-medium">Pending Reviews</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <ScanLine className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{metrics.totalScans}</div>
            <div className="text-xs text-slate-500 font-medium">Attendance Scans</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{metrics.totalCertificates}</div>
            <div className="text-xs text-slate-500 font-medium">Issued Certs</div>
          </div>
        </div>

      </div>

      {/* Active Outreach Projects Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-base text-slate-900">Current Community Outreach Projects</h2>
            <p className="text-xs text-slate-500">Events currently accepting applications or taking attendance</p>
          </div>
          <button
            onClick={loadData}
            className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {activities.map((act) => {
            const fillPercent = Math.min(100, Math.round((act.volunteers_assigned / (act.volunteers_required || 1)) * 100));

            return (
              <div key={act.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ua-navy bg-blue-50 px-2 py-0.5 rounded">
                      {act.category_name}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-xs text-slate-500">{act.date}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-xs text-slate-500">{act.location?.split(',')[0]}</span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900">{act.name}</h3>

                  <div className="flex items-center gap-3 text-xs text-slate-500 pt-1">
                    <span>Volunteers: <strong>{act.volunteers_assigned}</strong> of {act.volunteers_required}</span>
                    <div className="w-24 bg-slate-200 h-1.5 rounded-full overflow-hidden inline-block">
                      <div className="bg-ua-blue h-full rounded-full" style={{ width: `${fillPercent}%` }} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setActiveTab('applications-review')}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Review Applicants</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('attendance-roster')}
                    className="px-3.5 py-2 bg-ua-blue hover:bg-blue-900 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Roster & Scans</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
