'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password/', {
        email: email.trim(),
        new_password: newPassword,
      });
      setMsg(res.data?.message || 'Password updated. You can sign in now.');
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center px-4 py-8">
      <div className="max-w-md w-full mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
        <Link href="/login" className="text-[11px] text-blue-400 hover:underline">&larr; Back to Login</Link>
        <h1 className="text-lg font-bold text-white mt-3 mb-1">Reset Password</h1>
        <p className="text-xs text-slate-400 mb-4">Enter your registered email and a new password.</p>
        {msg && <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{msg}</div>}
        {err && <div className="mb-3 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{err}</div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Registered email"
            className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
