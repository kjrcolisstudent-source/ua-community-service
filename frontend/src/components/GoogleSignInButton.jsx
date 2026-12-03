import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { RefreshCw, AlertCircle } from 'lucide-react';

export function GoogleSignInButton({ onSuccess, onError }) {
  const { loginWithGoogle } = useAuth();
  const btnRef = useRef(null);

  const [clientId, setClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
  const [allowedDomain, setAllowedDomain] = useState('ua.edu.ph');
  const [configLoading, setConfigLoading] = useState(!import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      if (import.meta.env.VITE_GOOGLE_CLIENT_ID) {
        setConfigLoading(false);
        return;
      }
      try {
        const cfg = await api.getGoogleConfig();
        if (!active) return;
        if (cfg?.clientId) setClientId(cfg.clientId);
        if (cfg?.allowedDomain) setAllowedDomain(cfg.allowedDomain);
      } catch (err) {
        console.error('Failed to load Google OAuth config:', err);
      } finally {
        if (active) setConfigLoading(false);
      }
    }
    loadConfig();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!clientId || !btnRef.current) return;

    let cancelled = false;
    let attempts = 0;

    const tryInit = () => {
      if (cancelled || !btnRef.current) return;
      const gsi = window.google?.accounts?.id;
      if (!gsi) {
        if (attempts < 40) {
          attempts += 1;
          setTimeout(tryInit, 150);
        }
        return;
      }

      btnRef.current.innerHTML = '';
      gsi.initialize({
        client_id: clientId,
        hd: allowedDomain,
        callback: async (response) => {
          if (!response?.credential) return;
          setSigningIn(true);
          if (onError) onError('');
          try {
            await loginWithGoogle(response.credential);
            if (onSuccess) onSuccess();
          } catch (err) {
            if (onError) onError(err.message || 'Google sign-in failed.');
          } finally {
            setSigningIn(false);
          }
        }
      });

      gsi.renderButton(btnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 320,
        text: 'signin_with',
        shape: 'pill',
        logo_alignment: 'left'
      });
    };

    tryInit();
    return () => { cancelled = true; };
  }, [clientId, allowedDomain, loginWithGoogle, onError, onSuccess]);

  if (configLoading) {
    return (
      <div className="py-4 flex items-center justify-center gap-2 text-xs text-slate-500">
        <RefreshCw className="w-4 h-4 animate-spin text-ua-blue" />
        <span>Loading Google Sign-In...</span>
      </div>
    );
  }

  if (!clientId) {
    return (
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-1.5 text-left">
        <div className="font-bold flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Google Client ID Not Configured Yet</span>
        </div>
        <p className="text-[11px] text-amber-800 leading-relaxed">
          Set <code className="font-mono bg-amber-100 px-1 rounded">GOOGLE_CLIENT_ID</code> on Render (and/or{' '}
          <code className="font-mono bg-amber-100 px-1 rounded">VITE_GOOGLE_CLIENT_ID</code> on Vercel) from your Google Cloud OAuth 2.0 Web Client.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-2">
      <div ref={btnRef} className={signingIn ? 'opacity-50 pointer-events-none' : ''} />
      {signingIn && (
        <div className="flex items-center gap-1.5 text-xs text-ua-blue font-semibold">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span>Verifying @ua.edu.ph Google account...</span>
        </div>
      )}
    </div>
  );
}
