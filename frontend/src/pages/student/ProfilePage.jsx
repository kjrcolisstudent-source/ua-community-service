import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { 
  User, 
  Lock, 
  ShieldCheck, 
  Save, 
  Plus, 
  X, 
  Sparkles, 
  CheckCircle2, 
  KeyRound,
  AlertCircle
} from 'lucide-react';

export function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [courseSection, setCourseSection] = useState(user?.course_section || '');
  const [contactNumber, setContactNumber] = useState(user?.contact_number || '');
  const [skills, setSkills] = useState(user?.skills || []);
  const [interests, setInterests] = useState(user?.interests || []);

  const [masterSkills, setMasterSkills] = useState([]);
  const [masterCategories, setMasterCategories] = useState([]);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    async function loadMaster() {
      try {
        const res = await api.getMasterData();
        setMasterSkills(res.skills?.map(s => s.name) || []);
        setMasterCategories(res.categories?.map(c => c.name) || []);
      } catch (e) {
        console.error(e);
      }
    }
    loadMaster();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    try {
      await api.updateProfile({
        full_name: fullName,
        course_section: courseSection,
        contact_number: contactNumber,
        skills,
        interests
      });

      updateUser({
        full_name: fullName,
        course_section: courseSection,
        contact_number: contactNumber,
        skills,
        interests
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('Failed to update profile: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    try {
      await api.changePassword({ currentPassword, newPassword });
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err) {
      setPasswordError(err.message || 'Failed to change password');
    }
  };

  const toggleSkill = (skill) => {
    if (skills.includes(skill)) {
      setSkills(skills.filter(s => s !== skill));
    } else {
      setSkills([...skills, skill]);
    }
  };

  const toggleInterest = (interest) => {
    if (interests.includes(interest)) {
      setInterests(interests.filter(i => i !== interest));
    } else {
      setInterests([...interests, interest]);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Volunteer Profile & Competencies</h1>
        <p className="text-xs text-slate-500">
          Update your contact details, course information, and skill tags to fine-tune activity matching recommendations.
        </p>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
        
        {saveSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Profile and matching preferences updated successfully!</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Full Name */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              required
            />
          </div>

          {/* Student ID (Read Only) */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Student ID (Official)</label>
            <input
              type="text"
              value={user?.student_id || 'UA-STAFF'}
              disabled
              className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-500 font-mono cursor-not-allowed"
            />
          </div>

          {/* Email (Read Only) */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">University Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-500 cursor-not-allowed"
            />
          </div>

          {/* Course & Section */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Course & Section</label>
            <input
              type="text"
              value={courseSection}
              onChange={(e) => setCourseSection(e.target.value)}
              placeholder="e.g. BS Information Technology 3-A"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              required
            />
          </div>

          {/* Contact Number (Encrypted Field) */}
          <div className="space-y-1 sm:col-span-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700">Mobile Contact Number</label>
              <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>AES-256-GCM Encrypted at Rest</span>
              </span>
            </div>
            <input
              type="text"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="09XX-XXX-XXXX"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
            />
            <p className="text-[11px] text-slate-400">
              Your contact number is never exposed publicly. It is decrypted exclusively on-demand for event emergency coordinators.
            </p>
          </div>

        </div>

        {/* Skills Selector */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <label className="block text-xs font-bold text-slate-800">
              My Declared Skills (Used for Activity Recommendations)
            </label>
          </div>
          <p className="text-xs text-slate-500">
            Click to toggle skills you possess. The matching algorithm prioritizes activities requiring these competencies.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {masterSkills.map((skill) => {
              const isSelected = skills.includes(skill);
              return (
                <button
                  type="button"
                  key={skill}
                  onClick={() => toggleSkill(skill)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-ua-blue text-white shadow-sm font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />}
                  <span>{skill}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interests Selector */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-800">
            Community Service Interests
          </label>
          <p className="text-xs text-slate-500">
            Select the types of outreach programs you are most passionate about participating in.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {masterCategories.map((cat) => {
              const isSelected = interests.includes(cat);
              return (
                <button
                  type="button"
                  key={cat}
                  onClick={() => toggleInterest(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-amber-500 text-white shadow-sm font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit Profile */}
        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile & Preferences'}</span>
          </button>
        </div>

      </form>

      {/* Password Change Form */}
      <form onSubmit={handleChangePassword} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-ua-blue" />
          <span>Security & Password Update</span>
        </h3>

        {passwordSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Password updated successfully!</span>
          </div>
        )}

        {passwordError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500" />
            <span>{passwordError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
              required
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs rounded-xl shadow transition"
          >
            Update Password
          </button>
        </div>
      </form>

    </div>
  );
}
