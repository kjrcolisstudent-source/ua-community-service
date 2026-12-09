import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { SignaturePad } from './SignaturePad';
import {
  Award,
  X,
  Save,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const TITLE_PRESETS = [
  'CERTIFICATE OF COMMENDATION',
  'CERTIFICATE OF PARTICIPATION',
  'CERTIFICATE OF APPRECIATION',
  'CERTIFICATE OF COMPLETION'
];

export function CertificateTemplateModal({ activityId, activityName = '', onClose, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [meta, setMeta] = useState({ activity_name: activityName, coordinator_name: '' });

  const [officeName, setOfficeName] = useState('COMMUNITY EXTENSION AND VOLUNTEER SERVICES OFFICE (CEVSO)');
  const [title, setTitle] = useState('CERTIFICATE OF COMMENDATION');
  const [subtitle, setSubtitle] = useState('This is proudly awarded to');
  const [bodyText, setBodyText] = useState('');

  const [coordName, setCoordName] = useState('');
  const [coordTitle, setCoordTitle] = useState('Activity Coordinator');
  const [coordSignature, setCoordSignature] = useState('');

  const [directorName, setDirectorName] = useState('NORBERT JOSEPH S. GARCIA, RSW');
  const [directorTitle, setDirectorTitle] = useState('Head, Outreach / Charism (CEVSO)');
  const [directorSignature, setDirectorSignature] = useState('');

  const applyConfig = (cfg) => {
    setOfficeName(cfg.office_name || 'COMMUNITY EXTENSION AND VOLUNTEER SERVICES OFFICE (CEVSO)');
    setTitle(cfg.title || 'CERTIFICATE OF COMMENDATION');
    setSubtitle(cfg.subtitle || 'This is proudly awarded to');
    setBodyText(cfg.body_text || '');
    setCoordName(cfg.coordinator_name || '');
    setCoordTitle(cfg.coordinator_title || 'Activity Coordinator');
    setCoordSignature(cfg.coordinator_signature || '');
    setDirectorName(cfg.director_name || 'NORBERT JOSEPH S. GARCIA, RSW');
    setDirectorTitle(cfg.director_title || 'Head, Outreach / Charism (CEVSO)');
    setDirectorSignature(cfg.director_signature || '');
  };

  useEffect(() => {
    if (!activityId) return;
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await api.getCertificateTemplate(activityId);
        if (cancelled) return;
        setMeta({
          activity_name: res.activity_name || activityName,
          coordinator_name: res.coordinator_name || ''
        });
        applyConfig(res.config || {});
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [activityId, activityName]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setSuccessMsg('');
      const res = await api.updateCertificateTemplate(activityId, {
        office_name: officeName,
        title,
        subtitle,
        body_text: bodyText,
        coordinator_name: coordName,
        coordinator_title: coordTitle,
        coordinator_signature: coordSignature,
        director_name: directorName,
        director_title: directorTitle,
        director_signature: directorSignature
      });
      setSuccessMsg(res.message || 'Certificate updated!');
      if (onSaved) onSaved(res.config);
      setTimeout(() => onClose(), 800);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (!window.confirm('Restore this activity certificate to the default UA template?')) return;
    try {
      setSaving(true);
      setError('');
      const res = await api.updateCertificateTemplate(activityId, { resetToDefault: true });
      applyConfig(res.config || {});
      setSuccessMsg('Restored to default UA template.');
      if (onSaved) onSaved(res.config);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Header */}
        <div className="bg-ua-blue text-white p-5 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-amber-400/20 rounded-xl border border-amber-300/30 shrink-0">
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base truncate">Edit Activity Certificate</h3>
              <p className="text-[11px] text-blue-200 truncate">
                {meta.activity_name || 'Outreach Activity'} — Applies to certificate preview &amp; official PDF
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1.5 rounded-lg hover:bg-blue-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-7 h-7 text-ua-blue animate-spin" />
            <p className="text-xs text-slate-500">Loading certificate template...</p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto text-xs">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Quick Title Presets */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Certificate Title</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {TITLE_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => setTitle(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                      title.toUpperCase() === preset
                        ? 'bg-ua-blue text-white border-ua-blue'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CERTIFICATE OF COMMENDATION"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-ua-navy focus:bg-white"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Issuing Office / Subheader</label>
                <input
                  type="text"
                  value={officeName}
                  onChange={(e) => setOfficeName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Lead-in Subtitle</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="This is proudly awarded to"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Certificate Citation / Body Text</label>
              <textarea
                rows={3}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                required
              />
            </div>

            {/* Signatories */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="font-bold text-slate-800">Authorized Signatories &amp; Digital Signatures</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <SignaturePad
                    label="Signatory 1: Coordinator"
                    title="Activity Coordinator / Faculty In-Charge"
                    defaultName={meta.coordinator_name || 'CEVSO Coordinator'}
                    name={coordName}
                    onNameChange={setCoordName}
                    value={coordSignature}
                    onChange={setCoordSignature}
                  />
                  <input
                    type="text"
                    value={coordTitle}
                    onChange={(e) => setCoordTitle(e.target.value)}
                    placeholder="Title (e.g. Activity Coordinator)"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px]"
                  />
                </div>

                <div className="space-y-2">
                  <SignaturePad
                    label="Signatory 2: Head / Director"
                    title="CEVSO Head / Outreach Office Signatory"
                    defaultName="NORBERT JOSEPH S. GARCIA, RSW"
                    name={directorName}
                    onNameChange={setDirectorName}
                    value={directorSignature}
                    onChange={setDirectorSignature}
                  />
                  <input
                    type="text"
                    value={directorTitle}
                    onChange={(e) => setDirectorTitle(e.target.value)}
                    placeholder="Title (e.g. Head, Outreach / Charism)"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px]"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleResetDefault}
                disabled={saving}
                className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-semibold rounded-xl inline-flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 font-semibold rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-ua-blue hover:bg-blue-900 text-white font-bold rounded-xl shadow transition disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Certificate'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
