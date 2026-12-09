import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { 
  Clock, 
  Calendar, 
  CheckCircle2, 
  Award, 
  ShieldCheck, 
  Star, 
  FileText,
  Search,
  RefreshCw
} from 'lucide-react';

export function MyAttendance({ onOpenCertificate }) {
  const [history, setHistory] = useState([]);
  const [totalHours, setTotalHours] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const loadHistory = async () => {
    try {
      setLoading(true);
      const res = await api.getMyAttendanceHistory();
      setHistory(res.records || []);
      setTotalHours(res.totalHours || 0);
    } catch (err) {
      console.error('Failed to load attendance history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const filteredHistory = history.filter(item => 
    item.activity_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Top Banner with Total Hours */}
      <div className="bg-gradient-to-r from-ua-blue to-blue-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="text-xs uppercase font-extrabold tracking-widest text-amber-300">
            OFFICIAL CEVSO TRANSCRIPT
          </span>
          <h1 className="text-2xl font-black mt-1">Verified Community Service Record</h1>
          <p className="text-xs text-blue-100 mt-1 max-w-xl">
            Hours are cryptographically recorded and verified by authorized Assumption activity coordinators.
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 sm:p-5 text-center min-w-[160px]">
          <div className="text-3xl sm:text-4xl font-black text-amber-300">{totalHours}</div>
          <div className="text-xs text-blue-100 font-semibold tracking-wide uppercase mt-0.5">
            Total Hours Rendered
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        
        {/* Table Controls */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search attended activities..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
            />
          </div>

          <button
            onClick={loadHistory}
            className="self-end sm:self-auto px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Attendance Records Table */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Fetching verified service records...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Clock className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-600">No verified attendance records found</p>
            <p className="text-[11px] text-slate-400">Complete approved volunteer assignments to log your service hours.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Activity & Category</th>
                  <th className="py-3 px-4">Date & Check-in</th>
                  <th className="py-3 px-4">Verified Hours</th>
                  <th className="py-3 px-4">Verification Method</th>
                  <th className="py-3 px-4">Evaluation</th>
                  <th className="py-3 px-4 text-right">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{item.activity_name}</div>
                      <div className="text-[11px] text-ua-navy font-semibold">{item.category_name}</div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{item.activity_date}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        In: {item.check_in_time?.split(' ')[1] || item.check_in_time}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        +{item.verified_hours} hrs
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                        <span>{item.verification_method === 'QR_SCAN' ? 'AES-256 QR Scan' : 'Coordinator Manual'}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {item.outreach_eval_rating ? (
                        <div className="flex items-center gap-1 font-bold text-amber-700">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>{Number(item.outreach_eval_rating).toFixed(2)} / 4.0</span>
                        </div>
                      ) : item.overall_rating ? (
                        <div className="flex items-center gap-1 font-bold text-amber-700">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>{item.overall_rating} / 5.0</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Pending evaluation</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {item.certificate_id ? (
                        <button
                          onClick={() => onOpenCertificate({
                            certificate_id: item.certificate_id,
                            student_name: item.student_name,
                            course_section: item.course_section,
                            activity_name: item.activity_name,
                            hours_rendered: item.cert_hours_rendered || item.verified_hours,
                            issue_date: item.cert_issue_date || item.activity_date,
                            coordinator_name: item.cert_coordinator_name || item.coordinator_name,
                            coordinator_signature: item.coordinator_signature,
                            director_signature: item.director_signature,
                            coordinator_name_override: item.coordinator_name_override,
                            director_name_override: item.director_name_override,
                            certificate_config: item.certificate_config
                          })}
                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold rounded-lg text-[11px] inline-flex items-center gap-1 transition"
                        >
                          <Award className="w-3 h-3 text-amber-600" />
                          <span>View Cert</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400">Not issued</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
}
