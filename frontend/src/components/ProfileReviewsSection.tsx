'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Star, ThumbsUp, ShieldCheck, MessageSquarePlus, Lock } from 'lucide-react';
import { api, getStoredUser } from '@/lib/api';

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
  { key: 'infrastructure', label: 'Campus & Infra' },
  { key: 'outcomes', label: 'Placements / Hostel' },
  { key: 'value', label: 'Value for Money' },
];

export function ProfileReviewsSection({ kind, institutionId, institutionName }: ProfileReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'helpful'>('newest');
  const [user, setUser] = useState<any>(null);

  // Write review form
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [pros, setPros] = useState('');
  const [cons, setCons] = useState('');
  const [role, setRole] = useState('Current Student');
  const [params, setParams] = useState<Record<string, number>>({
    academics: 5,
    faculty: 5,
    infrastructure: 4,
    outcomes: 5,
    value: 4,
  });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadReviews = async () => {
    setLoading(true);
    try {
      const q = kind === 'boarding_school' ? `boarding_school=${institutionId}` : `college=${institutionId}`;
      const res = await api.get(`/reviews/?${q}`);
      const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setReviews(list);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setUser(getStoredUser());
    if (institutionId) loadReviews();
  }, [kind, institutionId]);

  const sortedReviews = useMemo(() => {
    const copy = [...reviews];
    if (sortBy === 'highest') return copy.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sortBy === 'helpful') return copy.sort((a, b) => (b.helpful_count || 0) - (a.helpful_count || 0));
    return copy.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [reviews, sortBy]);

  const avgRating = useMemo(() => {
    if (!reviews.length) return 4.5;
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
    if (!user) {
      setErr('Please sign in to write a review.');
      return;
    }
    setSubmitting(true);
    try {
      const computedRating = Number(
        (Object.values(params).reduce((a, b) => a + b, 0) / Object.values(params).length).toFixed(1)
      );
      await api.post('/reviews/', {
        [kind === 'boarding_school' ? 'boarding_school' : 'college']: institutionId,
        reviewer_name: user.name || user.username || user.email || 'Verified User',
        reviewer_role: role,
        rating: computedRating,
        rating_parameters: params,
        title: title.trim(),
        comment: comment.trim(),
        pros: pros.trim(),
        cons: cons.trim(),
      });
      setMsg('Review submitted! It is now queued for Super Admin moderation.');
      setTitle('');
      setComment('');
      setPros('');
      setCons('');
      setShowForm(false);
      loadReviews();
    } catch (e: any) {
      setErr(e?.response?.data?.detail || e?.response?.data?.error || 'Could not submit review. Ensure you are logged in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpful = async (id: number) => {
    try {
      const res = await api.post(`/reviews/${id}/helpful/`);
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, helpful_count: res.data?.helpful_count ?? (r.helpful_count || 0) + 1 } : r))
      );
    } catch {}
  };

  return (
    <section className="py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
            Student &amp; Parent Reviews — {institutionName} ({reviews.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 pl-3">
            Verified multi-parameter reviews moderated by AdmissionQuest Super Admin.
          </p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" /> {showForm ? 'Close Review Form' : 'Write a Review'}
          </button>
        ) : (
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
          >
            <Lock className="w-3.5 h-3.5" /> Login to Write a Review
          </Link>
        )}
      </div>

      {/* Rating Summary + Parameter Bars */}
      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 p-4 rounded-2xl border border-[#bfdbfe]" style={{ backgroundColor: '#eef4ff' }}>
        <div className="flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-[#bfdbfe] pb-3 md:pb-0 md:pr-4">
          <div className="text-4xl font-extrabold text-[#0f1f3d]">{avgRating}</div>
          <div className="flex items-center gap-0.5 my-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 ${s <= Math.round(avgRating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
              />
            ))}
          </div>
          <div className="text-[11px] font-semibold text-slate-600">
            Based on {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-center">
          {PARAM_KEYS.map(({ key, label }) => {
            const val = paramAverages[key] || 4.5;
            return (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-[#0f1f3d]">
                  <span>{label}</span>
                  <span>{val} / 5</span>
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

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{err}</div>}

      {/* Login-Gated Write Review Form */}
      {showForm && user && (
        <form onSubmit={handleSubmit} className="p-5 rounded-2xl border border-[#bfdbfe] bg-white space-y-4 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0f1f3d] mb-1">Review Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Great faculty and campus placements"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0f1f3d] mb-1">Your Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white"
              >
                <option value="Current Student">Current Student</option>
                <option value="Alumni">Alumni</option>
                <option value="Parent">Parent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {PARAM_KEYS.map(({ key, label }) => (
              <div key={key} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold text-slate-700 mb-1">{label}</div>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setParams((prev) => ({ ...prev, [key]: n }))}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${n <= (params[key] || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={pros}
              onChange={(e) => setPros(e.target.value)}
              placeholder="Pros (e.g., Strong labs, supportive mentors)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900"
            />
            <input
              value={cons}
              onChange={(e) => setCons(e.target.value)}
              placeholder="Cons (e.g., Hostel Wi-Fi can improve)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900"
            />
          </div>

          <textarea
            required
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your honest experience about academics, fees, hostel/placements, and campus life..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900"
          />

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Verified Review'}
          </button>
        </form>
      )}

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
        <div className="p-6 text-center text-xs text-slate-500">Loading verified reviews...</div>
      ) : sortedReviews.length === 0 ? (
        <div className="p-6 rounded-2xl border border-[#bfdbfe] text-center text-xs text-slate-600" style={{ backgroundColor: '#f8fbff' }}>
          No verified reviews yet for {institutionName}. Be the first logged-in student or parent to share your review!
        </div>
      ) : (
        <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
          {sortedReviews.map((rv) => (
            <article key={rv.id} className="p-4 rounded-2xl border border-[#bfdbfe] bg-white space-y-2 shadow-2xs">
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
                      <b>Pros:</b> {rv.pros}
                    </div>
                  )}
                  {rv.cons && (
                    <div className="p-2 rounded-lg bg-rose-50 text-rose-800">
                      <b>Cons:</b> {rv.cons}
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
                  <ThumbsUp className="w-3 h-3" /> Helpful ({rv.helpful_count || 0})
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
