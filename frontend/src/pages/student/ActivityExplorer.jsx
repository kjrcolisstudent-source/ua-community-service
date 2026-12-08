import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { ActivityCard } from '../../components/ActivityCard';
import { readFileAsDataUrl, saveBlobAsFile } from '../../utils/fileHelpers';
import { 
  Search, 
  Filter, 
  Sparkles, 
  Calendar, 
  RefreshCw, 
  X, 
  Send,
  AlertCircle,
  CheckCircle2,
  FileText,
  Download,
  Upload
} from 'lucide-react';

export function ActivityExplorer({ onOpenQR }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [categories, setCategories] = useState([]);

  // Apply Modal state
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [statement, setStatement] = useState('');
  const [consentFileName, setConsentFileName] = useState('');
  const [consentFileData, setConsentFileData] = useState('');
  const [consentError, setConsentError] = useState('');
  const [downloadingConsent, setDownloadingConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applySuccessMessage, setApplySuccessMessage] = useState('');

  const loadActivities = async () => {
    try {
      setLoading(true);
      const acts = await api.getActivities({
        search: searchTerm,
        category: selectedCategory,
        recommendedOnly: recommendedOnly ? 'true' : ''
      });
      setActivities(acts);
    } catch (err) {
      console.error('Failed to load activities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    async function init() {
      try {
        const master = await api.getMasterData();
        setCategories(master.categories || []);
      } catch (e) {
        console.error(e);
      }
    }
    init();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadActivities();
    }, 200);
    return () => clearTimeout(timer);
  }, [searchTerm, selectedCategory, recommendedOnly]);

  const handleOpenApply = (activity) => {
    setSelectedActivity(activity);
    setStatement('I am eager to contribute my skills and dedication to this community extension project.');
    setConsentFileName('');
    setConsentFileData('');
    setConsentError('');
    setApplySuccessMessage('');
    setApplyModalOpen(true);
  };

  const handleDownloadConsentForm = async () => {
    if (!selectedActivity) return;
    try {
      setDownloadingConsent(true);
      const blob = await api.downloadActivityParentConsentBlob(selectedActivity.id, false);
      saveBlobAsFile(blob, selectedActivity.parent_consent_filename || 'UA-Parent-Consent-Slip.pdf');
    } catch (err) {
      alert('Failed to download Parent Consent PDF: ' + err.message);
    } finally {
      setDownloadingConsent(false);
    }
  };

  const handleStudentConsentUpload = async (e) => {
    const file = e.target.files?.[0];
    setConsentError('');
    if (!file) return;

    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    const isPdfByExt = file.name.toLowerCase().endsWith('.pdf');
    if (!allowed.includes(file.type) && !isPdfByExt) {
      setConsentError('Please upload a PDF (.pdf) or image (JPG, PNG, WEBP) of your signed Parent Consent.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setConsentError('File size must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setConsentFileName(file.name);
      setConsentFileData(dataUrl);
    } catch (err) {
      setConsentError(err.message);
    }
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    if (!selectedActivity) return;

    const consentRequired = selectedActivity.parent_consent_required !== false;
    if (consentRequired && !consentFileData) {
      setConsentError('Please download the Parent Consent PDF, have it signed, and upload it before joining.');
      return;
    }

    try {
      setSubmitting(true);
      await api.applyForActivity({
        activity_id: selectedActivity.id,
        statement_of_interest: statement,
        ...(consentFileData ? {
          parent_consent_filename: consentFileName,
          parent_consent_data: consentFileData
        } : {})
      });

      setApplySuccessMessage('Application and signed Parent Consent submitted! It is now pending coordinator review.');
      setTimeout(() => {
        setApplyModalOpen(false);
        loadActivities();
      }, 1500);
    } catch (err) {
      alert('Application failed: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Title & Search Bar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Volunteer Activities Explorer</h1>
            <p className="text-xs text-slate-500">
              Browse Assumption community outreach projects or filter by your personal skills match.
            </p>
          </div>

          {/* Toggle for AI Recommendations */}
          <button
            onClick={() => setRecommendedOnly(!recommendedOnly)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
              recommendedOnly
                ? 'bg-amber-400 text-ua-blue border-amber-500 shadow-sm'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${recommendedOnly ? 'text-ua-blue animate-spin' : 'text-amber-500'}`} />
            <span>{recommendedOnly ? 'Showing Best Matches Only' : 'Filter Recommended (AI)'}</span>
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search Input */}
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by activity name, venue, or keywords..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
            />
          </div>

          {/* Category Dropdown */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Activities Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Matching activities to your volunteer profile...</p>
        </div>
      ) : activities.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-700 text-sm">No Activities Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search filters or turn off the recommended-only filter to browse all published campus events.
          </p>
          {recommendedOnly && (
            <button
              onClick={() => setRecommendedOnly(false)}
              className="px-4 py-2 bg-blue-50 text-blue-700 text-xs font-semibold rounded-xl hover:bg-blue-100 transition"
            >
              Show All Activities
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activities.map((act) => (
            <ActivityCard
              key={act.id}
              activity={act}
              isStudent={true}
              onApply={handleOpenApply}
              onViewQR={onOpenQR}
            />
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {applyModalOpen && selectedActivity && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            
            {/* Header */}
            <div className="bg-ua-blue text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base leading-tight">Volunteer Application</h3>
                <p className="text-xs text-blue-200">{selectedActivity.name}</p>
              </div>
              <button 
                onClick={() => setApplyModalOpen(false)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmitApplication} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {applySuccessMessage ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
                  <h4 className="font-bold text-slate-800 text-sm">Application Received!</h4>
                  <p className="text-xs text-slate-500">{applySuccessMessage}</p>
                </div>
              ) : (
                <>
                  {/* Activity Details Overview */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                    <div className="font-semibold text-slate-800">Date & Location:</div>
                    <div className="text-slate-600">{selectedActivity.date} • {selectedActivity.location}</div>
                    <div className="text-slate-600">Hours: {selectedActivity.service_hours} hrs</div>
                  </div>

                  {/* Parent Consent Download & Upload */}
                  {selectedActivity.parent_consent_required !== false && (
                    <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2">
                          <FileText className="w-4 h-4 text-ua-blue shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-slate-900">
                              Parent Consent Slip Required Before Joining
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              1. Download the official PDF form, have your parent/guardian sign it, then 2. Upload the signed file below.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadConsentForm}
                          disabled={downloadingConsent}
                          className="px-3.5 py-2 bg-ua-blue hover:bg-blue-900 text-white font-bold rounded-xl text-[11px] inline-flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{downloadingConsent ? 'Downloading...' : 'Download Parent Consent PDF'}</span>
                        </button>
                      </div>

                      <div className="bg-white rounded-xl p-3 border border-blue-100 space-y-2">
                        <label className="block font-bold text-slate-700 text-[11px]">
                          Upload Signed Parent Consent (PDF or Image) <span className="text-red-500">*</span>
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-[11px] inline-flex items-center gap-1.5 cursor-pointer border border-slate-200 transition">
                            <Upload className="w-3.5 h-3.5 text-ua-blue" />
                            <span>{consentFileName ? 'Change File' : 'Choose Signed PDF / Photo'}</span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"
                              onChange={handleStudentConsentUpload}
                              className="hidden"
                            />
                          </label>

                          {consentFileName && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate max-w-[200px]">{consentFileName}</span>
                            </span>
                          )}
                        </div>

                        {consentError && (
                          <div className="text-[11px] font-semibold text-red-600 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{consentError}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Skills Match Summary */}
                  {selectedActivity.matchPercentage > 0 && (
                    <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-amber-900">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span>Match Rating: {selectedActivity.matchPercentage}%</span>
                      </div>
                      <div className="text-amber-800 text-[11px]">
                        {selectedActivity.matchReasons?.join(' • ')}
                      </div>
                    </div>
                  )}

                  {/* Statement of Interest */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Statement of Interest / Notes for Coordinator:
                    </label>
                    <textarea
                      rows={3}
                      value={statement}
                      onChange={(e) => setStatement(e.target.value)}
                      placeholder="Why do you want to volunteer for this specific activity? Mention any relevant skills..."
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                      required
                    />
                  </div>

                  <p className="text-[11px] text-slate-400">
                    By applying, you agree to attend on time and fulfill the required service hours under the supervision of the assigned UA coordinator.
                  </p>

                  {/* Buttons */}
                  <div className="pt-2 flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setApplyModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
                    </button>
                  </div>
                </>
              )}
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
