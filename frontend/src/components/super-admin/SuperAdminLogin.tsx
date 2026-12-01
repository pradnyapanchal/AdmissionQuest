'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export const SuperAdminLogin: React.FC = () => {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login/', { username, password });
      localStorage.setItem('aq_access_token', res.data.access);
      localStorage.setItem('aq_refresh_token', res.data.refresh);
      router.push('/super-admin');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid super-admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 text-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-blue-200 rounded-2xl p-8 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <Link href="/" className="flex items-center gap-2 text-slate-900 font-semibold">
            <span className="inline-flex items-center justify-center rounded-xl bg-[#1e3a8a] px-2.5 py-1.5">
              <img className="h-7 w-auto" src="/logo.png" alt="AdmissionQuest" width={72} height={36} />
            </span>
            <span>
              Admission<b className="text-blue-600">Quest</b>
            </span>
          </Link>
          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-semibold">
            Super Admin
          </span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 mb-1">Super Admin Sign In</h1>
        <p className="text-sm text-slate-500 mb-6">
          Manage colleges, boarding schools, featured sections, and homepage content.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-600 font-semibold mb-1.5">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              placeholder="superadmin"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-600 font-semibold mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              placeholder="••••••••"
            />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <button type="submit" disabled={loading} className="btn w-full justify-center py-3">
            {loading ? 'Signing in...' : 'Sign In to Super Admin'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-slate-500 hover:text-blue-600">
            ← Return to public homepage
          </Link>
        </div>
      </div>
    </div>
  );
};
