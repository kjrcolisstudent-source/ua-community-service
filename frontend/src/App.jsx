import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { AttendanceQRModal } from './components/AttendanceQRModal';
import { CertificateModal } from './components/CertificateModal';
import { PublicVerifyModal } from './components/PublicVerifyModal';
import { AuthModal } from './components/AuthModal';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { api } from './api/client';
import { extractCertificateIdFromQR } from './utils/qrParsers';

// Student Pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { ActivityExplorer } from './pages/student/ActivityExplorer';
import { MyApplications } from './pages/student/MyApplications';
import { MyAttendance } from './pages/student/MyAttendance';
import { OutreachEvaluationPage } from './pages/shared/OutreachEvaluationPage';
import { MyCertificates } from './pages/student/MyCertificates';
import { ProfilePage } from './pages/student/ProfilePage';

// Coordinator Pages
import { CoordinatorDashboard } from './pages/coordinator/CoordinatorDashboard';
import { QRScannerPage } from './pages/coordinator/QRScannerPage';
import { ApplicationReviewPage } from './pages/coordinator/ApplicationReviewPage';
import { AttendanceRosterPage } from './pages/coordinator/AttendanceRosterPage';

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
  const { login } = useAuth();
  const [authMode, setAuthMode] = useState('student'); // 'student' (Google) or 'staff' (Email/Password)

  // Staff Login form
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStaffLogin = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Please provide your staff email and password.');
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
              onClick={() => { setAuthMode('student'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                authMode === 'student'
                  ? 'bg-ua-gold text-ua-blue shadow-sm'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              Student Google Sign-In
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('staff'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                authMode === 'staff'
                  ? 'bg-ua-gold text-ua-blue shadow-sm'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              Staff / Coordinator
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

          {authMode === 'student' ? (
            <div className="space-y-5 text-center py-2">
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">Sign in with your UA Google Account</h2>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Students must use their official <span className="font-semibold text-ua-blue">@ua.edu.ph</span> Google Workspace account. New volunteer accounts are created automatically on first sign-in.
                </p>
              </div>

              <GoogleSignInButton onError={setError} />

              <div className="pt-4 border-t border-slate-100 text-center space-y-1">
                <p className="text-[11px] text-slate-500">
                  Are you a Coordinator or Administrator?{' '}
                  <button
                    type="button"
                    onClick={() => { setAuthMode('staff'); setError(''); }}
                    className="text-blue-700 font-bold hover:underline"
                  >
                    Sign in with staff credentials
                  </button>
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleStaffLogin} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Staff Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. coordinator@ua.edu.ph"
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
                    placeholder="Enter your staff password"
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
                <span>{loading ? 'Authenticating...' : 'Sign In as Staff'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-3 border-t border-slate-100 text-center">
                <p className="text-[11px] text-slate-500">
                  Student volunteer?{' '}
                  <button
                    type="button"
                    onClick={() => { setAuthMode('student'); setError(''); }}
                    className="text-blue-700 font-bold hover:underline"
                  >
                    Use Student Google Sign-In (@ua.edu.ph)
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
          <h3 className="font-bold text-sm text-slate-900">Interest-Based Matching</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Algorithmic recommendation dynamically matches student outreach interests with community needs across Pampanga.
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

  // Auto-open Public Certificate Verification Portal when opened from a Certificate QR link
  useEffect(() => {
    const extracted = extractCertificateIdFromQR(window.location.href);
    if (extracted) {
      setVerifyCertId(extracted);
      setVerifyModalOpen(true);
    }
  }, []);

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
          return <OutreachEvaluationPage />;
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
            <OutreachEvaluationPage
              defaultActivityId={evalTarget.activityId}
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
        case 'applications-review':
          return <ApplicationReviewPage />;
        case 'evaluations':
          return (
            <OutreachEvaluationPage
              defaultActivityId={evalTarget.activityId}
              defaultView="summary"
            />
          );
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
