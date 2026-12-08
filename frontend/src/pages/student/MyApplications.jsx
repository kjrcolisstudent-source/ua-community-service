import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { readFileAsDataUrl, saveBlobAsFile } from '../../utils/fileHelpers';
import { 
  ClipboardCheck, 
  Clock, 
  Calendar, 
  MapPin, 
  QrCode, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  RefreshCw,
  Trash2,
  FileCheck2,
  FileWarning,
  Download,
  Upload
} from 'lucide-react';

export function MyApplications({ onOpenQR }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const apps = await api.getMyApplications();
      setApplications(apps);
    } catch (err) {
      console.error('Failed to load applications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const handleWithdraw = async (appId) => {
    if (!window.confirm('Are you sure you want to withdraw this application?')) return;
    try {
      await api.withdrawApplication(appId);
      loadApplications();
    } catch (err) {
      alert('Withdrawal failed: ' + err.message);
    }
  };

  const handleDownloadBlankConsent = async (app) => {
    try {
      const blob = await api.downloadActivityParentConsentBlob(app.activity_id, false);
      saveBlobAsFile(blob, app.activity_consent_filename || 'UA-Parent-Consent-Slip.pdf');
    } catch (err) {
      alert('Failed to download Parent Consent PDF: ' + err.message);
    }
  };

  const handleDownloadSubmittedConsent = async (app) => {
    try {
      const blob = await api.downloadApplicationParentConsentBlob(app.id, true);
      saveBlobAsFile(blob, app.parent_consent_filename || 'submitted-parent-consent.pdf');
    } catch (err) {
      alert('Failed to download submitted file: ' + err.message);
    }
  };

  const handleUploadConsentForPending = async (appId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('File must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await api.uploadApplicationParentConsent(appId, {
        parent_consent_filename: file.name,
        parent_consent_data: dataUrl
      });
      loadApplications();
    } catch (err) {
      alert('Consent upload failed: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Volunteer Applications & Assignments</h1>
          <p className="text-xs text-slate-500">
            Track your application review status and view specific duties assigned by activity coordinators.
          </p>
        </div>

        <button
          onClick={loadApplications}
          className="self-start sm:self-auto p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition"
          title="Refresh List"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Applications List */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <ClipboardCheck className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-700 text-sm">No Applications Submitted</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You haven't applied for any volunteer activities yet. Explore available community outreach projects to get started!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const isApproved = app.status === 'Approved';
            const isPending = app.status === 'Pending';
            const isRejected = app.status === 'Rejected';

            return (
              <div 
                key={app.id} 
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:shadow-md transition"
              >
                <div className="space-y-2 flex-1">
                  
                  {/* Status Pill & Code */}
                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
                      isApproved 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : isPending
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {isApproved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      {isPending && <Clock className="w-3.5 h-3.5 text-amber-500" />}
                      {isRejected && <XCircle className="w-3.5 h-3.5 text-red-500" />}
                      <span>{app.status}</span>
                    </span>

                    <span className="font-mono text-xs text-slate-400">
                      Ref: {app.application_code}
                    </span>

                    <span className="text-xs text-slate-400">
                      Applied: {new Date(app.applied_at).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Activity Name */}
                  <h3 className="font-bold text-base text-slate-900">{app.activity_name}</h3>

                  {/* Schedule & Location */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-ua-blue" />
                      {app.activity_date} ({app.start_time} - {app.end_time})
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-red-500" />
                      {app.location}
                    </span>
                    <span className="font-semibold text-emerald-700">
                      {app.service_hours} Service Hours
                    </span>
                  </div>

                  {/* Parent Consent Status */}
                  {app.activity_consent_required && (
                    <div className={`p-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                      app.parent_consent_submitted
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}>
                      <div className="flex items-center gap-2 min-w-0">
                        {app.parent_consent_submitted ? (
                          <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <FileWarning className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                        <span className="font-semibold truncate">
                          {app.parent_consent_submitted
                            ? `Parent Consent Passed: ${app.parent_consent_filename}`
                            : 'Parent Consent Missing — Please upload signed PDF before approval'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownloadBlankConsent(app)}
                          className="px-2.5 py-1 bg-white hover:bg-blue-50 text-ua-blue border border-blue-200 rounded-lg font-bold text-[11px] inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>Slip PDF</span>
                        </button>

                        {app.parent_consent_submitted && (
                          <button
                            type="button"
                            onClick={() => handleDownloadSubmittedConsent(app)}
                            className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>My Upload</span>
                          </button>
                        )}

                        {isPending && (
                          <label className="px-2.5 py-1 bg-ua-blue hover:bg-blue-900 text-white rounded-lg font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                            <Upload className="w-3 h-3" />
                            <span>{app.parent_consent_submitted ? 'Replace' : 'Upload Signed'}</span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"
                              onChange={(e) => handleUploadConsentForPending(app.id, e)}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Assigned Task Banner */}
                  {isApproved && app.task_description && (
                    <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-xs space-y-1">
                      <div className="font-bold text-ua-navy">Your Assigned Duty:</div>
                      <div className="text-slate-700">{app.task_description}</div>
                      {app.reviewer_name && (
                        <div className="text-[11px] text-slate-500 pt-0.5">
                          Assigned by Coordinator: <strong className="text-slate-700">{app.reviewer_name}</strong>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Review Notes if any */}
                  {app.review_notes && (
                    <div className="text-xs text-slate-500 italic">
                      Coordinator Note: "{app.review_notes}"
                    </div>
                  )}
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-row lg:flex-col items-center lg:items-end justify-end gap-2.5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  {isApproved && (
                    <button
                      onClick={() => onOpenQR(app)}
                      className="px-4 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2"
                    >
                      <QrCode className="w-4 h-4 text-amber-300" />
                      <span>Show Attendance Pass</span>
                    </button>
                  )}

                  {isPending && (
                    <button
                      onClick={() => handleWithdraw(app.id)}
                      className="px-3.5 py-2 text-xs font-semibold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 rounded-xl transition flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Withdraw</span>
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
