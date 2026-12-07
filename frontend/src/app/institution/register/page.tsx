'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, setAuthSession } from '@/lib/api';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';
import { AuthShell } from '@/components/AuthShell';

function InstitutionRegisterInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isClaim = searchParams.get('claim') === '1';
  const preInstitution = searchParams.get('institution') || '';
  const preSlug = searchParams.get('slug') || '';
  const preKind = searchParams.get('kind') || '';
  const preCity = searchParams.get('city') || '';
  const preState = searchParams.get('state') || '';

  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Admissions Director');
  const [organizationName, setOrganizationName] = useState('');
  const [institutionName, setInstitutionName] = useState(preInstitution);
  const [targetCategory, setTargetCategory] = useState<'engineering' | 'management' | 'boarding_school'>(
    preKind === 'boarding_school' ? 'boarding_school' : preKind === 'management' ? 'management' : 'engineering'
  );
  const [city, setCity] = useState(preCity);
  const [state, setState] = useState(preState);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpInfo, setOtpInfo] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preInstitution) setInstitutionName(preInstitution);
    if (preCity) setCity(preCity);
    if (preState) setState(preState);
    if (preKind === 'boarding_school' || preKind === 'management' || preKind === 'engineering') {
      setTargetCategory(preKind);
    }
  }, [preInstitution, preCity, preState, preKind]);

  async function handleSendOtp() {
    setError('');
    setOtpInfo('');
    if (!email.trim()) {
      setError('Enter official email first.');
      return;
    }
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
          : '6-digit verification OTP sent to your official email via Brevo.'
      );
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not send OTP. Check email & image code.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register/', {
        role: 'owner',
        name,
        designation,
        organization_name: organizationName || institutionName,
        institution_name: institutionName,
        claimed_slug: preSlug || undefined,
        target_category: targetCategory,
        city,
        state,
        email,
        phone,
        password,
        otp_code: otpCode,
        captcha_token: otpSent ? '' : captchaToken,
        captcha_code: otpSent ? '' : captchaCode,
      });
      setAuthSession(res.data);
      router.push('/owner/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not complete registration.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      badge={isClaim ? 'Claim Institution Profile' : 'Partner Onboarding'}
      title={isClaim ? 'Claim Your Institution' : 'Register Your Institution'}
      subtitle="Submit your Engineering College, Management College, or Boarding School with Brevo Email OTP verification."
      maxWidthClass="max-w-lg"
    >
      <div className="flex justify-end mb-4">
        <Link href="/owner/login" className="text-[11px] font-semibold text-cyan-300 hover:underline">
          Already registered? Login &rarr;
        </Link>
      </div>

      {isClaim && preInstitution && (
        <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-200 text-xs">
          <strong>Claiming Profile:</strong> {preInstitution}
          {preSlug ? <span className="text-cyan-300/80"> ({preSlug})</span> : null}
          <p className="text-[11px] text-slate-300 mt-1">
            Verify your official email below. Once approved by Super Admin, you can manage this institution&apos;s profile, photos, and leads.
          </p>
        </div>
      )}

      <h1 className="text-base font-bold text-white mb-1">
        {isClaim ? 'Claim & Verify Ownership' : 'Register Your Institution'}
      </h1>
      <p className="text-[11px] text-slate-400 mb-4">
        Onboard an Engineering College, Management College, or Boarding School. Submissions are reviewed by Super Admin.
      </p>

      {error && <div className="mb-3 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{error}</div>}
      {otpInfo && <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{otpInfo}</div>}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Full Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <input type="text" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Designation" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select value={targetCategory} onChange={(e) => setTargetCategory(e.target.value as any)} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
            <option value="engineering">Engineering College</option>
            <option value="management">Management College</option>
            <option value="boarding_school">Boarding School</option>
          </select>
          <input type="text" required value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} placeholder="Institution Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
        </div>

        <input type="text" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} placeholder="Trust / Group Name (optional)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <input type="text" required value={state} onChange={(e) => setState(e.target.value)} placeholder="State" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Official Email" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Contact Phone" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
        </div>

        <ImageCaptchaField token={captchaToken} code={captchaCode} onTokenChange={setCaptchaToken} onCodeChange={setCaptchaCode} />

        <div className="flex items-end gap-2">
          <input type="text" required maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="6-digit Email OTP" className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white tracking-widest" />
          <button type="button" onClick={handleSendOtp} className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold">
            {otpSent ? 'Resend OTP' : 'Send Email OTP'}
          </button>
        </div>

        <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 chars)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />

        <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-semibold">
          {loading ? 'Submitting...' : isClaim ? 'Verify OTP & Submit Claim' : 'Verify OTP & Register Institution'}
        </button>
      </form>
    </AuthShell>
  );
}

export default function InstitutionRegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#040d1f]" />}>
      <InstitutionRegisterInner />
    </Suspense>
  );
}
