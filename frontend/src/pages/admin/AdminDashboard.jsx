import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { 
  Users, 
  Calendar, 
  Clock, 
  Award, 
  ShieldCheck, 
  TrendingUp, 
  AlertTriangle, 
  Layers, 
  CheckCircle2, 
  RefreshCw,
  FileSpreadsheet
} from 'lucide-react';

export function AdminDashboard({ setActiveTab }) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const data = await api.getAdminMetrics();
      setMetrics(data);
    } catch (err) {
      console.error('Failed to load admin metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Executive Header */}
      <div className="bg-gradient-to-r from-ua-blue via-ua-navy to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
            UNIVERSITY OF THE ASSUMPTION • CEVSO
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">Community Extension Administration</h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-xl">
            Campus Volunteer Matching, Service Hour Tracking & Verifiable Certification Intelligence.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('reports-export')}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Export CSV Records</span>
          </button>

          <button
            onClick={() => setActiveTab('security-center')}
            className="px-4 py-2.5 bg-ua-gold hover:bg-amber-400 text-ua-blue font-extrabold text-xs rounded-xl shadow transition flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-ua-blue" />
            <span>Security Center</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{metrics?.totalVolunteers || 0}</div>
            <div className="text-xs text-slate-500 font-medium">Registered Volunteers</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{metrics?.totalHoursRendered || 0}</div>
            <div className="text-xs text-slate-500 font-medium">Total Verified Hours</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{metrics?.activeActivities || 0}</div>
            <div className="text-xs text-slate-500 font-medium">Active Outreach Events</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{metrics?.totalCertificates || 0}</div>
            <div className="text-xs text-slate-500 font-medium">Issued Certificates</div>
          </div>
        </div>

      </div>

      {/* Two Column Section: Category Distribution & Top Volunteers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Category Breakdown (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-ua-blue" />
              <h2 className="font-bold text-base text-slate-900">Community Outreach Category Breakdown</h2>
            </div>
            <span className="text-xs text-slate-400">Activity Distribution</span>
          </div>

          <div className="space-y-3 pt-2">
            {metrics?.categoryStats?.map((cat, idx) => {
              const maxCount = Math.max(...metrics.categoryStats.map(c => c.count), 1);
              const percent = Math.round((cat.count / maxCount) * 100);

              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800">{cat.category_name}</span>
                    <span className="font-bold text-ua-navy">{cat.count} project{cat.count > 1 ? 's' : ''}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-ua-blue h-full rounded-full transition-all duration-500" 
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Volunteer Leaders Leaderboard (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-500" />
              <h2 className="font-bold text-base text-slate-900">Top Volunteer Leaders</h2>
            </div>
            <span className="text-xs text-slate-400">Ranked by Hours</span>
          </div>

          <div className="divide-y divide-slate-100">
            {metrics?.topVolunteers?.map((vol, index) => (
              <div key={vol.id} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                    index === 0 ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900">{vol.full_name}</div>
                    <div className="text-[10px] text-slate-500">{vol.course_section}</div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-black text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {vol.total_hours} hrs
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Rating: <strong>{vol.avg_rating}</strong>/5.0
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
