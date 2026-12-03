import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ua_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('ua_auth_token'));
  const [loading, setLoading] = useState(true);

  // Sync token and load fresh user profile
  useEffect(() => {
    async function loadUser() {
      if (token) {
        try {
          const freshUser = await api.getMe();
          setUser(freshUser);
          localStorage.setItem('ua_auth_user', JSON.stringify(freshUser));
        } catch (err) {
          console.error('Failed to sync user profile:', err);
          logout();
        }
      }
      setLoading(false);
    }

    loadUser();

    const handleExpired = () => logout();
    window.addEventListener('ua-auth-expired', handleExpired);
    return () => window.removeEventListener('ua-auth-expired', handleExpired);
  }, [token]);

  const login = async (identifier, password) => {
    const res = await api.login({ identifier, password });
    setToken(res.token);
    setUser(res.user);
    localStorage.setItem('ua_auth_token', res.token);
    localStorage.setItem('ua_auth_user', JSON.stringify(res.user));
    return res.user;
  };

  const loginWithGoogle = async (credential) => {
    const res = await api.loginWithGoogle(credential);
    setToken(res.token);
    setUser(res.user);
    localStorage.setItem('ua_auth_token', res.token);
    localStorage.setItem('ua_auth_user', JSON.stringify(res.user));
    return res.user;
  };

  const register = async (data) => {
    const res = await api.register(data);
    setToken(res.token);
    setUser(res.user);
    localStorage.setItem('ua_auth_token', res.token);
    localStorage.setItem('ua_auth_user', JSON.stringify(res.user));
    return res.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('ua_auth_token');
    localStorage.removeItem('ua_auth_user');
  };

  const updateUser = (newUserData) => {
    setUser(prev => {
      const updated = { ...prev, ...newUserData };
      localStorage.setItem('ua_auth_user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      loginWithGoogle,
      register,
      logout,
      updateUser,
      isAuthenticated: !!user,
      isStudent: user?.role === 'student',
      isCoordinator: user?.role === 'coordinator',
      isAdmin: user?.role === 'admin'
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
