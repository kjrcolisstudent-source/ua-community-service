import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { 
  User, 
  Lock, 
  Mail, 
  Phone, 
  BookOpen, 
  ShieldCheck, 
  X, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight,
  UserCheck
} from 'lucide-react';

export function AuthModal({ isOpen, onClose, initialMode = 'login' }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState(initialMode); // 'login' or 'register'

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [studentId, setStudentId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [courseSection, setCourseSection] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [selectedInterests, setSelectedInterests] = useState([]);

  const [masterSkills, setMasterSkills] = useState([]);
  const [masterCategories, setMasterCategories] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode, isOpen]);

  useEffect(() => {
    async function fetchMaster() {
      try {
        const res = await api.getMasterData();
        setMasterSkills(res.skills?.map(s => s.name) || []);
        setMasterCategories(res.categories?.map(c => c.name) || []);
      } catch (e) {
        console.error('Failed to load master data:', e);
      }
    }
    fetchMaster();
  }, []);

  if (!isOpen) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Please provide your email/student ID and password.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      await login(identifier.trim(), password);
      onClose();
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!studentId.trim() || !fullName.trim() || !email.trim() || !regPassword || !courseSection.trim()) {
      setError('Please fill in all required registration fields.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      await register({
        student_id: studentId.trim(),
        full_name: fullName.trim(),
        email: email.trim(),
        password: regPassword,
        course_section: courseSection.trim(),
        contact_number: contactNumber.trim(),
        skills: selectedSkills,
        interests: selectedInterests
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSkill = (skill) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter(s => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const toggleInterest = (interest) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter(i => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-6">
        
        {/* Top Header */}
        <div className="bg-ua-blue text-white p-6 relative">
          <button 
            onClick={onClose}
            className="absolute right-4 top-4 text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-3.5">
            <img 
              src="/ua-logo.png" 
              alt="University of the Assumption Logo" 
              className="w-12 h-12 object-contain bg-white rounded-full p-1 border-2 border-amber-300 shadow-md"
            />
            <div>
              <h2 className="font-extrabold text-base sm:text-lg">UA Volunteer System</h2>
              <p className="text-xs text-blue-200">University of the Assumption • CEVSO</p>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="flex bg-blue-950/80 p-1 rounded-xl mt-5 border border-blue-800/60">
            <button
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                mode === 'login' ? 'bg-ua-gold text-ua-blue shadow-sm' : 'text-blue-200 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setMode('register'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                mode === 'register' ? 'bg-ua-gold text-ua-blue shadow-sm' : 'text-blue-200 hover:text-white'
              }`}
            >
              Register Volunteer
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <span className="font-semibold">{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              
              {/* Identifier */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Email Address or Student ID</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. 2024-10555 or user@ua.edu.ph"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 mt-4"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In to Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Student ID</label>
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. 2024-10555"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Course & Section</label>
                  <input
                    type="text"
                    value={courseSection}
                    onChange={(e) => setCourseSection(e.target.value)}
                    placeholder="e.g. BSIT 2-A"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Juan P. Dela Cruz"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. juan.delacruz@ua.edu.ph"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Password</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">Contact Number</label>
                  <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>AES-256-GCM Encrypted</span>
                  </span>
                </div>
                <input
                  type="text"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="09XX-XXX-XXXX"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              {/* Skills picker */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-bold text-slate-700">Select Your Skills</label>
                <div className="flex flex-wrap gap-1.5">
                  {masterSkills.slice(0, 10).map((sk) => {
                    const isSel = selectedSkills.includes(sk);
                    return (
                      <button
                        type="button"
                        key={sk}
                        onClick={() => toggleSkill(sk)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-medium transition ${
                          isSel ? 'bg-ua-blue text-white font-semibold' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {sk}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interests picker */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-bold text-slate-700">Select Outreach Interests</label>
                <div className="flex flex-wrap gap-1.5">
                  {masterCategories.map((cat) => {
                    const isSel = selectedInterests.includes(cat);
                    return (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => toggleInterest(cat)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-medium transition ${
                          isSel ? 'bg-amber-500 text-white font-semibold' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50 mt-4"
              >
                {loading ? 'Creating Volunteer Account...' : 'Complete Volunteer Registration'}
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
}
