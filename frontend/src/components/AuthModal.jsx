import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  Lock,
  Mail,
  X,
  ArrowRight
} from 'lucide-react';

export function AuthModal({ isOpen, onClose, initialMode = 'student' }) {
  const { login } = useAuth();
  const [mode, setMode] = useState(initialMode === 'staff' ? 'staff' : 'student');

  // Staff login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode === 'staff' ? 'staff' : 'student');
    setError('');
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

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
      onClose();
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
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
              type="button"
              onClick={() => { setMode('student'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                mode === 'student' ? 'bg-ua-gold text-ua-blue shadow-sm' : 'text-blue-200 hover:text-white'
              }`}
            >
              Student Google Sign-In
            </button>
            <button
              type="button"
              onClick={() => { setMode('staff'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                mode === 'staff' ? 'bg-ua-gold text-ua-blue shadow-sm' : 'text-blue-200 hover:text-white'
              }`}
            >
              Staff / Coordinator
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

          {mode === 'student' ? (
            <div className="space-y-4 text-center py-2">
              <p className="text-xs text-slate-600 leading-relaxed">
                Sign in with your official <span className="font-bold text-ua-blue">@ua.edu.ph</span> Google Workspace account.
              </p>
              <GoogleSignInButton onSuccess={onClose} onError={setError} />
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
                <span>{loading ? 'Authenticating...' : 'Sign In as Staff'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
}
