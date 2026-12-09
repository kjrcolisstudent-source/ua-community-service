import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { saveBlobAsFile } from '../../utils/fileHelpers';
import { CertificateTemplateModal } from '../../components/CertificateTemplateModal';
import { 
  Users, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  UserPlus, 
  RefreshCw, 
  Search,
  X,
  Send,
  Star,
  Award,
  Download
} from 'lucide-react';

export function AttendanceRosterPage({ onOpenCertificate, onNavigateToEvaluation }) {
  const [activities, setActivities] = useState([]);
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);

  // Manual Check-in Modal
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [submittingManual, setSubmittingManual] = useState(false);
  const [issuingForId, setIssuingForId] = useState(null);
  const [downloadingEvalId, setDownloadingEvalId] = useState(null);
  const [certEditorOpen, setCertEditorOpen] = useState(false);

  const handleDownloadEvalPdf = async (v) => {
    if (!v.outreach_eval_id) return;
    try {
      setDownloadingEvalId(v.outreach_eval_id);
      const blob = await api.downloadOutreachEvaluationPdfBlob(v.outreach_eval_id);
      const ident = (v.student_code || v.full_name || `eval-${v.outreach_eval_id}`).replace(/[^a-zA-Z0-9_-]+/g, '-');
      saveBlobAsFile(blob, `Outreach-Evaluation-${ident}.pdf`);
    } catch (err) {
      alert('Failed to download Evaluation PDF: ' + err.message);
    } finally {
      setDownloadingEvalId(null);
    }
  };

  const loadActivities = async () => {
    try {
      const acts = await api.getActivities();
      setActivities(acts);
      if (acts.length > 0 && !selectedActivityId) {
        setSelectedActivityId(String(acts[0].id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadRoster = async (activityId) => {
    if (!activityId) return;
    try {
      setLoading(true);
      const data = await api.getActivityAttendance(activityId);
      setRoster(data);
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
      loadRoster(selectedActivityId);
    }
  }, [selectedActivityId]);

  const handleManualCheckIn = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !selectedActivityId) return;

    try {
      setSubmittingManual(true);
      await api.manualVerifyAttendance({
        student_id_or_email: identifier.trim(),
        activity_id: parseInt(selectedActivityId),
        notes: manualNotes.trim()
      });

      setManualModalOpen(false);
      setIdentifier('');
      setManualNotes('');
      loadRoster(selectedActivityId);
    } catch (err) {
      alert('Manual check-in failed: ' + err.message);
    } finally {
      setSubmittingManual(false);
    }
  };

  const handleIssueCert = async (studentId) => {
    if (!selectedActivityId) return;
    try {
      setIssuingForId(studentId);
      await api.issueCertificate({
        student_id: studentId,
        activity_id: parseInt(selectedActivityId, 10)
      });
      await loadRoster(selectedActivityId);
    } catch (err) {
      alert('Failed to issue certificate: ' + err.message);
    } finally {
      setIssuingForId(null);
    }
  };

  const currentActivity = activities.find(a => String(a.id) === String(selectedActivityId));

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Activity Attendance Roster</h1>
          <p className="text-xs text-slate-500">
            Real-time verified log of volunteers present on-site with check-in timestamps and verified service hours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Activity Dropdown */}
          <select
            value={selectedActivityId}
            onChange={(e) => setSelectedActivityId(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-ua-navy transition max-w-xs"
          >
            {activities.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.date})
              </option>
            ))}
          </select>

          {/* Edit Activity Certificate Button */}
          {selectedActivityId && (
            <button
              type="button"
              onClick={() => setCertEditorOpen(true)}
              className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm"
              title="Customize Certificate Title, Text & Signatories for this activity"
            >
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>Edit Certificate</span>
            </button>
          )}

          {/* Manual Checkin Button */}
          <button
            onClick={() => setManualModalOpen(true)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5 text-amber-300" />
            <span>Manual Sign-in</span>
          </button>

          <button
            onClick={() => loadRoster(selectedActivityId)}
            className="p-2 text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200"
            title="Refresh Roster"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Roster Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700">
            Present Volunteers: <span className="text-blue-900 font-extrabold">{roster.length}</span> verified
          </span>

          {currentActivity && (
            <span className="text-slate-500">
              Activity Date: <strong>{currentActivity.date}</strong> • Expected: <strong>{currentActivity.service_hours} hrs</strong>
            </span>
          )}
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading attendance roster...</p>
          </div>
        ) : roster.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No volunteers checked in yet for this activity</p>
            <p className="text-[11px] text-slate-400">Scan volunteer QR codes or use manual sign-in to log attendance.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Volunteer Name & ID</th>
                  <th className="py-3 px-4">Course & Section</th>
                  <th className="py-3 px-4">Check-in Timestamp</th>
                  <th className="py-3 px-4">Hours Credited</th>
                  <th className="py-3 px-4">Verification Type</th>
                  <th className="py-3 px-4">Evaluation Form</th>
                  <th className="py-3 px-4">Certificate Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roster.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{v.full_name}</div>
                      <div className="font-mono text-[11px] text-blue-700 font-semibold">{v.student_code}</div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      {v.course_section}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {v.check_in_time}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        +{v.verified_hours} hrs
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium text-[11px]">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                        <span>{v.verification_method === 'QR_SCAN' ? 'AES-256 QR Scan' : 'Manual Sign-in'}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {v.outreach_eval_id ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full text-[11px] border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Passed</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDownloadEvalPdf(v)}
                              disabled={downloadingEvalId === v.outreach_eval_id}
                              className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-ua-blue border border-blue-200 rounded-md font-bold text-[10px] inline-flex items-center gap-1 transition disabled:opacity-50"
                              title="Download Student's Evaluation PDF (Questions & Answers)"
                            >
                              <Download className="w-2.5 h-2.5" />
                              <span>{downloadingEvalId === v.outreach_eval_id ? '...' : 'PDF'}</span>
                            </button>
                          </div>
                          {v.outreach_eval_submitted_at && (
                            <div className="text-[10px] text-slate-400">
                              {v.outreach_eval_submitted_at.split(' ')[0]}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full text-[11px] border border-amber-200">
                          <Clock className="w-3 h-3" />
                          <span>Pending</span>
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      {v.certificate_id ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[11px] border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Issued</span>
                        </span>
                      ) : v.outreach_eval_id ? (
                        <span className="text-blue-700 font-semibold text-[11px]">Ready to issue</span>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Needs eval form</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {v.certificate_id ? (
                          <button
                            onClick={() => onOpenCertificate({
                              certificate_id: v.certificate_id,
                              student_name: v.full_name,
                              course_section: v.course_section,
                              activity_name: currentActivity?.name,
                              hours_rendered: v.cert_hours_rendered || v.verified_hours,
                              issue_date: v.cert_issue_date || currentActivity?.date,
                              coordinator_name: v.cert_coordinator_name || v.coordinator_name,
                              coordinator_signature: v.coordinator_signature,
                              director_signature: v.director_signature,
                              coordinator_name_override: v.coordinator_name_override,
                              director_name_override: v.director_name_override,
                              certificate_config: v.certificate_config
                            })}
                            className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-lg text-[11px] border border-amber-300 transition inline-flex items-center gap-1"
                          >
                            <Award className="w-3 h-3 text-amber-600" />
                            <span>View Cert</span>
                          </button>
                        ) : v.outreach_eval_id ? (
                          <button
                            onClick={() => handleIssueCert(v.student_id)}
                            disabled={issuingForId === v.student_id}
                            className="px-2.5 py-1 bg-ua-blue hover:bg-blue-900 text-white font-semibold rounded-lg text-[11px] transition disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            <Award className="w-3 h-3 text-amber-300" />
                            <span>{issuingForId === v.student_id ? 'Issuing...' : 'Issue Cert'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            title="Student must submit their Outreach Evaluation form first"
                            className="px-2.5 py-1 bg-slate-100 text-slate-400 font-semibold rounded-lg text-[11px] border border-slate-200 cursor-not-allowed inline-flex items-center gap-1"
                          >
                            <Clock className="w-3 h-3" />
                            <span>Awaiting Eval</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Check-in Modal */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-ua-blue text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm sm:text-base">Manual Volunteer Check-in</h3>
                <p className="text-xs text-blue-200">Emergency & Camera Fallback Registration</p>
              </div>
              <button 
                onClick={() => setManualModalOpen(false)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualCheckIn} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Student ID or University Email:
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. 2022-10492 or student@ua.edu.ph"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                  required
                />
                <p className="text-[11px] text-slate-400">
                  Student must have an Approved application for this activity.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Reason / Field Notes:
                </label>
                <input
                  type="text"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="e.g. Phone battery exhausted; verified on physical roster."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setManualModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingManual}
                  className="px-5 py-2 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition disabled:opacity-50"
                >
                  {submittingManual ? 'Logging...' : 'Confirm Sign-in'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {certEditorOpen && selectedActivityId && (
        <CertificateTemplateModal
          activityId={selectedActivityId}
          activityName={currentActivity?.name}
          onClose={() => setCertEditorOpen(false)}
          onSaved={() => loadRoster(selectedActivityId)}
        />
      )}

    </div>
  );
}
