import React, { useState } from 'react';
import { api } from '../api/client';
import { 
  Award, 
  X, 
  Download, 
  CheckCircle2, 
  Copy, 
  ExternalLink, 
  Clock, 
  Calendar,
  ShieldCheck
} from 'lucide-react';

export function CertificateModal({ certificate, onClose }) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!certificate) return null;

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      const blob = await api.downloadCertificateBlob(certificate.certificate_id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `UA-Certificate-${certificate.certificate_id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert('Failed to download certificate PDF: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleCopySerial = () => {
    navigator.clipboard.writeText(certificate.certificate_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cfg = certificate.certificate_config || {};
  const officeName = cfg.office_name || 'COMMUNITY EXTENSION & VOLUNTEER SERVICES OFFICE';
  const certTitle = cfg.title || 'CERTIFICATE OF COMMENDATION';
  const certSubtitle = cfg.subtitle || 'This is proudly awarded to';
  const certBody =
    cfg.body_text ||
    'In grateful recognition and appreciation of invaluable service, exemplary dedication, and commendable performance rendered in:';
  const coordName = cfg.coordinator_name || certificate.coordinator_name_override || certificate.coordinator_name || 'CEVSO Coordinator';
  const coordTitle = cfg.coordinator_title || 'Activity Coordinator';
  const coordSig = cfg.coordinator_signature || certificate.coordinator_signature;
  const directorName = cfg.director_name || certificate.director_name_override || 'NORBERT JOSEPH S. GARCIA, RSW';
  const directorTitle = cfg.director_title || 'Head, Outreach / Charism (CEVSO)';
  const directorSig = cfg.director_signature || certificate.director_signature;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Header */}
        <div className="bg-ua-blue text-white p-5 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center space-x-3">
            <img 
              src="/ua-logo.png" 
              alt="University of the Assumption Logo" 
              className="w-10 h-10 object-contain bg-white rounded-full p-0.5 shadow-sm"
            />
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">Official Certificate of Commendation</h3>
              <p className="text-[11px] text-amber-300">University of the Assumption — CEVSO</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Certificate Preview Card */}
        <div className="p-6">
          <div className="border-4 border-double border-ua-navy/30 bg-gradient-to-b from-amber-50/40 via-white to-amber-50/20 p-6 rounded-2xl relative shadow-sm">
            
            {/* Top Emblem and Title */}
            <div className="text-center space-y-1 mb-6">
              <img 
                src="/ua-logo.png" 
                alt="University of the Assumption" 
                className="w-16 h-16 mx-auto object-contain mb-2 drop-shadow-sm"
              />
              <div className="text-[10px] tracking-widest uppercase font-extrabold text-ua-navy">
                UNIVERSITY OF THE ASSUMPTION
              </div>
              <div className="text-[9px] text-amber-700 tracking-wider uppercase font-semibold">
                {officeName}
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-black text-ua-blue pt-2 tracking-wide">
                {certTitle}
              </h2>
              <p className="text-xs text-slate-500 italic">{certSubtitle}</p>
            </div>

            {/* Recipient */}
            <div className="text-center my-4 py-2 border-b border-amber-300/40">
              <div className="text-lg sm:text-xl font-bold text-blue-950 font-serif tracking-wider uppercase">
                {certificate.student_name || certificate.full_name || 'Student Volunteer'}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {certificate.course_section || 'Assumption Student Volunteer'}
              </div>
            </div>

            {/* Activity Details */}
            <div className="text-center space-y-2 my-4">
              <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
                {certBody}
              </p>
              <div className="text-sm font-bold text-ua-blue">
                "{certificate.activity_name}"
              </div>
              <div className="flex items-center justify-center gap-4 text-xs text-slate-500 pt-1">
                <span className="flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <Clock className="w-3.5 h-3.5" />
                  {certificate.hours_rendered} Verified Service Hours
                </span>
                <span className="flex items-center gap-1 text-slate-500">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  Issued: {certificate.issue_date}
                </span>
              </div>
            </div>

            {/* Signatories Preview */}
            <div className="mt-5 pt-3 grid grid-cols-2 gap-6 text-center">
              <div className="flex flex-col items-center">
                {coordSig ? (
                  <img src={coordSig} alt="Coordinator Signature" className="h-10 object-contain mb-1" />
                ) : (
                  <div className="h-10" />
                )}
                <div className="w-40 border-t border-slate-400 pt-1">
                  <div className="text-[11px] font-bold text-slate-800 uppercase">{coordName}</div>
                  <div className="text-[10px] text-slate-500">{coordTitle}</div>
                </div>
              </div>

              <div className="flex flex-col items-center">
                {directorSig ? (
                  <img src={directorSig} alt="Director Signature" className="h-10 object-contain mb-1" />
                ) : (
                  <div className="h-10" />
                )}
                <div className="w-40 border-t border-slate-400 pt-1">
                  <div className="text-[11px] font-bold text-slate-800 uppercase">{directorName}</div>
                  <div className="text-[10px] text-slate-500">{directorTitle}</div>
                </div>
              </div>
            </div>

            {/* Serial & Tamper Seal */}
            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-semibold text-[11px]">
                  {certificate.certificate_id}
                </span>
                <button
                  onClick={handleCopySerial}
                  className="text-blue-600 hover:text-blue-800 text-[11px] flex items-center gap-1 underline"
                  title="Copy Certificate ID"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copied ? 'Copied!' : 'Copy ID'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Digitally Verified & Tamper-Sealed</span>
              </div>
            </div>

          </div>

          {/* Action Footer */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Format: Official PDF document formatted with university header and embedded verification QR.
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Close
              </button>

              <button
                onClick={handleDownloadPDF}
                disabled={downloading}
                className="flex items-center space-x-2 px-4 py-2 text-xs font-bold text-white bg-ua-blue hover:bg-blue-900 rounded-xl shadow-md transition disabled:opacity-50"
              >
                <Download className={`w-4 h-4 ${downloading ? 'animate-bounce' : ''}`} />
                <span>{downloading ? 'Generating PDF...' : 'Download Official PDF'}</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
