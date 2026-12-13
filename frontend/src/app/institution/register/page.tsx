'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, ShieldAlert, Building2 } from 'lucide-react';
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

interface ClaimInfoData {
  id: number;
  kind: 'boarding_school' | 'college';
  slug: string;
  name: string;
  state: string;
  district: string;
  city: string;
  locality: string;
  address: string;
  pincode: string;
  already_claimed?: boolean;
  claimed_by_name?: string;
  pending_claim_exists?: boolean;
}

const CLAIM_LOCK_NOTICE =
  'You are submitting a claim request for this school. Existing school information is automatically populated and cannot be changed through the claim form.';

function InstitutionRegisterInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isClaimParam = searchParams.get('claim') === '1';
  const preId = searchParams.get('id') || '';
  const preInstitution = searchParams.get('institution') || '';
  const preSlug = searchParams.get('slug') || '';
  const preKind = searchParams.get('kind') || '';
  const preCity = searchParams.get('city') || '';
  const preState = searchParams.get('state') || '';

  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Admissions Director');
  const [organizationName, setOrganizationName] = useState('');
  const [institutionName, setInstitutionName] = useState(preInstitution);
  const [claimedId, setClaimedId] = useState<number | null>(preId ? Number(preId) || null : null);
  const [claimedSlug, setClaimedSlug] = useState(preSlug);
  const [targetCategory, setTargetCategory] = useState<'engineering' | 'management' | 'boarding_school'>(
    preKind === 'boarding_school' ? 'boarding_school' : preKind === 'management' ? 'management' : 'engineering'
  );
  const [state, setState] = useState(preState);
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState(preCity);
  const [locality, setLocality] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [proofDocUrl, setProofDocUrl] = useState('');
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

  // Authoritative Claim Info from DB
  const [claimInfo, setClaimInfo] = useState<ClaimInfoData | null>(null);
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimLoadError, setClaimLoadError] = useState('');

  // Live Institution Autocomplete (only active when not locked to a claim)
  const [suggestions, setSuggestions] = useState<InstSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingInst, setSearchingInst] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isClaimLocked = Boolean(claimInfo || (isClaimParam && (claimedId || claimedSlug)));

  async function fetchAuthoritativeClaimInfo(params: { id?: string | number | null; slug?: string; kind?: string }) {
    if (!params.id && !params.slug) return;
    setClaimLoading(true);
    setClaimLoadError('');
    try {
      const qs = new URLSearchParams();
      if (params.kind) qs.set('kind', params.kind === 'boarding_school' ? 'boarding_school' : 'college');
      if (params.id) qs.set('id', String(params.id));
      if (params.slug) qs.set('slug', params.slug);
      const res = await api.get(`/claim-info/?${qs.toString()}`);
      const d: ClaimInfoData = res.data;
      setClaimInfo(d);
      setClaimedId(d.id);
      setClaimedSlug(d.slug || '');
      setInstitutionName(d.name || '');
      setState(d.state || '');
      setDistrict(d.district || '');
      setCity(d.city || '');
      setLocality(d.locality || '');
      setAddress(d.address || '');
      setPincode(d.pincode || '');
      if (d.kind === 'boarding_school') {
        setTargetCategory('boarding_school');
      } else if (preKind === 'management') {
        setTargetCategory('management');
      } else {
        setTargetCategory('engineering');
      }
    } catch (err: any) {
      setClaimLoadError(err?.response?.data?.error || 'Could not load institution details from our records.');
    } finally {
      setClaimLoading(false);
    }
  }

  useEffect(() => {
    if (preId || preSlug) {
      void fetchAuthoritativeClaimInfo({
        id: preId || undefined,
        slug: preSlug || undefined,
        kind: preKind || undefined,
      });
    } else {
      if (preInstitution) setInstitutionName(preInstitution);
      if (preCity) setCity(preCity);
      if (preState) setState(preState);
      if (preKind === 'boarding_school' || preKind === 'management' || preKind === 'engineering') {
        setTargetCategory(preKind);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preId, preSlug, preKind]);

  useEffect(() => {
    if (isClaimLocked) {
      setSuggestions([]);
      return;
    }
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
  }, [institutionName, isClaimLocked]);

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
    setTargetCategory(item.category);
    setShowSuggestions(false);
    void fetchAuthoritativeClaimInfo({
      id: item.id,
      slug: item.slug,
      kind: item.category === 'boarding_school' ? 'boarding_school' : 'college',
    });
  }

  function clearSelectedClaim() {
    setClaimInfo(null);
    setClaimedId(null);
    setClaimedSlug('');
    setClaimLoadError('');
    setInstitutionName('');
    setState('');
    setDistrict('');
    setCity('');
    setLocality('');
    setAddress('');
    setPincode('');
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
    if (claimInfo?.already_claimed) {
      setError('This institution has already been claimed by an authorized representative.');
      return;
    }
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
      const resolvedKind = claimInfo?.kind || (targetCategory === 'boarding_school' ? 'boarding_school' : 'college');
      const res = await api.post('/auth/register/', {
        role: 'owner',
        name,
        designation,
        organization_name: organizationName || institutionName,
        institution_name: claimInfo?.name || institutionName,
        is_claim: isClaimLocked,
        claimed_id: claimInfo?.id || claimedId || undefined,
        claimed_slug: claimInfo?.slug || claimedSlug || undefined,
        kind: resolvedKind,
        target_category: targetCategory,
        state: claimInfo ? claimInfo.state : state,
        district: claimInfo ? claimInfo.district : district,
        city: claimInfo ? claimInfo.city : city,
        locality: claimInfo ? claimInfo.locality : locality,
        address: claimInfo ? claimInfo.address : address,
        pincode: claimInfo ? claimInfo.pincode : pincode,
        email,
        phone,
        notes,
        proof_documents: proofDocUrl.trim() ? [proofDocUrl.trim()] : [],
        password,
        otp_code: otpCode,
        captcha_token: otpSent ? '' : captchaToken,
        captcha_code: otpSent ? '' : captchaCode,
      });
      if (res.data?.pending_approval || !res.data?.access) {
        setPendingApprovalMessage(
          res.data?.message ||
            'Your claim request has been submitted for Super Admin review. You will receive a confirmation email once approved and can then log in to your Owner Panel.'
        );
        return;
      }
      setAuthSession(res.data);
      router.push('/owner/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.response?.data?.detail || 'Could not complete submission.');
    } finally {
      setLoading(false);
    }
  }

  const lockedInputCls =
    'w-full px-3 py-2 text-xs rounded-lg bg-slate-900/80 border border-slate-700/80 text-slate-300 cursor-not-allowed select-none';
  const editableInputCls =
    'w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-cyan-400 focus:outline-none';

  return (
    <AuthShell
      badge={isClaimLocked ? 'Claim School / Institution' : 'Partner Onboarding'}
      title={isClaimLocked ? 'Claim Your Institution' : 'Register Your Institution'}
      subtitle={
        isClaimLocked
          ? 'Verify your authorized representative details below to claim ownership of this listed institution.'
          : 'Search & select your Engineering College, Management College, or Boarding School to claim it, or register a new campus.'
      }
      maxWidthClass="max-w-2xl"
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
          <h3 className="text-lg font-bold text-white">
            {isClaimLocked ? 'Claim Request Submitted — Pending Super Admin Approval' : 'Registration Submitted — Pending Super Admin Approval'}
          </h3>
          <p className="text-sm text-slate-200 leading-relaxed">{pendingApprovalMessage}</p>
          <p className="text-xs text-slate-400">
            Super Admin has been notified immediately. Once verified and approved, you will receive confirmation and can sign in at{' '}
            <span className="text-cyan-300">/owner/login</span>.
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
          {claimLoading && (
            <div className="mb-4 px-3.5 py-3 rounded-xl bg-blue-500/10 border border-blue-400/30 text-blue-200 text-xs">
              Loading authoritative school details from AdmissionQuest records...
            </div>
          )}

          {claimLoadError && (
            <div className="mb-4 px-3.5 py-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs">
              {claimLoadError}
            </div>
          )}

          {isClaimLocked && (
            <div className="mb-4 rounded-2xl border border-cyan-400/35 bg-cyan-950/40 p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 shrink-0 mt-0.5">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white">{claimInfo?.name || institutionName}</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-semibold">
                        <Lock className="w-2.5 h-2.5" /> Official Record Locked
                      </span>
                    </div>
                    <p className="text-[11px] text-cyan-200/80 mt-0.5">
                      {[locality, city, district, state, pincode].filter(Boolean).join(', ') || 'Listed on AdmissionQuest'}
                    </p>
                    {address && (
                      <p className="text-[11px] text-slate-300 mt-0.5">{address}</p>
                    )}
                  </div>
                </div>
                {!isClaimParam && (
                  <button
                    type="button"
                    onClick={clearSelectedClaim}
                    className="text-[10px] font-semibold text-cyan-300 hover:underline shrink-0 cursor-pointer"
                  >
                    Change
                  </button>
                )}
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-[11px] text-amber-200 flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
                <span>{CLAIM_LOCK_NOTICE}</span>
              </div>

              {claimInfo?.already_claimed && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2.5 text-xs text-rose-200 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                  <div>
                    <strong>Already Claimed:</strong> This institution is already claimed and managed by an approved owner. Duplicate claim submissions are blocked.
                  </div>
                </div>
              )}

              {!claimInfo?.already_claimed && claimInfo?.pending_claim_exists && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-[11px] text-amber-200">
                  Note: A pending claim request is already under review for this institution.
                </div>
              )}
            </div>
          )}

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

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Section 1: School / Institution Details (Locked in Claim Mode) */}
            <div className="rounded-xl border border-slate-700/80 bg-slate-900/40 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
                  {isClaimLocked && <Lock className="w-3.5 h-3.5 text-cyan-400" />}
                  School / Institution Information
                </h2>
                {isClaimLocked && (
                  <span className="text-[10px] font-semibold text-cyan-300">Auto-populated &amp; Read-only</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Institution Type *</label>
                  <select
                    value={targetCategory}
                    disabled={isClaimLocked}
                    onChange={(e) => setTargetCategory(e.target.value as any)}
                    className={isClaimLocked ? lockedInputCls : editableInputCls}
                  >
                    <option value="engineering">Engineering College</option>
                    <option value="management">Management College</option>
                    <option value="boarding_school">Boarding School</option>
                  </select>
                </div>

                <div className="relative" ref={dropdownRef}>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    School / Institution Name *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly={isClaimLocked}
                    disabled={isClaimLocked}
                    value={institutionName}
                    onFocus={() => !isClaimLocked && setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      if (isClaimLocked) return;
                      setInstitutionName(e.target.value);
                      setClaimedSlug('');
                      setClaimedId(null);
                      setShowSuggestions(true);
                    }}
                    placeholder="Type to search all schools & colleges..."
                    className={isClaimLocked ? lockedInputCls : editableInputCls}
                  />
                  {!isClaimLocked && showSuggestions && institutionName.trim().length >= 2 && (
                    <div className="absolute z-50 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl bg-[#07142e] border border-blue-400/35 shadow-2xl divide-y divide-blue-400/15">
                      {searchingInst ? (
                        <div className="px-3 py-2.5 text-[11px] text-slate-400">Searching institutions...</div>
                      ) : suggestions.length === 0 ? (
                        <div className="px-3 py-2.5 text-[11px] text-slate-400 flex items-center justify-between gap-2">
                          <span>No exact match — enter details below for a new listing.</span>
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">State *</label>
                  <input
                    type="text"
                    required={!isClaimLocked}
                    readOnly={isClaimLocked}
                    disabled={isClaimLocked}
                    value={state}
                    onChange={(e) => !isClaimLocked && setState(e.target.value)}
                    placeholder="State"
                    className={isClaimLocked ? lockedInputCls : editableInputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">District</label>
                  <input
                    type="text"
                    readOnly={isClaimLocked}
                    disabled={isClaimLocked}
                    value={district}
                    onChange={(e) => !isClaimLocked && setDistrict(e.target.value)}
                    placeholder={isClaimLocked ? '—' : 'District'}
                    className={isClaimLocked ? lockedInputCls : editableInputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">City *</label>
                  <input
                    type="text"
                    required={!isClaimLocked}
                    readOnly={isClaimLocked}
                    disabled={isClaimLocked}
                    value={city}
                    onChange={(e) => !isClaimLocked && setCity(e.target.value)}
                    placeholder="City"
                    className={isClaimLocked ? lockedInputCls : editableInputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Locality / Area</label>
                  <input
                    type="text"
                    readOnly={isClaimLocked}
                    disabled={isClaimLocked}
                    value={locality}
                    onChange={(e) => !isClaimLocked && setLocality(e.target.value)}
                    placeholder={isClaimLocked ? '—' : 'Locality / Area'}
                    className={isClaimLocked ? lockedInputCls : editableInputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Pincode</label>
                  <input
                    type="text"
                    readOnly={isClaimLocked}
                    disabled={isClaimLocked}
                    value={pincode}
                    onChange={(e) => !isClaimLocked && setPincode(e.target.value)}
                    placeholder={isClaimLocked ? '—' : 'Pincode'}
                    className={isClaimLocked ? lockedInputCls : editableInputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Complete Address</label>
                <input
                  type="text"
                  readOnly={isClaimLocked}
                  disabled={isClaimLocked}
                  value={address}
                  onChange={(e) => !isClaimLocked && setAddress(e.target.value)}
                  placeholder={isClaimLocked ? '—' : 'Complete Campus Address'}
                  className={isClaimLocked ? lockedInputCls : editableInputCls}
                />
              </div>
            </div>

            {/* Section 2: Authorized Representative & Verification Details (Always Editable) */}
            <div className="rounded-xl border border-slate-700/80 bg-slate-900/40 p-3.5 space-y-3">
              <h2 className="text-xs font-bold text-white">Authorized Representative &amp; Verification</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Your Full Name *</label>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Full Name" className={editableInputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Role / Designation *</label>
                  <input type="text" required value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Principal / Trustee / Admissions Director" className={editableInputCls} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="owner-reg-email" className="block text-[11px] font-semibold text-slate-300 mb-1">Official Email *</label>
                  <input id="owner-reg-email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Official Email" className={`relative z-10 ${editableInputCls}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Contact Phone *</label>
                  <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Contact Phone" className={editableInputCls} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Trust / Society Name (optional)</label>
                  <input type="text" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} placeholder="Trust / Group Name" className={editableInputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Proof Document Link (optional)</label>
                  <input type="url" value={proofDocUrl} onChange={(e) => setProofDocUrl(e.target.value)} placeholder="https://... (Authorization letter / ID)" className={editableInputCls} />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Verification Notes (optional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share any verification details for Super Admin (e.g., official school domain, affiliation number)..."
                  className={editableInputCls}
                />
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
                  <input type="text" required maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="6-digit Email OTP" className={`flex-1 tracking-widest ${editableInputCls}`} />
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
                    className={editableInputCls}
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
                    className={editableInputCls}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || claimLoading || Boolean(claimInfo?.already_claimed)}
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading
                ? 'Submitting...'
                : claimInfo?.already_claimed
                ? 'Institution Already Claimed'
                : isClaimLocked
                ? 'Verify OTP & Submit Claim Request'
                : 'Verify OTP & Register Institution'}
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
