'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setAuthSession } from '@/lib/api';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [targetCategory, setTargetCategory] = useState<'engineering' | 'management' | 'boarding_school'>('engineering');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInfo, setOtpInfo] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSendOtp() {
    setError('');
    setOtpInfo('');
    if (!email.trim()) {
      setError('Enter your email first to receive the verification OTP.');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await api.post('/auth/send-otp/', {
        email: email.trim(),
        purpose: 'register',
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      setOtpSent(true);
      setOtpInfo(
        res.data?.dev_otp
          ? `OTP sent (Dev Preview: ${res.data.dev_otp})`
          : '6-digit verification OTP sent to your email via Brevo.'
      );
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not send OTP. Check email & image code.');
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register/', {
        name,
        email,
        phone,
        city,
        target_category: targetCategory,
        role: 'student',
        password,
        otp_code: otpCode,
        captcha_token: otpSent ? '' : captchaToken,
        captcha_code: otpSent ? '' : captchaCode,
      });
      setAuthSession(res.data);
      router.push('/account');
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.response?.data?.detail || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#031233] via-[#07286b] to-[#0b3e9e] text-slate-100 flex flex-col justify-center px-4 py-8">
      <div className="max-w-md w-full mx-auto bg-[#071633]/95 border border-blue-400/25 rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <Link href="/" className="text-sm font-bold text-white flex items-center gap-2">
            <img src="/logo.png" alt="AdmissionQuest" className="h-7 w-auto" />
            <span>Admission<b className="text-[#f4c95d]">Quest</b></span>
          </Link>
          <Link href="/institution/register" className="text-[11px] text-cyan-300 hover:underline">
            Register Institution &rarr;
          </Link>
        </div>

        <h1 className="text-base font-bold text-white mb-1">Create Student / Parent Account</h1>
        <p className="text-[11px] text-slate-400 mb-4">
          Verified admission tracking for Engineering, Management &amp; Boarding Schools.
        </p>

        {error && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}
        {otpInfo && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
            {otpInfo}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@example.com"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Pune / Delhi"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Interested In</label>
              <select
                value={targetCategory}
                onChange={(e) => setTargetCategory(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              >
                <option value="engineering">Engineering Colleges</option>
                <option value="management">Management Colleges</option>
                <option value="boarding_school">Boarding Schools</option>
              </select>
            </div>
          </div>

          <ImageCaptchaField
            token={captchaToken}
            code={captchaCode}
            onTokenChange={setCaptchaToken}
            onCodeChange={setCaptchaCode}
          />

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">Email OTP Code</label>
              <input
                type="text"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="6-digit OTP"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white tracking-widest"
              />
            </div>
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={sendingOtp}
              className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold shrink-0"
            >
              {sendingOtp ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send Email OTP'}
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] hover:brightness-110 disabled:opacity-60 text-white text-xs font-semibold transition"
          >
            {loading ? 'Creating account...' : 'Verify OTP & Create Account'}
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-slate-800 text-center text-[11px] text-slate-400">
          Already have an account?{' '}
          <Link href="/login" className="text-cyan-300 font-semibold hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
