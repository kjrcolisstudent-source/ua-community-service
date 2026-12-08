import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Compass, 
  ClipboardCheck, 
  QrCode, 
  Clock, 
  Star, 
  Award, 
  User, 
  ScanLine, 
  Users, 
  CalendarDays, 
  ShieldCheck, 
  FileSpreadsheet, 
  FileText,
  Lock,
  Layers
} from 'lucide-react';

export function Sidebar({ activeTab, setActiveTab, isOpen, onClose }) {
  const { user } = useAuth();
  if (!user) return null;

  const role = user.role;

  let navItems = [];

  if (role === 'student') {
    navItems = [
      { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
      { id: 'activities', label: 'Explore Activities', icon: Compass, badge: 'Smart Match' },
      { id: 'applications', label: 'My Applications', icon: ClipboardCheck },
      { id: 'qr-pass', label: 'Attendance QR Pass', icon: QrCode, highlight: true },
      { id: 'attendance', label: 'Service Record & Hours', icon: Clock },
      { id: 'performance', label: 'Outreach Evaluation', icon: Star },
      { id: 'certificates', label: 'Earned Certificates', icon: Award },
      { id: 'profile', label: 'My Profile', icon: User },
    ];
  } else if (role === 'coordinator') {
    navItems = [
      { id: 'dashboard', label: 'Coordinator Hub', icon: LayoutDashboard },
      { id: 'qr-scanner', label: 'QR Attendance Scanner', icon: ScanLine, highlight: true },
      { id: 'applications-review', label: 'Review Applicants & Tasks', icon: ClipboardCheck },
      { id: 'attendance-roster', label: 'Activity Attendance Roster', icon: Users },
      { id: 'evaluations', label: 'Outreach Evaluation', icon: Star },
      { id: 'activities', label: 'Manage Activities', icon: CalendarDays },
    ];
  } else if (role === 'admin') {
    navItems = [
      { id: 'dashboard', label: 'Executive Analytics', icon: LayoutDashboard },
      { id: 'activity-management', label: 'Activity Management', icon: CalendarDays },
      { id: 'applications-review', label: 'Review Applicants & Consent', icon: ClipboardCheck },
      { id: 'evaluations', label: 'Outreach Evaluation & Results', icon: Star },
      { id: 'user-management', label: 'Student & Staff Accounts', icon: Users },
      { id: 'qr-scanner', label: 'QR Attendance Scanner', icon: ScanLine },
      { id: 'security-center', label: 'Security & Cryptography', icon: Lock, badge: 'AES-256' },
      { id: 'reports-export', label: 'Reports & CSV Export', icon: FileSpreadsheet },
    ];
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside 
        className={`fixed top-16 bottom-0 left-0 w-64 bg-white border-r border-slate-200 z-30 transition-transform duration-200 ease-in-out lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col justify-between`}
      >
        <div className="p-4 overflow-y-auto">
          {/* User mini banner */}
          <div className="mb-5 p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-ua-blue text-ua-gold flex items-center justify-center font-bold text-sm shadow-sm">
              {user.full_name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-slate-800 truncate">{user.full_name}</div>
              <div className="text-[11px] text-slate-500 capitalize">{user.role} Account</div>
              {user.course_section && (
                <div className="text-[10px] text-blue-600 truncate mt-0.5">{user.course_section}</div>
              )}
            </div>
          </div>

          {/* Navigation links */}
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Navigation Menu
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-ua-blue text-white shadow-sm font-semibold'
                      : item.highlight
                      ? 'bg-amber-50 text-amber-900 border border-amber-200/80 hover:bg-amber-100/70'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : item.highlight ? 'text-amber-600' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                      isActive ? 'bg-amber-400 text-ua-blue' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer info banner */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5 text-ua-navy font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>AES-256-GCM Secured</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            University of the Assumption CEVSO © 2026
          </div>
        </div>
      </aside>
    </>
  );
}
