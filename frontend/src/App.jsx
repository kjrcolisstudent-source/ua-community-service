import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { AttendanceQRModal } from './components/AttendanceQRModal';
import { CertificateModal } from './components/CertificateModal';
import { PublicVerifyModal } from './components/PublicVerifyModal';
import { AuthModal } from './components/AuthModal';
import { api } from './api/client';

// Student Pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { ActivityExplorer } from './pages/student/ActivityExplorer';
import { MyApplications } from './pages/student/MyApplications';
import { MyAttendance } from './pages/student/MyAttendance';
import { MyPerformance } from './pages/student/MyPerformance';
import { MyCertificates } from './pages/student/MyCertificates';
import { ProfilePage } from './pages/student/ProfilePage';

// Coordinator Pages
import { CoordinatorDashboard } from './pages/coordinator/CoordinatorDashboard';
import { QRScannerPage } from './pages/coordinator/QRScannerPage';
import { ApplicationReviewPage } from './pages/coordinator/ApplicationReviewPage';
import { AttendanceRosterPage } from './pages/coordinator/AttendanceRosterPage';
import { EvaluationPage } from './pages/coordinator/EvaluationPage';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ActivityManagement } from './pages/admin/ActivityManagement';
import { UserManagement } from './pages/admin/UserManagement';
import { SecurityCenter } from './pages/admin/SecurityCenter';
import { ReportsExportPage } from './pages/admin/ReportsExportPage';

import { 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Award, 
  Mail, 
  Lock, 
  CheckCircle2, 
  Compass, 
  Users, 
  QrCode, 
  GraduationCap,
  CalendarDays
} from 'lucide-react';

function LandingPortal({ onOpenVerifyModal }) {
  const { login, register } = useAuth();
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'

  // Login form
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register form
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
    async function fetchMaster() {
      try {
        const res = await api.getMasterData();
        setMasterSkills(res.skills?.map(s => s.name) || []);
        setMasterCategories(res.categories?.map(c => c.name) || []);
      } catch (e) {
        console.error('Failed to load master metadata:', e);
      }
    }
    fetchMaster();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Please provide your email or student ID, and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await login(identifier.trim(), password);
    } catch (err) {
      setError(err.message || 'Login failed. Please verify your credentials.');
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
    <div className="py-6 sm:py-10 max-w-5xl mx-auto space-y-12">
      
      {/* University Hero Header */}
      <div className="text-center space-y-4">
        <div className="inline-block relative">
          <img 
            src="/ua-logo.png" 
            alt="University of the Assumption" 
            className="w-24 h-24 sm:w-28 sm:h-28 mx-auto object-contain drop-shadow-xl p-1 bg-white rounded-full border-4 border-amber-400"
          />
        </div>

        <div className="space-y-1.5 max-w-2xl mx-auto">
          <div className="text-xs sm:text-sm font-extrabold text-amber-600 uppercase tracking-widest">
            University of the Assumption
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            UA Volunteer System
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-ua-blue uppercase tracking-wider">
            Community Extension & Volunteer Services Office (CEVSO)
          </p>
          <p className="text-xs italic text-slate-500 font-serif">
            "Virtus, Scientia, Comitas" • City of San Fernando, Pampanga
          </p>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto pt-1 leading-relaxed">
          The centralized academic management system for skills-based volunteer matching, cryptographic AES-256-GCM QR attendance passes, and verifiable digital certificates.
        </p>
      </div>

      {/* Main Authentication Card */}
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden">
        
        {/* Card Header & Tab Switcher */}
        <div className="bg-ua-blue text-white p-6 pb-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2.5">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <span className="font-bold text-sm tracking-wide">University Authentication Portal</span>
            </div>
            <span className="text-[10px] text-blue-200 bg-blue-950/80 px-2 py-0.5 rounded-full border border-blue-800">
              AES-256-GCM Secured
            </span>
          </div>

          <div className="flex bg-blue-950/90 p-1 rounded-2xl border border-blue-800/80">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                authMode === 'login'
                  ? 'bg-ua-gold text-ua-blue shadow-sm'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              Sign In to Account
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('register'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                authMode === 'register'
                  ? 'bg-ua-gold text-ua-blue shadow-sm'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              Register Volunteer
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center gap-2">
              <span className="font-semibold">{error}</span>
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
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

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your account password"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 mt-5"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In to Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-3 border-t border-slate-100 text-center">
                <p className="text-[11px] text-slate-500">
                  New volunteer?{' '}
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setError(''); }}
                    className="text-blue-700 font-bold hover:underline"
                  >
                    Register as a student volunteer here
                  </button>
                </p>
                <p className="text-[10px] text-slate-400 mt-2">
                  CEVSO Staff (Coordinators & Administrators) sign in using institutional credentials.
                </p>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Student ID</label>
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. 2024-10555"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-ua-navy focus:bg-white"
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
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white"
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
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white"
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
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white"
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
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white"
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
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white"
                />
              </div>

              {/* Skills Picker */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-bold text-slate-700">Your Volunteer Skills</label>
                <div className="flex flex-wrap gap-1.5">
                  {masterSkills.map((sk) => {
                    const isSel = selectedSkills.includes(sk);
                    return (
                      <button
                        type="button"
                        key={sk}
                        onClick={() => toggleSkill(sk)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-medium transition ${
                          isSel ? 'bg-ua-blue text-white font-semibold shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {sk}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interests Picker */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-bold text-slate-700">Outreach Interests</label>
                <div className="flex flex-wrap gap-1.5">
                  {masterCategories.map((cat) => {
                    const isSel = selectedInterests.includes(cat);
                    return (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => toggleInterest(cat)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-medium transition ${
                          isSel ? 'bg-amber-500 text-white font-semibold shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
                {loading ? 'Creating Account...' : 'Complete Volunteer Registration'}
              </button>

              <div className="pt-2 text-center">
                <p className="text-[11px] text-slate-500">
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setError(''); }}
                    className="text-blue-700 font-bold hover:underline"
                  >
                    Sign in here
                  </button>
                </p>
              </div>
            </form>
          )}

        </div>
      </div>

      {/* Feature Highlights Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6">
        
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm text-center space-y-3">
          <div className="w-12 h-12 bg-blue-50 text-ua-blue rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <Compass className="w-6 h-6 text-ua-blue" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">Skills-Based Matching</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Algorithmic recommendation dynamically matches student competencies with community outreach needs across Pampanga.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm text-center space-y-3">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <QrCode className="w-6 h-6 text-amber-600" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">AES-256-GCM QR Passes</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Cryptographically encrypted dynamic attendance check-in passes with replay protection and instant verification.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm text-center space-y-3">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <Award className="w-6 h-6 text-emerald-600" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">Verifiable Credentials</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Official commendation certificates generated with digital hash verification for student academic credit.
          </p>
        </div>

      </div>

      {/* Public Verification Callout */}
      <div className="bg-slate-100/80 rounded-2xl p-5 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-center sm:text-left">
        <div>
          <div className="text-xs font-bold text-slate-800 flex items-center justify-center sm:justify-start gap-1.5">
            <Award className="w-4 h-4 text-amber-600" />
            <span>Public Certificate Verification</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Have a certificate serial ID from a University of the Assumption outreach activity? Verify its authenticity anytime.
          </p>
        </div>
        <button
          onClick={onOpenVerifyModal}
          className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs rounded-xl border border-slate-300 shadow-sm transition whitespace-nowrap"
        >
          Verify Certificate Authenticity
        </button>
      </div>

    </div>
  );
}

function AppContent() {
  const { user, isAuthenticated, isStudent, isCoordinator, isAdmin } = useAuth();
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Modal States
  const [activeQRActivity, setActiveQRActivity] = useState(null);
  const [activeCertificate, setActiveCertificate] = useState(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyCertId, setVerifyCertId] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Evaluation Navigation State (from roster to evaluation)
  const [evalTarget, setEvalTarget] = useState({ studentId: null, activityId: null });

  const handleOpenCertificate = (cert) => {
    setActiveCertificate(cert);
  };

  const handleOpenVerifyWithId = (certId) => {
    setVerifyCertId(certId);
    setVerifyModalOpen(true);
  };

  const handleNavigateToEvaluation = (studentId, activityId) => {
    setEvalTarget({ studentId, activityId });
    setActiveTab('evaluations');
  };

  // Render view depending on role and active tab
  const renderCurrentView = () => {
    if (!isAuthenticated) {
      return (
        <LandingPortal 
          onOpenVerifyModal={() => { setVerifyCertId(''); setVerifyModalOpen(true); }}
        />
      );
    }

    // Role-specific screens
    if (isStudent) {
      switch (activeTab) {
        case 'dashboard':
          return (
            <StudentDashboard
              setActiveTab={setActiveTab}
              onOpenQR={setActiveQRActivity}
              onApplyActivity={(act) => setActiveTab('activities')}
            />
          );
        case 'activities':
          return <ActivityExplorer onOpenQR={setActiveQRActivity} />;
        case 'applications':
          return <MyApplications onOpenQR={setActiveQRActivity} />;
        case 'qr-pass':
          return (
            <div className="space-y-6 max-w-lg mx-auto text-center py-6">
              <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-md space-y-4">
                <div className="w-14 h-14 bg-blue-50 text-ua-blue rounded-2xl flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">Attendance QR Pass Generator</h2>
                <p className="text-xs text-slate-500">
                  Select an approved activity from your applications to display your AES-256-GCM encrypted attendance pass.
                </p>
                <button
                  onClick={() => setActiveTab('applications')}
                  className="px-5 py-2.5 bg-ua-blue text-white font-bold text-xs rounded-xl hover:bg-blue-900 transition"
                >
                  View My Approved Applications
                </button>
              </div>
            </div>
          );
        case 'attendance':
          return <MyAttendance onOpenCertificate={handleOpenCertificate} />;
        case 'performance':
          return <MyPerformance />;
        case 'certificates':
          return (
            <MyCertificates
              onOpenCertificate={handleOpenCertificate}
              onOpenVerify={handleOpenVerifyWithId}
            />
          );
        case 'profile':
          return <ProfilePage />;
        default:
          return (
            <StudentDashboard
              setActiveTab={setActiveTab}
              onOpenQR={setActiveQRActivity}
              onApplyActivity={() => setActiveTab('activities')}
            />
          );
      }
    }

    if (isCoordinator) {
      switch (activeTab) {
        case 'dashboard':
          return <CoordinatorDashboard setActiveTab={setActiveTab} />;
        case 'qr-scanner':
          return <QRScannerPage />;
        case 'applications-review':
          return <ApplicationReviewPage />;
        case 'attendance-roster':
          return (
            <AttendanceRosterPage
              onOpenCertificate={handleOpenCertificate}
              onNavigateToEvaluation={handleNavigateToEvaluation}
            />
          );
        case 'evaluations':
          return (
            <EvaluationPage
              defaultStudentId={evalTarget.studentId}
              defaultActivityId={evalTarget.activityId}
              onOpenCertificate={handleOpenCertificate}
            />
          );
        case 'activities':
          return <ActivityManagement />;
        default:
          return <CoordinatorDashboard setActiveTab={setActiveTab} />;
      }
    }

    if (isAdmin) {
      switch (activeTab) {
        case 'dashboard':
          return <AdminDashboard setActiveTab={setActiveTab} />;
        case 'activity-management':
          return <ActivityManagement />;
        case 'user-management':
          return <UserManagement />;
        case 'qr-scanner':
          return <QRScannerPage />;
        case 'security-center':
          return <SecurityCenter />;
        case 'reports-export':
          return <ReportsExportPage />;
        default:
          return <AdminDashboard setActiveTab={setActiveTab} />;
      }
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation */}
      <Navbar
        onOpenVerifyModal={() => { setVerifyCertId(''); setVerifyModalOpen(true); }}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuthModal={() => setAuthModalOpen(true)}
      />

      {/* Main Layout Container */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Sidebar (if authenticated) */}
        {isAuthenticated && (
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />
        )}

        {/* Dynamic Content Pane */}
        <main className={`flex-1 p-4 sm:p-6 lg:p-8 transition-all ${isAuthenticated ? 'lg:ml-64' : ''}`}>
          {renderCurrentView()}
        </main>
      </div>

      {/* Global Modals */}
      {activeQRActivity && (
        <AttendanceQRModal
          activity={activeQRActivity}
          onClose={() => setActiveQRActivity(null)}
        />
      )}

      {activeCertificate && (
        <CertificateModal
          certificate={activeCertificate}
          onClose={() => setActiveCertificate(null)}
        />
      )}

      {verifyModalOpen && (
        <PublicVerifyModal
          initialCertId={verifyCertId}
          onClose={() => setVerifyModalOpen(false)}
        />
      )}

      {authModalOpen && (
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
