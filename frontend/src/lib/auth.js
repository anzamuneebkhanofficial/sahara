'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const AuthContext = createContext();

function checkIsTokenExpired(token) {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1]));
    if (!payload.exp) return false;
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const logout = useCallback((notify = false) => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('sahara_access_token');
    localStorage.removeItem('sahara_refresh_token');
    localStorage.removeItem('sahara_user');
    if (notify) {
      toast.error('Your session has expired. Please log in again.');
    }
    router.push('/auth/login');
  }, [router]);

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('sahara_access_token');
      const storedUser = localStorage.getItem('sahara_user');

      if (storedToken && storedUser) {
        if (checkIsTokenExpired(storedToken)) {
          // Token is expired on load - clear immediately
          localStorage.removeItem('sahara_access_token');
          localStorage.removeItem('sahara_refresh_token');
          localStorage.removeItem('sahara_user');
          setUser(null);
          setToken(null);
        } else {
          setUser(JSON.parse(storedUser));
          setToken(storedToken);
        }
      }
    } catch (err) {
      console.error('Failed to parse local auth data:', err);
      localStorage.removeItem('sahara_access_token');
      localStorage.removeItem('sahara_refresh_token');
      localStorage.removeItem('sahara_user');
    } finally {
      setLoading(false);
    }
  }, []);

  // Listen to global session-expired events triggered by 401s or API checks
  useEffect(() => {
    const onSessionExpired = () => {
      logout(true);
    };

    window.addEventListener('sahara:session-expired', onSessionExpired);
    return () => {
      window.removeEventListener('sahara:session-expired', onSessionExpired);
    };
  }, [logout]);

  const login = (userData, accessToken, refreshToken) => {
    setUser(userData);
    setToken(accessToken);
    localStorage.setItem('sahara_access_token', accessToken);
    if (refreshToken) localStorage.setItem('sahara_refresh_token', refreshToken);
    localStorage.setItem('sahara_user', JSON.stringify(userData));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user,
        login,
        logout: () => logout(false),
      }}
    >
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
