import React, { useState } from 'react';
import { api } from '../api/client';
import { saveBlobAsFile } from '../utils/fileHelpers';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  AlertCircle,
  QrCode,
  Tag,
  FileText,
  Download
} from 'lucide-react';

export function ActivityCard({ activity, onApply, onViewQR, isStudent = false }) {
  const [showMatchDetails, setShowMatchDetails] = useState(false);
  const [downloadingConsent, setDownloadingConsent] = useState(false);

  const handleDownloadConsent = async () => {
    try {
      setDownloadingConsent(true);
      const blob = await api.downloadActivityParentConsentBlob(activity.id, false);
      saveBlobAsFile(blob, activity.parent_consent_filename || 'UA-Parent-Consent-Slip.pdf');
    } catch (err) {
      alert('Failed to download Parent Consent PDF: ' + err.message);
    } finally {
      setDownloadingConsent(false);
    }
  };

  const isFull = activity.volunteers_assigned >= activity.volunteers_required;
  const isPast = new Date(activity.date) < new Date();
  const fillPercent = Math.min(100, Math.round((activity.volunteers_assigned / (activity.volunteers_required || 1)) * 100));

  const hasHighMatch = activity.matchPercentage && activity.matchPercentage >= 70;
  const hasMediumMatch = activity.matchPercentage && activity.matchPercentage >= 40 && activity.matchPercentage < 70;

  const appStatus = activity.userApplication?.status;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden group">
      
      {/* Top Banner / Category Header */}
      <div className="p-5 pb-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          
          {/* Category Badge */}
          <span 
            className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border"
            style={{
              backgroundColor: `${activity.category_color || '#1D4ED8'}15`,
              color: activity.category_color || '#1D4ED8',
              borderColor: `${activity.category_color || '#1D4ED8'}30`
            }}
          >
            {activity.category_name}
          </span>

          {/* Skills Matching Badge (Only shown to students) */}
          {isStudent && activity.matchPercentage > 0 && (
            <button
              onClick={() => setShowMatchDetails(!showMatchDetails)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition ${
                hasHighMatch
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : hasMediumMatch
                  ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                  : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
              }`}
              title="Click to see why this activity matches your skills"
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              <span>{activity.matchPercentage}% Match</span>
              {showMatchDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}

        </div>

        {/* Title */}
        <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-ua-navy transition">
          {activity.name}
        </h3>

        {/* Schedule & Location */}
        <div className="mt-3 space-y-1.5 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-ua-blue shrink-0" />
            <span>{activity.date}</span>
            <span className="text-slate-300">•</span>
            <Clock className="w-3.5 h-3.5 text-ua-gold shrink-0" />
            <span>{activity.start_time} - {activity.end_time} ({activity.service_hours} hrs)</span>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
            <span className="truncate">{activity.location}</span>
          </div>
        </div>

        {/* Description Snippet */}
        <p className="mt-3 text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {activity.description}
        </p>

        {/* Parent Consent PDF Indicator */}
        {activity.parent_consent_required !== false && (
          <div className="mt-3 p-2 bg-blue-50/70 border border-blue-100 rounded-xl flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ua-blue">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>Parent Consent PDF Required</span>
            </span>
            <button
              type="button"
              onClick={handleDownloadConsent}
              disabled={downloadingConsent}
              className="px-2 py-1 bg-white hover:bg-blue-100 text-ua-blue border border-blue-200 rounded-lg font-bold inline-flex items-center gap-1 transition disabled:opacity-50"
            >
              <Download className="w-3 h-3" />
              <span>{downloadingConsent ? '...' : 'PDF'}</span>
            </button>
          </div>
        )}

        {/* Match Breakdown Expandable Section */}
        {showMatchDetails && activity.matchReasons && (
          <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5 animate-in fade-in duration-100">
            <div className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Why Recommended For You:</span>
            </div>
            <ul className="list-disc list-inside text-slate-600 space-y-1 text-[11px]">
              {activity.matchReasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Bottom Footer & Actions */}
      <div className="p-5 pt-3 bg-slate-50/50 border-t border-slate-100">
        
        {/* Slot Progress Bar */}
        <div className="mb-3">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-500 font-medium">Volunteers Assigned</span>
            <span className="font-bold text-slate-800">
              {activity.volunteers_assigned} / {activity.volunteers_required}
              <span className="text-slate-400 font-normal"> ({activity.remaining_slots} slots left)</span>
            </span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-300 ${
                fillPercent >= 100 ? 'bg-red-500' : fillPercent >= 80 ? 'bg-amber-500' : 'bg-ua-blue'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        {/* Action Button */}
        {isStudent && (
          <div>
            {appStatus === 'Approved' ? (
              <div className="flex items-center gap-2">
                <div className="flex-1 px-3 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Approved & Assigned</span>
                </div>
                <button
                  onClick={() => onViewQR(activity)}
                  className="px-3.5 py-2 bg-ua-blue hover:bg-blue-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition"
                  title="Show Attendance QR"
                >
                  <QrCode className="w-4 h-4 text-amber-300" />
                  <span>Pass</span>
                </button>
              </div>
            ) : appStatus === 'Pending' ? (
              <div className="w-full py-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold text-center">
                Application Submitted (Pending Review)
              </div>
            ) : appStatus === 'Rejected' ? (
              <div className="w-full py-2 bg-slate-100 text-slate-500 rounded-xl text-xs font-medium text-center">
                Application Not Accepted
              </div>
            ) : isFull ? (
              <div className="w-full py-2 bg-slate-100 text-slate-400 rounded-xl text-xs font-medium text-center">
                Registration Full
              </div>
            ) : (
              <button
                onClick={() => onApply(activity)}
                className="w-full py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-sm hover:shadow transition flex items-center justify-center gap-2"
              >
                <span>Apply as Volunteer</span>
              </button>
            )}
          </div>
        )}

        {!isStudent && (
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Status: <strong className="text-slate-800">{activity.status}</strong></span>
            <span>Coordinator: <strong className="text-slate-800">{activity.coordinator_name || 'CEVSO Lead'}</strong></span>
          </div>
        )}

      </div>

    </div>
  );
}
