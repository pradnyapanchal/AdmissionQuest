'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, setAuthSession } from '@/lib/api';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';
import { AuthShell } from '@/components/AuthShell';

interface InstSuggestion {
  id: number;
  name: string;
  slug: string;
  city: string;
  state: string;
  category: 'engineering' | 'management' | 'boarding_school';
  label: string;
}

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
  const [claimedSlug, setClaimedSlug] = useState(preSlug);
  const [targetCategory, setTargetCategory] = useState<'engineering' | 'management' | 'boarding_school'>(
    preKind === 'boarding_school' ? 'boarding_school' : preKind === 'management' ? 'management' : 'engineering'
  );
  const [city, setCity] = useState(preCity);
  const [state, setState] = useState(preState);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [otpCode, setOtpCode] = useState('');
  const [otpInfo, setOtpInfo] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingApprovalMessage, setPendingApprovalMessage] = useState('');

  // Live Institution Autocomplete
  const [suggestions, setSuggestions] = useState<InstSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingInst, setSearchingInst] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (preInstitution) setInstitutionName(preInstitution);
    if (preSlug) setClaimedSlug(preSlug);
    if (preCity) setCity(preCity);
    if (preState) setState(preState);
    if (preKind === 'boarding_school' || preKind === 'management' || preKind === 'engineering') {
      setTargetCategory(preKind);
    }
  }, [preInstitution, preSlug, preCity, preState, preKind]);

  useEffect(() => {
    const q = institutionName.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingInst(true);
      try {
        const [cRes, sRes] = await Promise.all([
          api.get(`/colleges/?search=${encodeURIComponent(q)}&page_size=8`).catch(() => ({ data: { results: [] } })),
          api.get(`/boarding-schools/?search=${encodeURIComponent(q)}&page_size=8`).catch(() => ({ data: { results: [] } })),
        ]);
        const cRows = (cRes.data?.results || cRes.data || []).map((c: any) => {
          const secs: string[] = Array.isArray(c.sections) ? c.sections : [];
          const cat: 'engineering' | 'management' = secs.includes('management') && !secs.includes('engineering') ? 'management' : 'engineering';
          return {
            id: c.id,
            name: c.name,
            slug: c.slug,
            city: c.city || '',
            state: c.state || '',
            category: cat,
            label: cat === 'management' ? 'Management College' : 'Engineering College',
          } as InstSuggestion;
        });
        const sRows = (sRes.data?.results || sRes.data || []).map((s: any) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          city: s.city || '',
          state: s.state || '',
          category: 'boarding_school' as const,
          label: 'Boarding School',
        }));
        setSuggestions([...cRows, ...sRows].slice(0, 12));
      } finally {
        setSearchingInst(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [institutionName]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function selectSuggestion(item: InstSuggestion) {
    setInstitutionName(item.name);
    setClaimedSlug(item.slug);
    setTargetCategory(item.category);
    if (item.city) setCity(item.city);
    if (item.state) setState(item.state);
    setShowSuggestions(false);
  }

  async function handleSendOtp() {
    setError('');
    setOtpInfo('');
    if (!email.trim()) {
      setError('Enter official email first.');
      return;
    }
    if (!captchaCode.trim()) {
      setError('Enter the Security Image Code first.');
      return;
    }
    try {
      const res = await api.post('/auth/send-otp/', {
        email: email.trim(),
        purpose: 'register',
        captcha_token: captchaToken,
        captcha_code: captchaCode.trim(),
      });
      setOtpSent(true);
      setOtpInfo(
        res.data?.dev_otp
          ? `OTP sent (Dev Preview: ${res.data.dev_otp})`
          : '6-digit verification OTP sent to your official email via Brevo.'
      );
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not send OTP. Check email & image code.');
      setCaptchaCode('');
      setCaptchaKey((k) => k + 1);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('New Password and Confirm Password do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/register/', {
        role: 'owner',
        name,
        designation,
        organization_name: organizationName || institutionName,
        institution_name: institutionName,
        claimed_slug: claimedSlug || undefined,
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
      if (res.data?.pending_approval || !res.data?.access) {
        setPendingApprovalMessage(
          res.data?.message ||
            'Your institution registration has been submitted for Super Admin review. You will receive a confirmation email once approved and can then log in to your Owner Panel.'
        );
        return;
      }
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
      badge={isClaim || claimedSlug ? 'Claim Institution Profile' : 'Partner Onboarding'}
      title={isClaim || claimedSlug ? 'Claim Your Institution' : 'Register Your Institution'}
      subtitle="Search & select your Engineering College, Management College, or Boarding School (auto-fills City & State), or enter a new campus with Brevo Email OTP verification."
      maxWidthClass="max-w-lg"
    >
      <div className="flex justify-end mb-4">
        <Link href="/owner/login" className="text-[11px] font-semibold text-cyan-300 hover:underline">
          Already registered? Login &rarr;
        </Link>
      </div>

      {pendingApprovalMessage ? (
        <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto text-xl font-bold">
            &#10003;
          </div>
          <h3 className="text-lg font-bold text-white">Registration Submitted — Pending Super Admin Approval</h3>
          <p className="text-sm text-slate-200 leading-relaxed">{pendingApprovalMessage}</p>
          <p className="text-xs text-slate-400">
            Owner Panel access is locked until Super Admin verifies and approves your institution. Once approved, you will receive a confirmation email and can sign in at <span className="text-cyan-300">/owner/login</span>.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/owner/login"
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition"
            >
              Go to Owner Login
            </Link>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl border border-white/20 text-slate-200 hover:bg-white/10 text-xs font-medium transition"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      ) : (
        <>

      {(isClaim || claimedSlug) && institutionName && (
        <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-200 text-xs">
          <strong>Selected Institution:</strong> {institutionName}
          {claimedSlug ? <span className="text-cyan-300/80"> ({claimedSlug})</span> : null}
          <p className="text-[11px] text-slate-300 mt-1">
            Verify your official email below. Once approved by Super Admin, you can manage this institution&apos;s profile, photos, and leads.
          </p>
        </div>
      )}

      <h1 className="text-base font-bold text-white mb-1">
        {isClaim || claimedSlug ? 'Claim & Verify Ownership' : 'Register Your Institution'}
      </h1>
      <p className="text-[11px] text-slate-400 mb-4">
        Start typing your school or college name to select from our directory (auto-fills City &amp; State). Submissions are reviewed by Super Admin.
      </p>

      {error && <div className="mb-3 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{error}</div>}
      {otpInfo && <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{otpInfo}</div>}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Your Full Name *</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Full Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Designation</label>
            <input type="text" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Designation" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Institution Type *</label>
            <select value={targetCategory} onChange={(e) => setTargetCategory(e.target.value as any)} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
              <option value="engineering">Engineering College</option>
              <option value="management">Management College</option>
              <option value="boarding_school">Boarding School</option>
            </select>
          </div>
          <div className="relative" ref={dropdownRef}>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Institution / School Name *
            </label>
            <input
              type="text"
              required
              value={institutionName}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setInstitutionName(e.target.value);
                setClaimedSlug('');
                setShowSuggestions(true);
              }}
              placeholder="Type to search all schools & colleges..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            {showSuggestions && institutionName.trim().length >= 2 && (
              <div className="absolute z-50 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl bg-[#07142e] border border-blue-400/35 shadow-2xl divide-y divide-blue-400/15">
                {searchingInst ? (
                  <div className="px-3 py-2.5 text-[11px] text-slate-400">Searching institutions...</div>
                ) : suggestions.length === 0 ? (
                  <div className="px-3 py-2.5 text-[11px] text-slate-400 flex items-center justify-between gap-2">
                    <span>No exact match — enter City &amp; State below.</span>
                    <button type="button" onMouseDown={() => setShowSuggestions(false)} className="text-cyan-300 font-semibold cursor-pointer">Close</button>
                  </div>
                ) : (
                  suggestions.map((item) => (
                    <button
                      key={`${item.category}-${item.id}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectSuggestion(item);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-blue-500/20 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white">{item.name}</div>
                      <div className="text-[10px] text-cyan-300">
                        {item.label} {item.city || item.state ? `· ${[item.city, item.state].filter(Boolean).join(', ')}` : ''}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Trust / Group Name (optional)</label>
          <input type="text" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} placeholder="Trust / Group Name (optional)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">City *</label>
            <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">State *</label>
            <input type="text" required value={state} onChange={(e) => setState(e.target.value)} placeholder="State" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="owner-reg-email" className="block text-[11px] font-semibold text-slate-300 mb-1">Official Email *</label>
            <input id="owner-reg-email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Official Email" className="relative z-10 w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Contact Phone *</label>
            <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Contact Phone" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
        </div>

        {!otpSent && (
          <ImageCaptchaField
            key={captchaKey}
            token={captchaToken}
            code={captchaCode}
            onTokenChange={setCaptchaToken}
            onCodeChange={setCaptchaCode}
          />
        )}

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Email Verification OTP *</label>
          <div className="flex items-end gap-2">
            <input type="text" required maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="6-digit Email OTP" className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white tracking-widest" />
            <button
              type="button"
              onClick={() => {
                if (otpSent) {
                  setOtpSent(false);
                  setCaptchaCode('');
                  setCaptchaKey((k) => k + 1);
                  setOtpInfo('');
                } else {
                  handleSendOtp();
                }
              }}
              className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold cursor-pointer"
            >
              {otpSent ? 'Resend OTP' : 'Send Email OTP'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">New Password (min 6 chars) *</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New Password"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Confirm Password *</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm Password"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>
        </div>

        <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-semibold cursor-pointer">
          {loading ? 'Submitting...' : isClaim || claimedSlug ? 'Verify OTP & Submit Claim' : 'Verify OTP & Register Institution'}
        </button>
      </form>
        </>
      )}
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
