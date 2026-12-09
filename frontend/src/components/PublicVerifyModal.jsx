import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { extractCertificateIdFromQR } from '../utils/qrParsers';
import { 
  Award, 
  X, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  Calendar, 
  Clock, 
  User, 
  Building 
} from 'lucide-react';

export function PublicVerifyModal({ initialCertId = '', onClose }) {
  const [certId, setCertId] = useState(initialCertId);
  const [loading, setLoading] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState('');

  const runVerification = async (rawValue) => {
    const cleanedId = extractCertificateIdFromQR(rawValue) || String(rawValue || '').trim();
    if (!cleanedId) return;

    setCertId(cleanedId);
    setLoading(true);
    setError('');
    setVerificationResult(null);

    try {
      const res = await api.verifyCertificatePublic(cleanedId);
      setVerificationResult(res);
    } catch (err) {
      setError(err.message || 'No valid University certificate found with this serial code.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCertId && initialCertId.trim()) {
      runVerification(initialCertId);
    }
  }, [initialCertId]);

  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    await runVerification(certId);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Header */}
        <div className="bg-ua-blue text-white p-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img 
              src="/ua-logo.png" 
              alt="University of the Assumption Logo" 
              className="w-10 h-10 object-contain bg-white rounded-full p-0.5 shadow-sm"
            />
            <div>
              <h3 className="font-bold text-base leading-tight">Public Certificate Verification Portal</h3>
              <p className="text-xs text-blue-200">University of the Assumption Academic & Community Credentials</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-6">
          <form onSubmit={handleVerify} className="flex gap-2 mb-5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder="Enter Certificate Serial (e.g. UA-CERT-2026-XXXXX)"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !certId.trim()}
              className="px-5 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-semibold text-xs rounded-xl shadow transition disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify'}
            </button>
          </form>

          {/* Verification Status Card */}
          {verificationResult && (
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-emerald-950">AUTHENTIC & VERIFIED</span>
                    <span className="text-[10px] bg-emerald-200 text-emerald-900 font-extrabold px-2 py-0.5 rounded-full">
                      VALID
                    </span>
                  </div>
                  <div className="text-xs font-mono text-emerald-800 font-semibold">
                    Serial ID: {verificationResult.certificateId}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-emerald-100 divide-y divide-slate-100 text-xs">
                <div className="py-2 flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Awarded Volunteer:</span>
                  <span className="font-bold text-slate-800">{verificationResult.studentName}</span>
                </div>
                <div className="py-2 flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Student ID / Course:</span>
                  <span className="font-semibold text-slate-700">{verificationResult.studentId} • {verificationResult.courseSection}</span>
                </div>
                <div className="py-2 flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Community Service Activity:</span>
                  <span className="font-bold text-blue-900 text-right max-w-xs">{verificationResult.activityName}</span>
                </div>
                <div className="py-2 flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Verified Hours Rendered:</span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {verificationResult.hoursRendered} Hours
                  </span>
                </div>
                <div className="py-2 flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Date Issued:</span>
                  <span className="font-medium text-slate-700">{verificationResult.issueDate}</span>
                </div>
                <div className="py-2 flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Authorized Coordinator:</span>
                  <span className="font-medium text-slate-700">{verificationResult.coordinatorName}</span>
                </div>
              </div>

              <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
                <span className="italic">{verificationResult.institution}</span>
                <span className="font-mono text-[10px] text-emerald-700 font-semibold">HMAC-SHA256 Match</span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-center space-y-2">
              <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
              <div className="text-sm font-bold text-red-900">Certificate Verification Failed</div>
              <p className="text-xs text-red-700">{error}</p>
              <p className="text-[11px] text-slate-500">
                Please double-check the serial code printed on the certificate or scan the official QR code directly.
              </p>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
