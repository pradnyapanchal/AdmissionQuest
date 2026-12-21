'use client';

import React, { useEffect, useState } from 'react';
import { X, Sparkles, CheckCircle2, PhoneCall, UserPlus, Send } from 'lucide-react';
import { api, setAuthSession } from '@/lib/api';
import { ImageCaptchaField } from './ImageCaptchaField';

export function EntryPromoModal({
  floatingCtaLabel = 'Free Counselling & Register',
  floatingCtaShortLabel = 'Free Counselling',
}: {
  floatingCtaLabel?: string;
  floatingCtaShortLabel?: string;
} = {}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'counselling' | 'register'>('counselling');

  // Counselling form
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cStream, setCStream] = useState('Engineering');
  const [cMsg, setCMsg] = useState('');

  // Quick register form
  const [rName, setRName] = useState('');
  const [rEmail, setREmail] = useState('');
  const [rPassword, setRPassword] = useState('');
  const [rOtp, setROtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    try {
      const dismissed = sessionStorage.getItem('aq_promo_dismissed');
      if (!dismissed) {
        const t = setTimeout(() => setOpen(true), 1200);
        return () => clearTimeout(t);
      }
    } catch {}
  }, []);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem('aq_promo_dismissed', '1');
    } catch {}
  };

  const submitCounselling = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await api.post('/leads/', {
        name: cName,
        email: cEmail,
        phone: cPhone,
        stream_interest: cStream,
        notes: cMsg || 'Website entry popup counselling request',
        source: 'entry_popup',
      });
      setSuccess('Counselling request submitted! Our academic advisor will reach out shortly.');
      setCName('');
      setCEmail('');
      setCPhone('');
      setCMsg('');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Please check all fields and try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendOtp = async () => {
    setError('');
    if (!rEmail || !captchaCode) {
      setError('Enter your email and image security code first.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.post('/auth/send-otp/', {
        email: rEmail,
        purpose: 'register',
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      setOtpSent(true);
      setDevOtpHint(res.data?.dev_otp ? `Dev OTP: ${res.data.dev_otp}` : 'OTP sent to your email via Brevo.');
      setCaptchaRefresh((n) => n + 1);
      setCaptchaCode('');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not send OTP.');
      setCaptchaRefresh((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const res = await api.post('/auth/register/', {
        name: rName,
        email: rEmail,
        password: rPassword,
        role: 'student',
        otp_code: rOtp,
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      if (res.data?.access) {
        setAuthSession({ access: res.data.access, refresh: res.data.refresh, user: res.data.user });
      }
      setSuccess('Account created & verified! Welcome to AdmissionQuest.');
      setTimeout(() => close(), 1200);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Registration failed. Verify OTP & Captcha.');
      setCaptchaRefresh((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="aq-floating-cta fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-full bg-gradient-to-r from-[#0B1C3D] to-[#2563EB] text-white text-[11px] sm:text-xs font-bold shadow-xl transform-gpu will-change-transform transition-transform duration-150 ease-out hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 shrink-0" />
          <span className="sm:hidden">{floatingCtaShortLabel || 'Free Counselling'}</span>
          <span className="hidden sm:inline">{floatingCtaLabel || 'Free Counselling & Register'}</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg rounded-3xl bg-white text-slate-900 shadow-2xl overflow-hidden border border-slate-200">
            <button
              type="button"
              onClick={close}
              aria-label="Close popup"
              className="absolute top-4 right-4 z-10 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="bg-gradient-to-br from-[#071530] via-[#0E2960] to-[#1D4ED8] text-white px-6 py-5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-200 text-[11px] font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3 h-3" /> Admissions 2026–27 Open
              </div>
              <h2 className="text-xl font-extrabold">Get Free Expert Counselling or Register Now</h2>
              <p className="text-xs text-slate-200 mt-1">
                Shortlist top Engineering, Management &amp; Boarding Schools with verified fees &amp; scholarships.
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => { setTab('counselling'); setError(''); setSuccess(''); }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    tab === 'counselling' ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Free Counselling
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('register'); setError(''); setSuccess(''); }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    tab === 'register' ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" /> Quick Student Register
                </button>
              </div>
            </div>

            <div className="p-6">
              {error && <div className="mb-3 p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium border border-rose-200">{error}</div>}
              {success && (
                <div className="mb-3 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
                </div>
              )}

              {tab === 'counselling' ? (
                <form onSubmit={submitCounselling} className="space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Full Name *"
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      type="email"
                      placeholder="Email Address *"
                      value={cEmail}
                      onChange={(e) => setCEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      required
                      type="tel"
                      placeholder="Phone Number *"
                      value={cPhone}
                      onChange={(e) => setCPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <select
                    value={cStream}
                    onChange={(e) => setCStream(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Engineering">Engineering Colleges (B.Tech / M.Tech)</option>
                    <option value="Management">Management Colleges (MBA / PGDM)</option>
                    <option value="Boarding School">Residential Boarding Schools</option>
                  </select>
                  <textarea
                    rows={2}
                    placeholder="Preferred city, budget, or exam score (optional)"
                    value={cMsg}
                    onChange={(e) => setCMsg(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors disabled:opacity-60"
                  >
                    {busy ? 'Submitting...' : 'Request Free Counselling Callback'}
                  </button>
                </form>
              ) : (
                <form onSubmit={submitRegister} className="space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Student / Parent Name *"
                    value={rName}
                    onChange={(e) => setRName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      type="email"
                      placeholder="Email Address *"
                      value={rEmail}
                      onChange={(e) => setREmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      required
                      type="password"
                      placeholder="Create Password *"
                      value={rPassword}
                      onChange={(e) => setRPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <ImageCaptchaField
                    token={captchaToken}
                    code={captchaCode}
                    onCodeChange={setCaptchaCode}
                    onTokenChange={setCaptchaToken}
                  />
                  <div className="flex gap-2">
                    <input
                      required
                      type="text"
                      placeholder="6-Digit Email OTP *"
                      value={rOtp}
                      onChange={(e) => setROtp(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={sendOtp}
                      disabled={busy}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" /> {otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  </div>
                  {devOtpHint && <p className="text-[11px] text-blue-700 font-semibold">{devOtpHint}</p>}
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors disabled:opacity-60"
                  >
                    {busy ? 'Creating Account...' : 'Verify Email & Register'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
