'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Star, ThumbsUp, ShieldCheck, X, LogIn } from 'lucide-react';
import { api, getAnyAccessToken, getAnyActiveUser, setAuthSession } from '@/lib/api';
import { ImageCaptchaField } from './ImageCaptchaField';
import { PortalLoadingLogo } from './PortalLoadingLogo';

interface ReviewItem {
  id: number;
  reviewer_name: string;
  reviewer_role?: string;
  rating: number;
  rating_parameters?: Record<string, number>;
  title?: string;
  comment: string;
  pros?: string;
  cons?: string;
  helpful_count?: number;
  is_verified_student?: boolean;
  owner_reply?: string;
  status: string;
  created_at: string;
}

interface ProfileReviewsSectionProps {
  kind: 'college' | 'boarding_school';
  institutionId: number;
  institutionName: string;
}

const PARAM_KEYS = [
  { key: 'academics', label: 'Academics' },
  { key: 'faculty', label: 'Faculty' },
  { key: 'infrastructure', label: 'Infrastructure' },
  { key: 'facilities', label: 'Facilities' },
  { key: 'outcomes', label: 'Placements / Hostel' },
  { key: 'value', label: 'Value for Money' },
];

export function ProfileReviewsSection({ kind, institutionId, institutionName }: ProfileReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'helpful'>('newest');
  const [user, setUser] = useState<any>(null);

  // Always-visible review form state
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [pros, setPros] = useState('');
  const [facilitiesNote, setFacilitiesNote] = useState('');
  const [role, setRole] = useState('Current Student');
  const [params, setParams] = useState<Record<string, number>>({
    academics: 5,
    faculty: 5,
    infrastructure: 5,
    facilities: 5,
    outcomes: 4,
    value: 4,
  });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Inline Register / Login Popup Modal when guest or non-student interacts with review box
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'register' | 'login'>('login');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regInfo, setRegInfo] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginErr, setLoginErr] = useState('');

  const loadReviews = async () => {
    setLoading(true);
    const q = kind === 'boarding_school' ? `boarding_school=${institutionId}` : `college=${institutionId}`;
    try {
      const res = await api.get(`/reviews/?${q}`);
      const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setReviews(list);
    } catch {
      try {
        const fallbackRes = await fetch(`/api/reviews/?${q}`, { cache: 'no-store' });
        if (fallbackRes.ok) {
          const json = await fallbackRes.json();
          setReviews(Array.isArray(json) ? json : json?.results || []);
        } else {
          setReviews([]);
        }
      } catch {
        setReviews([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const syncUser = async () => {
      const local = getAnyActiveUser();
      if (local) {
        setUser(local);
        return;
      }
      const tok = getAnyAccessToken();
      if (tok) {
        try {
          const me = await api.get('/auth/me/', {
            headers: { Authorization: `Bearer ${tok}` },
          });
          if (me.data) {
            setUser(me.data);
            return;
          }
        } catch {
          // token expired
        }
      }
      setUser(null);
    };
    void syncUser();
    if (institutionId) loadReviews();
    const onSync = () => void syncUser();
    window.addEventListener('aq:auth-changed', onSync);
    window.addEventListener('focus', onSync);
    return () => {
      window.removeEventListener('aq:auth-changed', onSync);
      window.removeEventListener('focus', onSync);
    };
  }, [kind, institutionId]);

  const isLoggedIn = Boolean(user || getAnyAccessToken());

  const requireLogin = () => {
    const active = user || getAnyActiveUser();
    const hasTok = Boolean(getAnyAccessToken());
    if (!active && !hasTok) {
      setLoginModalOpen(true);
      return false;
    }
    if (active && !user) setUser(active);
    return true;
  };

  const handleSendRegOtp = async () => {
    setLoginErr('');
    setRegInfo('');
    if (!regEmail.trim()) {
      setLoginErr('Please enter your email first.');
      return;
    }
    try {
      const res = await api.post('/auth/send-otp/', {
        email: regEmail.trim(),
        purpose: 'register',
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      setRegOtpSent(true);
      setRegInfo(res.data?.message || 'OTP sent to your email via Brevo.');
    } catch (error: any) {
      setLoginErr(error?.response?.data?.error || 'Could not send OTP. Check email & image code.');
    }
  };

  const handleInlineRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    setLoginBusy(true);
    try {
      const res = await api.post('/auth/register/', {
        role: 'student',
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword,
        otp_code: regOtp.trim(),
        captcha_token: regOtpSent ? '' : captchaToken,
        captcha_code: regOtpSent ? '' : captchaCode,
      });
      setAuthSession(res.data);
      setUser(res.data?.user || getAnyActiveUser());
      setLoginModalOpen(false);
      loadReviews();
    } catch (error: any) {
      setLoginErr(error?.response?.data?.error || error?.response?.data?.detail || 'Could not register.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    setLoginBusy(true);
    try {
      const res = await api.post('/auth/portal-login/', {
        email: loginIdentifier.trim(),
        username: loginIdentifier.trim(),
        password: loginPassword,
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      setAuthSession(res.data);
      setUser(res.data?.user || getAnyActiveUser());
      setLoginModalOpen(false);
      setLoginPassword('');
      setCaptchaCode('');
      loadReviews();
    } catch (error: any) {
      setLoginErr(error?.response?.data?.error || 'Invalid credentials or security code.');
    } finally {
      setLoginBusy(false);
    }
  };

  const sortedReviews = useMemo(() => {
    const copy = [...reviews];
    if (sortBy === 'highest') return copy.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sortBy === 'helpful') return copy.sort((a, b) => (b.helpful_count || 0) - (a.helpful_count || 0));
    return copy.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [reviews, sortBy]);

  const avgRating = useMemo(() => {
    if (!reviews.length) return 0;
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return Number((sum / reviews.length).toFixed(1));
  }, [reviews]);

  const paramAverages = useMemo(() => {
    const out: Record<string, number> = {};
    PARAM_KEYS.forEach(({ key }) => {
      const vals = reviews
        .map((r) => Number(r.rating_parameters?.[key]))
        .filter((v) => !Number.isNaN(v) && v > 0);
      out[key] = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : avgRating;
    });
    return out;
  }, [reviews, avgRating]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!requireLogin()) return;
    setSubmitting(true);
    try {
      const computedRating = Number(
        (Object.values(params).reduce((a, b) => a + b, 0) / Object.values(params).length).toFixed(1)
      );
      const combinedPros = [pros.trim(), facilitiesNote.trim() ? `Facilities: ${facilitiesNote.trim()}` : ''].filter(Boolean).join(' · ');
      await api.post('/reviews/', {
        [kind === 'boarding_school' ? 'boarding_school' : 'college']: institutionId,
        reviewer_name: user?.name || user?.username || user?.email || 'Verified Student',
        reviewer_role: role,
        rating: computedRating,
        rating_parameters: params,
        title: title.trim(),
        comment: comment.trim(),
        pros: combinedPros,
      });
      setMsg(
        user?.role === 'admin'
          ? 'Review published successfully!'
          : 'Review submitted! It is now queued for Super Admin moderation.'
      );
      setTitle('');
      setComment('');
      setPros('');
      setFacilitiesNote('');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('aq:history-updated'));
        window.dispatchEvent(
          new CustomEvent('aq:notify', {
            detail: { title: `New Review Submitted: ${institutionName}`, body: title.trim() || comment.trim().slice(0, 80) },
          })
        );
      }
      loadReviews();
    } catch (e: any) {
      if (e?.response?.status === 401) {
        setLoginModalOpen(true);
        setErr('Your session expired. Please sign in to submit your review.');
      } else {
        const d = e?.response?.data;
        const firstFieldErr =
          d && typeof d === 'object'
            ? Object.values(d)
                .flat()
                .find((v) => typeof v === 'string')
            : '';
        setErr(d?.detail || d?.error || (firstFieldErr as string) || 'Could not submit review.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpful = async (id: number) => {
    if (!requireLogin()) return;
    try {
      const res = await api.post(`/reviews/${id}/helpful/`);
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, helpful_count: res.data?.helpful_count ?? (r.helpful_count || 0) + 1 } : r))
      );
    } catch {}
  };

  return (
    <section className="py-5 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
          Student &amp; Parent Reviews — {institutionName} ({reviews.length})
        </h2>
        <p className="text-xs text-slate-500 mt-1 pl-3">
          Rate Academics, Faculty, Infrastructure, Placements / Hostel &amp; Value for Money. Verified by AdmissionQuest Super Admin.
        </p>
      </div>

      {/* Rating Summary + Parameter Bars (Strictly Genuine Reviews) */}
      {reviews.length > 0 ? (
        <div
          className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 p-4 rounded-2xl border border-[#bfdbfe]"
          style={{ backgroundColor: '#eef4ff' }}
        >
          <div className="flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-[#bfdbfe] pb-3 md:pb-0 md:pr-4">
            <div className="text-4xl font-extrabold text-[#0f1f3d]">{avgRating.toFixed(1)}</div>
            <div className="flex items-center gap-0.5 my-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${s <= Math.round(avgRating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                />
              ))}
            </div>
            <div className="text-[11px] font-semibold text-slate-600">
              Based on {reviews.length} genuine {reviews.length === 1 ? 'review' : 'reviews'}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-center">
            {PARAM_KEYS.map(({ key, label }) => {
              const val = paramAverages[key] ?? 0;
              return (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-[#0f1f3d]">
                    <span>{label}</span>
                    <span>{val > 0 ? `${val.toFixed(1)} / 5` : '—'}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-[#bfdbfe]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#14b8a6] to-[#2563eb]"
                      style={{ width: `${Math.min(100, (val / 5) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          className="p-5 rounded-2xl border border-[#bfdbfe] text-center space-y-1"
          style={{ backgroundColor: '#eef4ff' }}
        >
          <div className="text-sm font-bold text-[#0f1f3d]">No reviews yet</div>
          <p className="text-xs text-slate-600">
            Be the first verified student or parent to rate &amp; review {institutionName}. Ratings appear automatically once reviews are published.
          </p>
        </div>
      )}

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{err}</div>}

      {/* Always-Visible Interactive Review Box — Pops Up Login Modal When Guest Clicks/Enters */}
      <form
        onSubmit={handleSubmit}
        onClick={() => {
          if (!isLoggedIn) setLoginModalOpen(true);
        }}
        className="p-3.5 sm:p-5 rounded-2xl border border-[#bfdbfe] bg-white space-y-3.5 sm:space-y-4 shadow-sm overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0f1f3d]">Write Your Review for {institutionName}</h3>
          <span className="text-[11px] text-slate-500">
            {isLoggedIn
              ? `Signed in${user?.name || user?.email ? ` as ${user?.name || user?.email}` : ''}`
              : 'Sign in or register to post a review (only logged-in users can post reviews)'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
          {PARAM_KEYS.map(({ key, label }) => (
            <div key={key} className="min-w-0 p-2 sm:p-2.5 rounded-xl border border-[#dbeafe] overflow-hidden" style={{ backgroundColor: '#f8fbff' }}>
              <div className="text-[11px] font-bold text-[#0f1f3d] mb-1 truncate">{label}</div>
              <div className="flex items-center justify-between sm:justify-start gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!requireLogin()) return;
                      setParams((prev) => ({ ...prev, [key]: n }));
                    }}
                    className="cursor-pointer shrink-0 p-0.5 sm:p-0"
                  >
                    <Star
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${n <= (params[key] || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                    />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            readOnly={!isLoggedIn}
            onFocus={() => requireLogin()}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Review headline (e.g., Great infrastructure & faculty)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={role}
            onFocus={() => requireLogin()}
            onChange={(e) => {
              if (!requireLogin()) return;
              setRole(e.target.value);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Current Student">Current Student</option>
            <option value="Alumni">Alumni</option>
            <option value="Parent">Parent</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            readOnly={!isLoggedIn}
            onFocus={() => requireLogin()}
            value={pros}
            onChange={(e) => setPros(e.target.value)}
            placeholder="Likes / Highlights (e.g., Academics, Faculty, Placements)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 bg-emerald-50/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            readOnly={!isLoggedIn}
            onFocus={() => requireLogin()}
            value={facilitiesNote}
            onChange={(e) => setFacilitiesNote(e.target.value)}
            placeholder="Facilities Review (e.g., Hostel, Library, Wi-Fi, Sports, Labs)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 text-xs text-slate-900 bg-blue-50/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <textarea
          required
          readOnly={!isLoggedIn}
          onFocus={() => requireLogin()}
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write your detailed review about Academics, Infrastructure, Facilities, Faculty, Placements / Hostel, and Value for Money..."
          className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[104px]"
        />

        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] hover:brightness-110 text-white text-xs font-bold shadow-md disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Submitting...' : 'Post Review'}
        </button>
      </form>

      {/* Sort Bar + Review List */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600">Showing {sortedReviews.length} reviews</span>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
        >
          <option value="newest">Sort: Newest</option>
          <option value="highest">Sort: Highest Rated</option>
          <option value="helpful">Sort: Most Helpful</option>
        </select>
      </div>

      {loading ? (
        <PortalLoadingLogo inline light label="Loading verified reviews..." />
      ) : sortedReviews.length === 0 ? (
        <div
          className="p-6 rounded-2xl border border-[#bfdbfe] text-center text-xs text-slate-600"
          style={{ backgroundColor: '#f8fbff' }}
        >
          No verified reviews yet for {institutionName}. Share your experience in the box above!
        </div>
      ) : (
        <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
          {sortedReviews.map((rv) => (
            <article key={rv.id} className="p-3.5 sm:p-4 rounded-2xl border border-[#bfdbfe] bg-white space-y-2 shadow-2xs min-w-0 break-words overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[#0f1f3d]">{rv.reviewer_name}</span>
                  {rv.reviewer_role && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-semibold">
                      {rv.reviewer_role}
                    </span>
                  )}
                  {rv.is_verified_student && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  )}
                  {rv.status !== 'approved' && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                      {rv.status}
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rv.rating}
                </span>
              </div>

              {rv.title && <h3 className="font-bold text-sm text-[#0f1f3d]">{rv.title}</h3>}
              <p className="text-xs text-slate-700 leading-relaxed">{rv.comment}</p>

              {(rv.pros || rv.cons) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                  {rv.pros && (
                    <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800">
                      <b>Likes:</b> {rv.pros}
                    </div>
                  )}
                  {rv.cons && (
                    <div className="p-2 rounded-lg bg-rose-50 text-rose-800">
                      <b>Dislikes:</b> {rv.cons}
                    </div>
                  )}
                </div>
              )}

              {rv.owner_reply && (
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
                  <div className="font-bold text-blue-900 mb-0.5">Official Institution Response:</div>
                  {rv.owner_reply}
                </div>
              )}

              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                <span>{new Date(rv.created_at).toLocaleDateString()}</span>
                <button
                  type="button"
                  onClick={() => handleHelpful(rv.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-semibold cursor-pointer"
                >
                  <ThumbsUp className="w-3 h-3" /> Like ({rv.helpful_count || 0})
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Inline Login Popup Modal */}
      {loginModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-[#0b1e4d]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setLoginModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white border border-[#bfdbfe] text-[#0b1e4d] p-4 sm:p-6 shadow-[0_24px_60px_-15px_rgba(11,30,77,0.38)] space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLoginModalOpen(false)}
              aria-label="Close login modal"
              className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-[#eff6ff] hover:bg-[#dbeafe] text-[#0b1e4d] border border-[#bfdbfe] cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 pr-8">
              <div className="h-9 w-9 rounded-xl bg-[#0b1e4d] flex items-center justify-center p-1.5 shrink-0">
                <img src="/logo.webp" alt="AdmissionQuest" width={48} height={24} className="h-full w-auto object-contain" />
              </div>
              <span className="font-extrabold text-base text-[#0b1e4d]">
                Admission<b className="text-[#1d4ed8]">Quest</b>
              </span>
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0b1e4d] flex items-center gap-2 m-0">
                <LogIn className="w-4 h-4 text-[#1d4ed8] shrink-0" />
                <span>Sign in to Write or Like Reviews</span>
              </h3>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                Log in to your verified student or parent account to submit ratings, likes, and comments.
              </p>
            </div>

            <div className="flex border-b border-[#e2e8f0] gap-4 text-xs font-bold">
              <button
                type="button"
                onClick={() => { setModalMode('register'); setLoginErr(''); }}
                className={`pb-2 border-b-2 cursor-pointer transition ${modalMode === 'register' ? 'border-[#1d4ed8] text-[#1d4ed8]' : 'border-transparent text-[#64748b] hover:text-[#0b1e4d]'}`}
              >
                Register Student Account
              </button>
              <button
                type="button"
                onClick={() => { setModalMode('login'); setLoginErr(''); }}
                className={`pb-2 border-b-2 cursor-pointer transition ${modalMode === 'login' ? 'border-[#1d4ed8] text-[#1d4ed8]' : 'border-transparent text-[#64748b] hover:text-[#0b1e4d]'}`}
              >
                Sign In
              </button>
            </div>

            {loginErr && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {loginErr}
              </div>
            )}
            {regInfo && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                {regInfo}
              </div>
            )}

            {modalMode === 'register' ? (
              <form onSubmit={handleInlineRegister} className="space-y-2.5">
                <input required type="text" value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Full Name *" className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fbff] border border-[#bfdbfe] text-xs text-[#0b1e4d] placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8]" />
                <div className="flex gap-2">
                  <input required type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="Email *" className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#f8fbff] border border-[#bfdbfe] text-xs text-[#0b1e4d] placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8]" />
                  <button type="button" onClick={handleSendRegOtp} className="px-3 py-2 rounded-xl bg-[#eff6ff] hover:bg-[#dbeafe] border border-[#bfdbfe] text-[#1d4ed8] text-[11px] font-bold shrink-0 cursor-pointer transition">
                    Send OTP
                  </button>
                </div>
                {regOtpSent && (
                  <input required type="text" value={regOtp} onChange={(e) => setRegOtp(e.target.value)} placeholder="Enter Email OTP *" className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fbff] border border-[#1d4ed8] text-xs text-[#0b1e4d] placeholder:text-slate-400 focus:outline-none" />
                )}
                <input required type="tel" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="Mobile Number *" className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fbff] border border-[#bfdbfe] text-xs text-[#0b1e4d] placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8]" />
                <input required type="password" minLength={6} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Password (min 6 chars) *" className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fbff] border border-[#bfdbfe] text-xs text-[#0b1e4d] placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8]" />
                <ImageCaptchaField light token={captchaToken} code={captchaCode} onTokenChange={setCaptchaToken} onCodeChange={setCaptchaCode} />
                <button type="submit" disabled={loginBusy} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-md hover:brightness-105 cursor-pointer disabled:opacity-60 transition">
                  {loginBusy ? 'Creating Account...' : 'Register & Post Review'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleInlineLogin} className="space-y-3">
                <input
                  required
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="Email or username"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fbff] border border-[#bfdbfe] text-xs text-[#0b1e4d] placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8]"
                />
                <input
                  required
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fbff] border border-[#bfdbfe] text-xs text-[#0b1e4d] placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8]"
                />
                <ImageCaptchaField
                  light
                  token={captchaToken}
                  code={captchaCode}
                  onTokenChange={setCaptchaToken}
                  onCodeChange={setCaptchaCode}
                />
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-md hover:brightness-105 cursor-pointer disabled:opacity-60 transition"
                >
                  {loginBusy ? 'Signing in...' : 'Sign In & Continue'}
                </button>
              </form>
            )}

            <div className="text-center text-xs text-[#475569] pt-2.5 border-t border-[#e2e8f0]">
              New here?{' '}
              <Link href="/register" className="text-[#1d4ed8] font-bold hover:underline">
                Create a verified account
              </Link>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
