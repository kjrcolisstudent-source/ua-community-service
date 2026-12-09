import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { readFileAsDataUrl, saveBlobAsFile } from '../../utils/fileHelpers';
import { CertificateTemplateModal } from '../../components/CertificateTemplateModal';
import { 
  CalendarDays, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Save,
  Users,
  FileText,
  Download,
  Upload,
  RotateCcw,
  Award
} from 'lucide-react';

export function ActivityManagement() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState([]);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);

  // Form Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryName, setCategoryName] = useState('Medical Mission');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('12:00');
  const [serviceHours, setServiceHours] = useState('4.0');
  const [location, setLocation] = useState('');
  const [volunteersRequired, setVolunteersRequired] = useState(15);
  const [applicationDeadline, setApplicationDeadline] = useState('');
  const [tasksInput, setTasksInput] = useState('');
  const [status, setStatus] = useState('Published');
  const [parentConsentRequired, setParentConsentRequired] = useState(true);
  const [consentFileName, setConsentFileName] = useState('UA-Parent-Consent-Slip.pdf');
  const [consentPdfData, setConsentPdfData] = useState('');
  const [resetToDefaultConsent, setResetToDefaultConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [certTargetActivity, setCertTargetActivity] = useState(null);

  const loadActivities = async () => {
    try {
      setLoading(true);
      const acts = await api.getActivities();
      setActivities(acts);
    } catch (err) {
      console.error(err);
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
    loadActivities();
  }, []);

  const handleOpenCreate = () => {
    setEditingActivity(null);
    setName('');
    setDescription('');
    setCategoryName(categories[0]?.name || 'Medical Mission');
    setDate(new Date().toISOString().split('T')[0]);
    setStartTime('08:00');
    setEndTime('13:00');
    setServiceHours('5.0');
    setLocation('University of the Assumption, Pampanga');
    setVolunteersRequired(15);
    setApplicationDeadline(new Date().toISOString().split('T')[0]);
    setTasksInput('Volunteer Registration Desk\nLogistics & Supply Packing\nTriage Assistance');
    setStatus('Published');
    setParentConsentRequired(true);
    setConsentFileName('UA-Parent-Consent-Slip.pdf');
    setConsentPdfData('');
    setResetToDefaultConsent(false);
    setModalOpen(true);
  };

  const handleOpenEdit = (act) => {
    setEditingActivity(act);
    setName(act.name);
    setDescription(act.description);
    setCategoryName(act.category_name);
    setDate(act.date);
    setStartTime(act.start_time);
    setEndTime(act.end_time);
    setServiceHours(String(act.service_hours));
    setLocation(act.location);
    setVolunteersRequired(act.volunteers_required);
    setApplicationDeadline(act.application_deadline);
    setTasksInput((act.required_tasks || []).join('\n'));
    setStatus(act.status);
    setParentConsentRequired(act.parent_consent_required !== false);
    setConsentFileName(act.parent_consent_filename || 'UA-Parent-Consent-Slip.pdf');
    setConsentPdfData('');
    setResetToDefaultConsent(false);
    setModalOpen(true);
  };

  const handleConsentFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      alert('Please select a PDF file (.pdf) for the Parent Consent form.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('PDF file must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setConsentFileName(file.name);
      setConsentPdfData(dataUrl);
      setResetToDefaultConsent(false);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDownloadConsentPreview = async (actId = null, fileName = 'UA-Parent-Consent-Slip.pdf') => {
    try {
      const blob = actId && !consentPdfData && !resetToDefaultConsent
        ? await api.downloadActivityParentConsentBlob(actId, false)
        : await api.downloadDefaultParentConsentBlob(false);
      saveBlobAsFile(blob, fileName || 'UA-Parent-Consent-Slip.pdf');
    } catch (err) {
      alert('Unable to download Parent Consent PDF: ' + err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const tasksArray = tasksInput
      .split('\n')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const payload = {
      name,
      description,
      category_name: categoryName,
      date,
      start_time: startTime,
      end_time: endTime,
      service_hours: parseFloat(serviceHours) || 4.0,
      location,
      volunteers_required: parseInt(volunteersRequired) || 10,
      application_deadline: applicationDeadline,
      required_skills: [],
      required_tasks: tasksArray,
      status,
      parent_consent_required: parentConsentRequired,
      ...(consentPdfData ? {
        parent_consent_filename: consentFileName,
        parent_consent_pdf_data: consentPdfData
      } : {}),
      ...(resetToDefaultConsent ? { reset_to_default_consent_pdf: true } : {})
    };

    try {
      if (editingActivity) {
        await api.updateActivity(editingActivity.id, payload);
      } else {
        await api.createActivity(payload);
      }
      setModalOpen(false);
      loadActivities();
    } catch (err) {
      alert('Operation failed: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelActivity = async (id, actName) => {
    if (!window.confirm(`Are you sure you want to cancel the activity "${actName}"?`)) return;
    try {
      await api.deleteActivity(id);
      loadActivities();
    } catch (err) {
      alert('Cancellation failed: ' + err.message);
    }
  };

  const filtered = activities.filter(a => 
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.category_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Volunteer Activity Management</h1>
          <p className="text-xs text-slate-500">
            Publish community outreach events, set capacity thresholds, and assign coordinators.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Activity</span>
        </button>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        
        {/* Search */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search activities by code, title, venue..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
            />
          </div>

          <button
            onClick={loadActivities}
            className="p-2 text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* List */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading activities...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <CalendarDays className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No activities found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Code & Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date & Schedule</th>
                  <th className="py-3 px-4">Capacity & Assigned</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{act.name}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[10px] text-slate-400">{act.activity_code}</span>
                        {act.parent_consent_required !== false && (
                          <button
                            type="button"
                            onClick={() => handleDownloadConsentPreview(act.id, act.parent_consent_filename)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-ua-blue text-[10px] font-semibold border border-blue-200 transition"
                            title="Download attached Parent Consent PDF"
                          >
                            <FileText className="w-2.5 h-2.5" />
                            <span>Parent Consent PDF</span>
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-ua-navy bg-blue-50 px-2 py-0.5 rounded text-[11px]">
                        {act.category_name}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{act.date}</div>
                      <div className="text-[10px] text-slate-400">{act.start_time} - {act.end_time} ({act.service_hours}h)</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">
                          {act.volunteers_assigned} / {act.volunteers_required}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          ({act.remaining_slots} left)
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        act.status === 'Published'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : act.status === 'Full'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : act.status === 'Completed'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {act.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setCertTargetActivity(act)}
                          className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition"
                          title="Edit Activity Certificate"
                        >
                          <Award className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleOpenEdit(act)}
                          className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition"
                          title="Edit Activity"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        {act.status !== 'Cancelled' && (
                          <button
                            onClick={() => handleCancelActivity(act.id, act.name)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                            title="Cancel Activity"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            
            <div className="bg-ua-blue text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">
                  {editingActivity ? 'Edit Volunteer Activity' : 'Create Community Outreach Activity'}
                </h3>
                <p className="text-xs text-blue-200">University of the Assumption CEVSO</p>
              </div>
              <button 
                onClick={() => setModalOpen(false)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Title */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="block font-bold text-slate-700">Activity Title / Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Oplan Lingap Kalusugan: Barangay San Jose Medical Mission"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                    required
                  />
                </div>

                {/* Category */}
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Outreach Category</label>
                  <select
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                    <option value="Full">Full</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                {/* Date */}
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Event Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                    required
                  />
                </div>

                {/* Service Hours */}
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Credited Service Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    value={serviceHours}
                    onChange={(e) => setServiceHours(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                    required
                  />
                </div>

                {/* Start & End Time */}
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Start Time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">End Time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                    required
                  />
                </div>

                {/* Capacity Required */}
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Volunteer Capacity (Slots)</label>
                  <input
                    type="number"
                    min="1"
                    value={volunteersRequired}
                    onChange={(e) => setVolunteersRequired(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                    required
                  />
                </div>

                {/* Application Deadline */}
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">Application Deadline</label>
                  <input
                    type="date"
                    value={applicationDeadline}
                    onChange={(e) => setApplicationDeadline(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  />
                </div>

                {/* Location */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="block font-bold text-slate-700">Location / Venue</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Brgy. San Jose Covered Court, City of San Fernando"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                    required
                  />
                </div>

                {/* Description */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="block font-bold text-slate-700">Description & Community Impact</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide overview of the activity goals and beneficiary community..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                    required
                  />
                </div>

                {/* Tasks */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="block font-bold text-slate-700">Required Volunteer Tasks (One per line)</label>
                  <textarea
                    rows={3}
                    value={tasksInput}
                    onChange={(e) => setTasksInput(e.target.value)}
                    placeholder="Triage Desk Assistance&#10;Patient Queue Flow&#10;Medicine Pack Dispensing"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  />
                </div>

                {/* Parent Consent PDF */}
                <div className="sm:col-span-2 p-4 bg-blue-50/60 border border-blue-200/80 rounded-2xl space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-ua-blue shrink-0" />
                      <div>
                        <div className="font-bold text-slate-900">Parent Consent Slip (PDF)</div>
                        <div className="text-[11px] text-slate-500">
                          Students download this PDF, get it signed, and upload it before joining.
                        </div>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={parentConsentRequired}
                        onChange={(e) => setParentConsentRequired(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-ua-blue focus:ring-ua-navy"
                      />
                      <span className="font-bold text-slate-700">Required</span>
                    </label>
                  </div>

                  {parentConsentRequired && (
                    <div className="bg-white rounded-xl p-3 border border-blue-100 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-semibold text-slate-700 truncate">
                            {consentPdfData
                              ? `Custom PDF selected: ${consentFileName}`
                              : editingActivity?.has_custom_consent_pdf && !resetToDefaultConsent
                              ? `Custom PDF attached: ${consentFileName}`
                              : 'Official UA Parent Consent Slip PDF (Default Attached)'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownloadConsentPreview(editingActivity?.id, consentFileName)}
                          className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-ua-blue font-bold rounded-lg text-[11px] inline-flex items-center gap-1.5 transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                        <label className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Different PDF (Optional)</span>
                          <input
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={handleConsentFileChange}
                            className="hidden"
                          />
                        </label>

                        {(consentPdfData || (editingActivity?.has_custom_consent_pdf && !resetToDefaultConsent)) && (
                          <button
                            type="button"
                            onClick={() => {
                              setConsentPdfData('');
                              setConsentFileName('UA-Parent-Consent-Slip.pdf');
                              setResetToDefaultConsent(true);
                            }}
                            className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold rounded-lg text-[11px] inline-flex items-center gap-1 transition"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Use Default UA Slip</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-ua-blue hover:bg-blue-900 text-white font-bold rounded-xl shadow transition disabled:opacity-50 flex items-center gap-2"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Saving...' : editingActivity ? 'Save Changes' : 'Publish Activity'}</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {certTargetActivity && (
        <CertificateTemplateModal
          activityId={certTargetActivity.id}
          activityName={certTargetActivity.name}
          onClose={() => setCertTargetActivity(null)}
          onSaved={loadActivities}
        />
      )}

    </div>
  );
}
