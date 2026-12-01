import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  LogOut, 
  Award, 
  ChevronDown, 
  Menu, 
  LogIn,
  ShieldCheck
} from 'lucide-react';

export function Navbar({ onOpenVerifyModal, onToggleSidebar, activeTab, setActiveTab, onOpenAuthModal }) {
  const { user, logout, isAuthenticated } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin':
        return 'CEVSO Administrator';
      case 'coordinator':
        return 'Outreach Coordinator';
      case 'student':
        return 'Student Volunteer';
      default:
        return 'Volunteer';
    }
  };

  return (
    <header className="bg-ua-blue text-white shadow-lg sticky top-0 z-40 border-b border-blue-900/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Left Brand and University Emblem */}
          <div className="flex items-center space-x-3">
            {isAuthenticated && (
              <button 
                onClick={onToggleSidebar}
                className="lg:hidden p-2 rounded-lg text-blue-200 hover:text-white hover:bg-blue-950 focus:outline-none"
                title="Toggle Navigation"
              >
                <Menu className="w-6 h-6" />
              </button>
            )}

            <div 
              className="flex items-center space-x-3 cursor-pointer select-none" 
              onClick={() => setActiveTab('dashboard')}
            >
              <img 
                src="/ua-logo.png" 
                alt="University of the Assumption" 
                className="w-11 h-11 object-contain drop-shadow-md rounded-full bg-white/10 p-0.5 border border-white/20"
              />
              <div>
                <div className="font-extrabold tracking-tight text-base sm:text-lg flex items-center gap-2">
                  <span>UA Volunteer System</span>
                  <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-400 text-ua-blue">
                    CEVSO
                  </span>
                </div>
                <div className="text-xs text-blue-200 hidden sm:block font-medium">
                  University of the Assumption • Pampanga
                </div>
              </div>
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            
            {/* Public Certificate Verification Link */}
            <button
              onClick={onOpenVerifyModal}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-900/80 hover:bg-blue-800 text-amber-300 border border-amber-500/40 transition shadow-sm"
              title="Verify Official Certificate Authenticity"
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Verify Certificate</span>
              <span className="sm:hidden">Verify</span>
            </button>

            {isAuthenticated ? (
              <>
                {/* Active Role Badge */}
                <div className="hidden md:flex items-center gap-1.5 bg-blue-950/80 text-blue-100 px-3 py-1.5 rounded-xl border border-blue-700/50 text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-bold text-amber-300 text-[11px]">
                    {getRoleLabel(user.role)}
                  </span>
                </div>

                {/* User Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center space-x-2 p-1.5 rounded-xl hover:bg-blue-900/60 transition border border-transparent hover:border-blue-700/50"
                  >
                    <div className="w-8 h-8 rounded-full bg-ua-gold text-ua-blue flex items-center justify-center font-black text-xs shadow-sm">
                      {user.full_name?.charAt(0) || 'U'}
                    </div>
                    <div className="hidden lg:block text-left text-xs">
                      <div className="font-bold text-white leading-tight truncate max-w-[140px]">{user.full_name}</div>
                      <div className="text-[10px] text-blue-300 truncate max-w-[140px]">{user.email}</div>
                    </div>
                    <ChevronDown className="w-3 h-3 text-blue-300" />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 rounded-2xl shadow-2xl bg-white text-slate-800 border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 rounded-t-2xl">
                        <div className="text-sm font-bold text-slate-900">{user.full_name}</div>
                        <div className="text-xs text-slate-500 truncate">{user.email}</div>
                        <div className="text-[10px] font-semibold text-ua-navy mt-1 bg-blue-100/70 px-2 py-0.5 rounded-md inline-block">
                          {getRoleLabel(user.role)}
                        </div>
                        {user.student_id && (
                          <div className="text-[10px] font-mono text-slate-600 mt-1 block">
                            Student ID: {user.student_id}
                          </div>
                        )}
                      </div>

                      {user.role === 'student' && (
                        <button
                          onClick={() => { setUserMenuOpen(false); setActiveTab('profile'); }}
                          className="w-full text-left px-4 py-2.5 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition"
                        >
                          <User className="w-4 h-4 text-slate-400" />
                          <span>Manage Profile & Skills</span>
                        </button>
                      )}

                      <div className="border-t border-slate-100 my-1"></div>

                      <button
                        onClick={() => { setUserMenuOpen(false); logout(); }}
                        className="w-full text-left px-4 py-2.5 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2 font-medium transition"
                      >
                        <LogOut className="w-4 h-4 text-red-500" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <button
                onClick={onOpenAuthModal}
                className="px-4 py-2 text-xs font-bold bg-gradient-to-r from-ua-gold to-amber-400 hover:from-amber-400 hover:to-amber-500 text-ua-blue rounded-xl shadow-md transition flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}

          </div>

        </div>
      </div>
    </header>
  );
}
