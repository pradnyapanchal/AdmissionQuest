'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginSuperAdmin, fetchCurrentUser } from '../api/client';

interface User {
  id: number;
  username: string;
  email: string;
  is_superuser: boolean;
  is_staff: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkAuth = async () => {
      if (typeof window === 'undefined') return;
      const saved = localStorage.getItem('aq_user');
      if (saved) {
        try {
          setUser(JSON.parse(saved));
        } catch (e) {}
      }

      const token = localStorage.getItem('aq_access_token');
      if (token) {
        try {
          const userData = await fetchCurrentUser();
          setUser(userData);
          localStorage.setItem('aq_user', JSON.stringify(userData));
        } catch (e) {
          localStorage.removeItem('aq_access_token');
          localStorage.removeItem('aq_refresh_token');
          localStorage.removeItem('aq_user');
          setUser(null);
        }
      }
      setIsLoading(false);
    };
    checkAuth();
  }, []);

  const login = async (credentials: { username: string; password: string }) => {
    setIsLoading(true);
    try {
      const data = await loginSuperAdmin(credentials);
      if (typeof window !== 'undefined') {
        localStorage.setItem('aq_access_token', data.access);
        localStorage.setItem('aq_refresh_token', data.refresh);
        localStorage.setItem('aq_user', JSON.stringify(data.user));
      }
      setUser(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('aq_access_token');
      localStorage.removeItem('aq_refresh_token');
      localStorage.removeItem('aq_user');
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
