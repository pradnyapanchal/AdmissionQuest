'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setAuthSession } from '@/lib/api';

export default function OwnerLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/portal-login/', {
        email: identifier.trim(),
        username: identifier.trim(),
        password,
      });
      setAuthSession(res.data);
      const role = res.data?.user?.role;
      if (role === 'admin') router.push('/super-admin');
      else if (role === 'owner') router.push('/owner/dashboard');
      else router.push('/account');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Invalid partner credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center px-4 py-8">
      <div className="max-w-md w-full mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <Link href="/" className="text-sm font-bold text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-xs font-extrabold">AQ</span>
            <span>Partner Portal</span>
          </Link>
          <Link href="/login" className="text-[11px] text-slate-400 hover:text-white">
            Student Login
          </Link>
        </div>

        <h1 className="text-lg font-bold text-white mb-1">Institution Owner Login</h1>
        <p className="text-xs text-slate-400 mb-5">
          Manage your Engineering College, Management College, or Boarding School leads, admissions &amp; plans.
        </p>

        {error && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Official Email or Username</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admissions@college.edu.in"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            {loading ? 'Signing in...' : 'Open Partner Dashboard'}
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-slate-800 text-center text-[11px] text-slate-400">
          Don&apos;t have a partner account?{' '}
          <Link href="/institution/register" className="text-emerald-400 font-semibold hover:underline">
            Register your Institution
          </Link>
        </div>
      </div>
    </div>
  );
}
