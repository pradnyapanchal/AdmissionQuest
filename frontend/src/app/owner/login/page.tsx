'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setAuthSession } from '@/lib/api';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';
import { AuthShell } from '@/components/AuthShell';

export default function OwnerLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('expired') === '1') {
      setError('Your session expired. Please sign in again.');
    }
  }, []);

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
      setError(err?.response?.data?.error || err?.response?.data?.detail || 'Invalid partner credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      badge="Institution Partner Portal"
      title="Institution Owner Login"
      subtitle="Manage your Engineering College, Management College, or Boarding School leads, admissions & team."
      maxWidthClass="max-w-md"
      backHref="/"
    >
      <div className="flex justify-end mb-4">
        <Link href="/login" className="text-[11px] font-semibold text-cyan-300 hover:underline">
          Student Login &rarr;
        </Link>
      </div>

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
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-semibold text-slate-300">Password</label>
              <Link href="/forgot-password" className="text-[11px] font-semibold text-cyan-300 hover:underline">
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
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-semibold"
          >
            {loading ? 'Signing in...' : 'Open Partner Dashboard'}
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-slate-800 text-center text-[11px] text-slate-400">
          Don&apos;t have a partner account?{' '}
          <Link href="/institution/register" className="text-cyan-300 font-semibold hover:underline">
            Register your Institution
          </Link>
        </div>
    </AuthShell>
  );
}
