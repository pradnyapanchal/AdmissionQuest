'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setAuthSession } from '@/lib/api';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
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
    <div className="min-h-screen bg-gradient-to-br from-[#031233] via-[#07286b] to-[#0b3e9e] text-slate-100 flex flex-col justify-center px-4 py-8">
      <div className="max-w-md w-full mx-auto bg-[#071633]/95 border border-blue-400/25 rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <Link href="/" className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
            <img src="/logo.png" alt="AdmissionQuest" className="h-7 w-auto" />
            <span>Admission<b className="text-[#f4c95d]">Quest</b></span>
          </Link>
          <Link href="/owner/login" className="text-[11px] font-medium text-cyan-300 hover:underline">
            Partner Login &rarr;
          </Link>
        </div>

        <h1 className="text-base font-bold text-white mb-1">Welcome back</h1>
        <p className="text-[11px] text-slate-400 mb-5">
          Sign in to manage saved colleges, boarding schools, applications &amp; counselling.
        </p>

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
      </div>
    </div>
  );
}
