import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import confetti from 'canvas-confetti';
import { SignaturePad } from '../../components/SignaturePad';
import { 
  Star, 
  Award, 
  CheckCircle2, 
  Send, 
  Sparkles, 
  User, 
  Calendar, 
  RefreshCw,
  AlertCircle,
  FileSignature
} from 'lucide-react';

export function EvaluationPage({ defaultStudentId = null, defaultActivityId = null, onOpenCertificate }) {
  const [activities, setActivities] = useState([]);
  const [selectedActivityId, setSelectedActivityId] = useState(defaultActivityId ? String(defaultActivityId) : '');
  const [attendees, setAttendees] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(defaultStudentId ? String(defaultStudentId) : '');

  // 5 Rubric Criteria Ratings (1.0 to 5.0)
  const [punctuality, setPunctuality] = useState(5.0);
  const [teamwork, setTeamwork] = useState(5.0);
  const [initiative, setInitiative] = useState(5.0);
  const [taskQuality, setTaskQuality] = useState(5.0);
  const [conduct, setConduct] = useState(5.0);

  const [commendations, setCommendations] = useState('');
  const [areasForImprovement, setAreasForImprovement] = useState('');

  // Digital Signatures & Signatory Names
  const [coordinatorSignature, setCoordinatorSignature] = useState('');
  const [directorSignature, setDirectorSignature] = useState('');
  const [coordinatorName, setCoordinatorName] = useState('Prof. Maria Teresa Guinto');
  const [directorName, setDirectorName] = useState('Dr. Carmen S. Mercado');

  const [submitting, setSubmitting] = useState(false);
  const [submittedRating, setSubmittedRating] = useState(null);
  const [issuedCert, setIssuedCert] = useState(null);
  const [issuingCert, setIssuingCert] = useState(false);

  // Load activities
  useEffect(() => {
    async function loadActs() {
      try {
        const acts = await api.getActivities();
        setActivities(acts);
        if (acts.length > 0 && !selectedActivityId) {
          setSelectedActivityId(String(acts[0].id));
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadActs();
  }, []);

  // Load attended volunteers for selected activity
  useEffect(() => {
    async function loadRoster() {
      if (!selectedActivityId) return;
      try {
        const roster = await api.getActivityAttendance(selectedActivityId);
        setAttendees(roster);
        if (roster.length > 0 && !selectedStudentId) {
          setSelectedStudentId(String(roster[0].student_id));
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadRoster();
  }, [selectedActivityId]);

  // Load existing evaluation data if available
  useEffect(() => {
    async function checkExistingEval() {
      if (!selectedStudentId || !selectedActivityId) return;
      try {
        const existing = await api.getEvaluationRecord(selectedStudentId, selectedActivityId);
        if (existing) {
          setPunctuality(existing.punctuality_rating || 5.0);
          setTeamwork(existing.teamwork_rating || 5.0);
          setInitiative(existing.initiative_rating || 5.0);
          setTaskQuality(existing.task_quality_rating || 5.0);
          setConduct(existing.conduct_rating || 5.0);
          setCommendations(existing.commendations || '');
          setAreasForImprovement(existing.areas_for_improvement || '');
          if (existing.coordinator_signature) setCoordinatorSignature(existing.coordinator_signature);
          if (existing.director_signature) setDirectorSignature(existing.director_signature);
          if (existing.coordinator_name_override) setCoordinatorName(existing.coordinator_name_override);
          if (existing.director_name_override) setDirectorName(existing.director_name_override);
          setSubmittedRating(existing.overall_rating);
        }
      } catch (e) {
        // No existing record
      }
    }
    checkExistingEval();
  }, [selectedStudentId, selectedActivityId]);

  const overallRating = Number(((punctuality + teamwork + initiative + taskQuality + conduct) / 5).toFixed(2));

  const handleSubmitEvaluation = async (e) => {
    e.preventDefault();
    if (!selectedStudentId || !selectedActivityId) return;

    try {
      setSubmitting(true);
      const res = await api.submitEvaluation({
        student_id: parseInt(selectedStudentId),
        activity_id: parseInt(selectedActivityId),
        punctuality_rating: punctuality,
        teamwork_rating: teamwork,
        initiative_rating: initiative,
        task_quality_rating: taskQuality,
        conduct_rating: conduct,
        commendations,
        areas_for_improvement: areasForImprovement,
        coordinator_signature: coordinatorSignature,
        director_signature: directorSignature,
        coordinator_name_override: coordinatorName,
        director_name_override: directorName
      });

      setSubmittedRating(res.overall_rating);
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    } catch (err) {
      alert('Evaluation failed: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleIssueCertificate = async () => {
    try {
      setIssuingCert(true);
      const res = await api.issueCertificate({
        student_id: parseInt(selectedStudentId),
        activity_id: parseInt(selectedActivityId)
      });
      setIssuedCert(res.certificate);
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } });
    } catch (err) {
      alert('Certificate issue error: ' + err.message);
    } finally {
      setIssuingCert(false);
    }
  };

  const selectedStudent = attendees.find(a => String(a.student_id) === String(selectedStudentId));
  const currentActivity = activities.find(a => String(a.id) === String(selectedActivityId));

  const criteriaConfig = [
    { label: 'Punctuality & Attendance', state: punctuality, setter: setPunctuality, desc: 'Punctuality at call-time, adherence to assigned shift.' },
    { label: 'Teamwork & Cooperation', state: teamwork, setter: setTeamwork, desc: 'Assisting fellow student volunteers, active collaboration.' },
    { label: 'Initiative & Problem Solving', state: initiative, setter: setInitiative, desc: 'Proactive engagement, identifying needs on-site.' },
    { label: 'Task Completion & Quality', state: taskQuality, setter: setTaskQuality, desc: 'Diligence and thoroughness in assigned activity tasks.' },
    { label: 'Conduct & Assumptionist Values', state: conduct, setter: setConduct, desc: 'Embodying "Virtus, Scientia, Comitas" and courtesy.' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Volunteer Performance Evaluation Suite</h1>
          <p className="text-xs text-slate-500">
            Standardized post-activity rubric. Evaluations with an overall score of 3.0+ qualify for Certificate issuance.
          </p>
        </div>

        {/* Activity & Volunteer Selectors */}
        <div className="flex flex-wrap gap-2">
          <select
            value={selectedActivityId}
            onChange={(e) => { setSelectedActivityId(e.target.value); setSubmittedRating(null); setIssuedCert(null); }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-ua-navy transition"
          >
            {activities.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>

          <select
            value={selectedStudentId}
            onChange={(e) => { setSelectedStudentId(e.target.value); setSubmittedRating(null); setIssuedCert(null); }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-ua-navy transition"
          >
            {attendees.length === 0 ? (
              <option value="">No checked-in attendees</option>
            ) : (
              attendees.map((at) => (
                <option key={at.student_id} value={at.student_id}>
                  {at.full_name} ({at.student_code})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {attendees.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-700 text-sm">No Checked-in Volunteers for this Activity</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Volunteers must first be verified as attended on-site via QR scan or manual check-in before they can be evaluated.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmitEvaluation} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          
          {/* Volunteer Summary Badge */}
          {selectedStudent && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Evaluating Volunteer</span>
                <h3 className="font-bold text-base text-slate-900">{selectedStudent.full_name}</h3>
                <div className="text-xs text-slate-500">{selectedStudent.course_section} • ID: {selectedStudent.student_code}</div>
              </div>

              <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Composite Score</span>
                <div className="text-2xl font-black text-ua-navy">{overallRating} <span className="text-xs font-normal text-slate-400">/ 5.0</span></div>
              </div>
            </div>
          )}

          {/* 5-Criteria Sliders / Selectors */}
          <div className="space-y-4">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Core Performance Rubric</h4>
            
            {criteriaConfig.map((crit, idx) => (
              <div key={idx} className="p-4 bg-slate-50/70 rounded-2xl border border-slate-100 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-xs text-slate-800">{crit.label}</span>
                    <p className="text-[11px] text-slate-500">{crit.desc}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        type="button"
                        key={starVal}
                        onClick={() => crit.setter(starVal)}
                        className={`p-1.5 rounded-lg transition ${
                          crit.state >= starVal 
                            ? 'text-amber-500 hover:text-amber-600' 
                            : 'text-slate-300 hover:text-slate-400'
                        }`}
                      >
                        <Star className={`w-5 h-5 ${crit.state >= starVal ? 'fill-amber-400' : ''}`} />
                      </button>
                    ))}
                    <span className="font-mono font-bold text-xs text-slate-700 min-w-[32px] text-right">
                      {crit.state.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Qualitative Commendations & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Commendations & Positive Recognition:
              </label>
              <textarea
                rows={3}
                value={commendations}
                onChange={(e) => setCommendations(e.target.value)}
                placeholder="Highlight specific contributions, leadership, or exemplary conduct during the outreach..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Constructive Growth Opportunities:
              </label>
              <textarea
                rows={3}
                value={areasForImprovement}
                onChange={(e) => setAreasForImprovement(e.target.value)}
                placeholder="Recommendations for future volunteering skills development..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              />
            </div>
          </div>

          {/* Digital Signatures Section */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-2">
              <FileSignature className="w-4 h-4 text-ua-blue" />
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                Official Digital Signatures for Certificate
              </h4>
            </div>
            <p className="text-[11px] text-slate-500">
              The Coordinator and Director can sign digitally below (or use Auto-Sign). Signatures will be directly embedded into the volunteer's issued PDF Certificate of Commendation.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              {/* Coordinator Signature */}
              <SignaturePad
                label="Volunteer Coordinator Signature"
                title="Activity Lead & Evaluator"
                defaultName="Prof. Maria Teresa Guinto"
                name={coordinatorName}
                onNameChange={setCoordinatorName}
                value={coordinatorSignature}
                onChange={setCoordinatorSignature}
              />

              {/* Director Signature */}
              <SignaturePad
                label="CEVSO Director Signature"
                title="Community Extension & Volunteer Services Office"
                defaultName="Dr. Carmen S. Mercado"
                name={directorName}
                onNameChange={setDirectorName}
                value={directorSignature}
                onChange={setDirectorSignature}
              />
            </div>
          </div>

          {/* Submit Action & Certificate Unlock */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              {submittedRating && (
                <div className="text-xs text-emerald-700 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Rating Saved ({submittedRating} / 5.0). Certificate unlocked!</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : 'Save Evaluation'}</span>
              </button>

              {submittedRating && !issuedCert && (
                <button
                  type="button"
                  onClick={handleIssueCertificate}
                  disabled={issuingCert}
                  className="px-5 py-2.5 bg-gradient-to-r from-ua-gold to-amber-500 hover:from-amber-500 hover:to-amber-600 text-ua-blue font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-2 disabled:opacity-50"
                >
                  <Award className="w-4 h-4 text-ua-blue" />
                  <span>{issuingCert ? 'Generating...' : 'Issue Certificate of Commendation'}</span>
                </button>
              )}

              {issuedCert && (
                <button
                  type="button"
                  onClick={() => onOpenCertificate({
                    ...issuedCert,
                    student_name: issuedCert.student_name || selectedStudent?.full_name,
                    course_section: issuedCert.course_section || selectedStudent?.course_section,
                    activity_name: issuedCert.activity_name || currentActivity?.name
                  })}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-1.5"
                >
                  <Award className="w-4 h-4" />
                  <span>View Issued Certificate ({issuedCert.certificate_id})</span>
                </button>
              )}
            </div>
          </div>

        </form>
      )}

    </div>
  );
}
