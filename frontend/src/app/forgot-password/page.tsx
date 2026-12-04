'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSendOtp() {
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/auth/send-otp/', {
        email: email.trim(),
        purpose: 'reset',
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      setMsg(res.data?.dev_otp ? `OTP sent (Dev Preview: ${res.data.dev_otp})` : 'Reset OTP sent to your email via Brevo.');
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Could not send OTP.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password/', {
        email: email.trim(),
        otp_code: otpCode,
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
    <div className="min-h-screen bg-gradient-to-br from-[#031233] via-[#07286b] to-[#0b3e9e] text-slate-100 flex flex-col justify-center px-4 py-8">
      <div className="max-w-md w-full mx-auto bg-[#071633]/95 border border-blue-400/25 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <Link href="/" className="text-sm font-bold text-white flex items-center gap-2">
            <img src="/logo.png" alt="AdmissionQuest" className="h-7 w-auto" />
            <span>Admission<b className="text-[#f4c95d]">Quest</b></span>
          </Link>
          <Link href="/login" className="text-[11px] text-cyan-300 hover:underline">&larr; Back to Login</Link>
        </div>
        <h1 className="text-base font-bold text-white mb-1">Reset Password with Email OTP</h1>
        <p className="text-[11px] text-slate-400 mb-4">Verify your registered email using the security code &amp; Brevo OTP.</p>
        {msg && <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{msg}</div>}
        {err && <div className="mb-3 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{err}</div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Registered email" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <ImageCaptchaField token={captchaToken} code={captchaCode} onTokenChange={setCaptchaToken} onCodeChange={setCaptchaCode} />
          <div className="flex items-center gap-2">
            <input type="text" maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="6-digit OTP" className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white tracking-widest" />
            <button type="button" onClick={handleSendOtp} className="px-3 py-2 rounded-lg bg-cyan-600 text-white text-[11px] font-semibold">Send OTP</button>
          </div>
          <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 6 chars)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-semibold">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
