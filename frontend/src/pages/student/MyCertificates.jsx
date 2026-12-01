import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { 
  Award, 
  Download, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  ShieldCheck, 
  RefreshCw,
  ExternalLink,
  Eye
} from 'lucide-react';

export function MyCertificates({ onOpenCertificate, onOpenVerify }) {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCertificates = async () => {
    try {
      setLoading(true);
      const res = await api.getMyCertificates();
      setCertificates(res);
    } catch (err) {
      console.error('Failed to load certificates:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCertificates();
  }, []);

  const handleDownload = async (certId) => {
    try {
      const blob = await api.downloadCertificateBlob(certId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `UA-Certificate-${certId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert('Download error: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Earned Certificates of Commendation</h1>
          <p className="text-xs text-slate-500">
            Official verifiable certificates issued upon completion of community outreach hours and passing performance evaluations.
          </p>
        </div>

        <button
          onClick={loadCertificates}
          className="self-start sm:self-auto px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Checking certificate credentials...</p>
        </div>
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <Award className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-700 text-sm">No Certificates Issued Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Certificates are automatically unlocked once you attend an approved activity and your coordinator submits a satisfactory performance evaluation.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certificates.map((cert) => (
            <div 
              key={cert.id}
              className="bg-white rounded-2xl border border-amber-200 shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between space-y-4 relative overflow-hidden"
            >
              {/* Gold decorative accent bar */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-ua-blue via-amber-400 to-ua-blue" />

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300/60 px-2.5 py-0.5 rounded-md">
                    {cert.certificate_id}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>AUTHENTIC</span>
                  </div>
                </div>

                <h3 className="font-bold text-base text-slate-900">{cert.activity_name}</h3>
                <div className="text-xs text-ua-navy font-semibold">{cert.category_name}</div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    <span><strong>{cert.hours_rendered} Verified Hours</strong> Rendered</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>Issued Date: {cert.issue_date}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => onOpenVerify(cert.certificate_id)}
                  className="text-xs text-blue-700 hover:underline flex items-center gap-1 font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Public Verify</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onOpenCertificate(cert)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  <button
                    onClick={() => handleDownload(cert.certificate_id)}
                    className="px-3.5 py-1.5 bg-ua-blue hover:bg-blue-900 text-white text-xs font-bold rounded-xl shadow transition flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
