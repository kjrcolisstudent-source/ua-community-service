import React, { useState } from 'react';
import { api } from '../../api/client';
import { 
  FileSpreadsheet, 
  Download, 
  CheckCircle2, 
  Calendar, 
  Users, 
  Clock, 
  ShieldCheck,
  FileText
} from 'lucide-react';

export function ReportsExportPage() {
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const handleExportCSV = async () => {
    try {
      setDownloading(true);
      setDownloadSuccess(false);

      const blob = await api.exportCsvRecords();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `UA-Volunteer-Service-Hours-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      alert('CSV export failed: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Official CEVSO Service Hour Reports & Data Export</h1>
        <p className="text-xs text-slate-500">
          Generate structured CSV exports formatted for university accreditation, NSTP/CWTS compliance, and official student transcript records.
        </p>
      </div>

      {/* Main Export Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
        
        {downloadSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Official University Volunteer Service CSV file downloaded successfully!</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-blue-50/50 border border-slate-200">
          <div className="space-y-2 max-w-lg">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Comprehensive CSV Export</span>
            </div>

            <h3 className="font-bold text-base text-slate-900">
              Student Volunteer Service Transcript (All Records)
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Contains complete verified data: Student ID, Student Name, Course & Section, University Email, Activity Code, Activity Name, Category, Date, Check-in Timestamp, Verified Hours, Verification Method, Performance Rating, and Certificate Serial.
            </p>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={downloading}
            className="px-6 py-3 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2.5 shrink-0 disabled:opacity-50"
          >
            <Download className={`w-4 h-4 ${downloading ? 'animate-bounce' : ''}`} />
            <span>{downloading ? 'Compiling CSV...' : 'Export Official CSV'}</span>
          </button>
        </div>

        {/* Security Compliance Note */}
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 space-y-1">
          <div className="flex items-center gap-2 font-bold">
            <ShieldCheck className="w-4 h-4 text-amber-700" />
            <span>Data Privacy Act Compliance (University of the Assumption)</span>
          </div>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            Exports contain academic service records. Student phone numbers and confidential emergency contacts remain encrypted in the database at rest and are omitted from standard public transcript exports.
          </p>
        </div>

      </div>

    </div>
  );
}
