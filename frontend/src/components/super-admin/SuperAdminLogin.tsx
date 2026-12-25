'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setAuthSession } from '@/lib/api';
import { AuthShell } from '@/components/AuthShell';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';

export const SuperAdminLogin: React.FC = () => {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [needs2fa, setNeeds2fa] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('expired') === '1') {
        setError('Your Super Admin session expired due to inactivity or timeout. Please sign in again.');
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/portal-login/', {
        username: username.trim(),
        email: username.trim(),
        password,
        portal: 'admin',
        captcha_token: captchaToken,
        captcha_code: captchaCode,
        otp_code: needs2fa ? otpCode.trim() : undefined,
      });
      if (res.data?.requires_2fa) {
        setNeeds2fa(true);
        setLoading(false);
        return;
      }
      setAuthSession(res.data);
      if (typeof window !== 'undefined') {
        localStorage.setItem('aq_admin_login_ts', String(Date.now()));
        localStorage.setItem('aq_admin_last_activity', String(Date.now()));
      }
      router.push('/super-admin');
    } catch (err: any) {
      if (!err?.response) {
        setError(`Cannot reach backend server (${api.defaults.baseURL}). Please wait a moment and try again.`);
      } else {
        setError(
          err.response?.data?.error ||
            err.response?.data?.detail ||
            `Sign in failed (${err.response.status}). Check your credentials.`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge="Super Admin"
      title="Super Admin Sign In"
      subtitle="Manage colleges, boarding schools, blogs, SEO, approvals, and platform settings."
      maxWidthClass="max-w-md"
      backHref="/"
    >
      {error && (
        <div className="mb-4 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Username or Email</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
            placeholder="superadmin"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
            placeholder="••••••••"
          />
        </div>

        <ImageCaptchaField
          token={captchaToken}
          code={captchaCode}
          onTokenChange={setCaptchaToken}
          onCodeChange={setCaptchaCode}
        />

        {needs2fa && (
          <div>
            <label className="block text-[11px] font-semibold text-cyan-300 mb-1">6-Digit Email 2FA Code</label>
            <input
              type="text"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-cyan-500 text-white focus:outline-none"
              placeholder="Enter 6-digit code from email"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] hover:brightness-110 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
        >
          {loading ? 'Signing in...' : 'Sign In to Super Admin'}
        </button>
      </form>

      <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
        <Link href="/forgot-password" className="text-cyan-300 hover:underline">
          Forgot password?
        </Link>
        <Link href="/" className="text-[#7db4ff] hover:underline">
          &larr; Return to public homepage
        </Link>
      </div>
    </AuthShell>
  );
};
