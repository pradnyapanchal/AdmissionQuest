'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setAuthSession } from '@/lib/api';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';
import { AuthShell } from '@/components/AuthShell';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSendOtp() {
    setError('');
    setInfoMsg('');
    if (!identifier.includes('@')) {
      setError('Enter your registered email address first.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/send-otp/', { email: identifier.trim(), purpose: 'login' });
      setOtpSent(true);
      setInfoMsg(res.data?.dev_otp ? `OTP sent! (Dev OTP: ${res.data.dev_otp})` : '6-digit OTP sent to your email.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'otp'
          ? await api.post('/auth/verify-otp/', { email: identifier.trim(), otp_code: otpCode.trim(), purpose: 'login' })
          : await api.post('/auth/portal-login/', {
              email: identifier.trim(),
              username: identifier.trim(),
              password,
              captcha_token: captchaToken,
              captcha_code: captchaCode,
            });
      setAuthSession(res.data);
      const role = res.data?.user?.role;
      if (role === 'admin') router.push('/super-admin');
      else if (role === 'owner') router.push('/owner/dashboard');
      else router.push('/account');
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.response?.data?.error || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      badge="Student & Parent Portal"
      title="Welcome back"
      subtitle="Sign in to manage saved colleges, boarding schools, applications & counselling."
      maxWidthClass="max-w-md"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-700">
          <button type="button" onClick={() => setMode('password')} className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${mode === 'password' ? 'bg-blue-600 text-white' : 'text-slate-300'}`}>
            Password
          </button>
          <button type="button" onClick={() => setMode('otp')} className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${mode === 'otp' ? 'bg-blue-600 text-white' : 'text-slate-300'}`}>
            Email OTP
          </button>
        </div>
        <Link href="/owner/login" className="text-[11px] font-semibold text-cyan-300 hover:underline">
          Partner Login &rarr;
        </Link>
      </div>

        {infoMsg && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
            {infoMsg}
          </div>
        )}

        {error && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Email or Username</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="student@example.com"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          {mode === 'password' ? (
            <>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-300">Password</label>
                  <Link href="/forgot-password" className="text-[11px] text-cyan-300 hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <ImageCaptchaField
                token={captchaToken}
                code={captchaCode}
                onTokenChange={setCaptchaToken}
                onCodeChange={setCaptchaCode}
              />
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-semibold text-slate-300">6-Digit Email OTP</label>
                <button type="button" onClick={handleSendOtp} disabled={loading} className="text-[11px] font-semibold text-cyan-300 hover:underline cursor-pointer">
                  {otpSent ? 'Resend OTP' : 'Send OTP to Email'}
                </button>
              </div>
              <input
                type="text"
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] hover:brightness-110 disabled:opacity-60 text-white text-xs font-semibold transition"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>New to AdmissionQuest?</span>
          <div className="flex items-center gap-3">
            <Link href="/register" className="text-cyan-300 font-semibold hover:underline">
              Create Student Account
            </Link>
            <Link href="/institution/register" className="text-emerald-400 font-semibold hover:underline">
              Register Institution
            </Link>
          </div>
        </div>
    </AuthShell>
  );
}
