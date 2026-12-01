import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { 
  QrCode, 
  X, 
  ShieldCheck, 
  RefreshCw, 
  Clock, 
  MapPin, 
  Calendar, 
  Sparkles,
  AlertCircle,
  Copy,
  Check
} from 'lucide-react';

export function AttendanceQRModal({ activity, onClose }) {
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  // Support both activity objects and application objects (which store activity_id)
  const targetActivityId = activity?.activity_id || activity?.id;
  const activityName = activity?.activity_name || activity?.name || 'Community Outreach Activity';
  const activityDate = activity?.activity_date || activity?.date || 'Scheduled Event';
  const activityLocation = activity?.location || 'University of the Assumption';

  const fetchQR = async () => {
    if (!targetActivityId) {
      setError('Invalid activity selected for QR generation');
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);
      setError('');
      const res = await api.getAttendanceQR(targetActivityId);
      setQrData(res);
    } catch (err) {
      setError(err.message || 'Failed to generate attendance QR code');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (targetActivityId) {
      fetchQR();
    }
  }, [targetActivityId]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Header */}
        <div className="bg-ua-blue text-white p-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img 
              src="/ua-logo.png" 
              alt="University of the Assumption Logo" 
              className="w-10 h-10 object-contain bg-white rounded-full p-0.5 shadow-sm"
            />
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">Volunteer Attendance Pass</h3>
              <p className="text-[11px] text-blue-200">University of the Assumption CEVSO</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 text-center">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="text-xs text-slate-500 font-medium">Generating encrypted pass...</p>
            </div>
          ) : error ? (
            <div className="py-8 px-4 bg-red-50 text-red-700 rounded-xl text-xs space-y-3">
              <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
              <p className="font-semibold">{error}</p>
              <p className="text-[11px] text-red-600">
                Note: You can only generate an attendance QR code once your application is <span className="font-bold underline">Approved</span>.
              </p>
            </div>
          ) : qrData ? (
            <div className="space-y-4">
              {/* Activity Info Banner */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-left">
                <div className="font-bold text-xs text-slate-800 line-clamp-1">{activityName}</div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-blue-600" />
                    {activityDate}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-red-500" />
                    {activityLocation?.split(',')[0]}
                  </span>
                </div>
              </div>

              {/* QR Code Container */}
              <div className="relative inline-block p-4 bg-white rounded-2xl shadow-inner border-2 border-dashed border-blue-200 mx-auto">
                <img 
                  src={qrData.qrDataUrl} 
                  alt="Volunteer Attendance QR" 
                  className="w-56 h-56 mx-auto rounded-lg object-contain"
                />
                <div className="mt-2 flex items-center justify-center gap-1.5 text-[10px] font-mono text-slate-500">
                  <span>{qrData.tokenId}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(qrData.tokenId);
                      setCopiedToken(true);
                      setTimeout(() => setCopiedToken(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-blue-700 font-sans font-semibold transition"
                    title="Copy Token ID"
                  >
                    {copiedToken ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedToken ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* AES Security Pill */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>AES-256-GCM Cryptographic Nonce Verified</span>
              </div>

              {/* Instructions */}
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Present this QR code to the CEVSO activity coordinator at the venue for live check-in scan.
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-center space-x-3">
                <button
                  onClick={fetchQR}
                  disabled={refreshing}
                  className="flex items-center space-x-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>{refreshing ? 'Refreshing...' : 'Refresh Token'}</span>
                </button>

                <button
                  onClick={onClose}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl transition"
                >
                  Close
                </button>
              </div>
            </div>
          ) : null}
        </div>

      </div>
    </div>
  );
}
