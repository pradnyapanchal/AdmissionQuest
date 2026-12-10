'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '../DataActionsBar';

interface InstRow {
  kind: 'college' | 'boarding_school';
  id: number;
  name: string;
  city: string;
  state: string;
  rating?: number;
  reviews_count?: number;
}

export const ViewsAndReviewsPanel: React.FC<{
  reviews: any[];
  onRefresh: () => void;
  setMsg: (m: string) => void;
}> = ({ reviews, onRefresh, setMsg }) => {
  const [mode, setMode] = useState<'reviews' | 'counts'>('reviews');

  // 8.1 Display counts state
  const [institutions, setInstitutions] = useState<InstRow[]>([]);
  const [featuredKeys, setFeaturedKeys] = useState<Set<string>>(new Set());
  const [overrides, setOverrides] = useState<Record<string, { views?: string; reviews_count?: string }>>({});
  const [tickedKeys, setTickedKeys] = useState<Set<string>>(new Set());
  const [countFilterMode, setCountFilterMode] = useState<'featured' | 'all'>('featured');
  const [countSearch, setCountSearch] = useState('');
  const [savingCounts, setSavingCounts] = useState(false);

  // 8.2 Reviews filter & modal state
  const [rvSearch, setRvSearch] = useState('');
  const [rvSchoolFilter, setRvSchoolFilter] = useState('');
  const [rvRatingFilter, setRvRatingFilter] = useState<number>(0);
  const [rvSourceFilter, setRvSourceFilter] = useState<'' | 'admin' | 'user'>('');
  const [rvDateFilter, setRvDateFilter] = useState('');
  const [modal, setModal] = useState<{
    open: boolean;
    editingId?: number;
    kind: 'college' | 'boarding_school';
    instId: string;
    reviewer_name: string;
    rating: number;
    title: string;
    comment: string;
    date: string;
    status: 'approved' | 'rejected';
    source: 'admin' | 'user';
  } | null>(null);

  const loadCounts = async () => {
    try {
      const res = await api.get('/colleges/display-counts/');
      const d = res.data || {};
      const cols: InstRow[] = (d.colleges || []).map((c: any) => ({ ...c, kind: 'college' as const }));
      const schs: InstRow[] = (d.schools || []).map((s: any) => ({ ...s, kind: 'boarding_school' as const }));
      setInstitutions([...cols, ...schs]);

      const feat = new Set<string>([
        ...(d.featured_college_ids || []).map((id: number) => `college:${id}`),
        ...(d.featured_school_ids || []).map((id: number) => `boarding_school:${id}`),
      ]);
      setFeaturedKeys(feat);

      const ovMap: Record<string, { views?: string; reviews_count?: string }> = {};
      const sel = new Set<string>();
      for (const [k, v] of Object.entries(d.overrides || {})) {
        const val = v as any;
        ovMap[k] = {
          views: val.views !== undefined ? String(val.views) : '',
          reviews_count: val.reviews_count !== undefined ? String(val.reviews_count) : '',
        };
        sel.add(k);
      }
      setOverrides(ovMap);
      setTickedKeys(sel);
    } catch {}
  };

  useEffect(() => {
    loadCounts();
  }, []);

  const visibleInstitutions = useMemo(() => {
    const q = countSearch.trim().toLowerCase();
    return institutions.filter((inst) => {
      const key = `${inst.kind}:${inst.id}`;
      if (countFilterMode === 'featured' && !featuredKeys.has(key) && !tickedKeys.has(key)) return false;
      if (q && !`${inst.name} ${inst.city} ${inst.state}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [institutions, featuredKeys, tickedKeys, countFilterMode, countSearch]);

  const handleSaveCounts = async () => {
    setSavingCounts(true);
    try {
      const payload: Record<string, { views?: number; reviews_count?: number }> = {};
      tickedKeys.forEach((key) => {
        const ov = overrides[key];
        if (!ov) return;
        const row: { views?: number; reviews_count?: number } = {};
        if (ov.views !== undefined && ov.views.trim() !== '') row.views = Number(ov.views);
        if (ov.reviews_count !== undefined && ov.reviews_count.trim() !== '') row.reviews_count = Number(ov.reviews_count);
        if (Object.keys(row).length > 0) payload[key] = row;
      });
      await api.put('/colleges/display-counts/', { overrides: payload });
      setMsg('Display views and review counts saved! Only selected institutions use manual numbers.');
    } catch {
      setMsg('Could not save display counts.');
    } finally {
      setSavingCounts(false);
    }
  };

  const getInstName = (r: any) => r.institution_name || r.college_name || r.boarding_school_name || (r.college ? `College #${r.college}` : r.boarding_school ? `School #${r.boarding_school}` : 'Institution');
  const getSource = (r: any): 'admin' | 'user' =>
    String(r.reviewer_role || '').toLowerCase().includes('admin') ? 'admin' : 'user';

  const filteredReviews = useMemo(() => {
    const q = rvSearch.trim().toLowerCase();
    return reviews.filter((r) => {
      const name = getInstName(r);
      if (q && !`${name} ${r.reviewer_name || ''} ${r.title || ''} ${r.comment || ''}`.toLowerCase().includes(q)) return false;
      if (rvSchoolFilter && name !== rvSchoolFilter) return false;
      if (rvRatingFilter > 0 && Math.round(Number(r.rating || 0)) !== rvRatingFilter) return false;
      if (rvSourceFilter && getSource(r) !== rvSourceFilter) return false;
      if (rvDateFilter && String(r.created_at || '').slice(0, 10) !== rvDateFilter) return false;
      return true;
    });
  }, [reviews, rvSearch, rvSchoolFilter, rvRatingFilter, rvSourceFilter, rvDateFilter]);

  const distinctSchools = useMemo(() => Array.from(new Set(reviews.map(getInstName).filter(Boolean))).sort(), [reviews]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('reviews')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${mode === 'reviews' ? 'bg-[#0f1e3d] text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            Reviews Management ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('counts')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${mode === 'counts' ? 'bg-[#0f1e3d] text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            Views &amp; Review Counts
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setModal({
                open: true,
                kind: 'college',
                instId: String(institutions.find((i) => i.kind === 'college')?.id || ''),
                reviewer_name: '',
                rating: 5,
                title: '',
                comment: '',
                date: new Date().toISOString().slice(0, 10),
                status: 'approved',
                source: 'admin',
              })
            }
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            + Add Review
          </button>
          <DataActionsBar rows={filteredReviews} filename="reviews" title="Views & Reviews" onRefresh={onRefresh} />
        </div>
      </div>

      {mode === 'counts' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Views &amp; Review Counts (Featured / Selected Institutions)</h3>
              <p className="text-xs text-slate-500">Tick institutions to override display views &amp; review counts. Unchecked institutions use real database counts.</p>
            </div>
            <button
              type="button"
              disabled={savingCounts}
              onClick={handleSaveCounts}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {savingCounts ? 'Saving...' : 'Save Display Counts'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setCountFilterMode('featured')} className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${countFilterMode === 'featured' ? 'bg-[#0f1e3d] text-white' : 'border border-slate-200'}`}>
              Featured Institutions
            </button>
            <button type="button" onClick={() => setCountFilterMode('all')} className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${countFilterMode === 'all' ? 'bg-[#0f1e3d] text-white' : 'border border-slate-200'}`}>
              All Institutions (Search &amp; Tick)
            </button>
            <input
              value={countSearch}
              onChange={(e) => setCountSearch(e.target.value)}
              placeholder="Search institution or city..."
              className="flex-1 min-w-[180px] border border-slate-300 rounded-lg px-3 py-1 text-xs"
            />
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 w-10">Use</th>
                  <th className="px-3 py-2">Institution</th>
                  <th className="px-3 py-2">Manual Views</th>
                  <th className="px-3 py-2">Manual Reviews Count</th>
                  <th className="px-3 py-2 text-right">Reset</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleInstitutions.slice(0, 80).map((inst) => {
                  const key = `${inst.kind}:${inst.id}`;
                  const ticked = tickedKeys.has(key);
                  const ov = overrides[key] || {};
                  return (
                    <tr key={key} className={ticked ? 'bg-blue-50/40' : 'hover:bg-slate-50'}>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={ticked}
                          onChange={() => {
                            setTickedKeys((prev) => {
                              const next = new Set(prev);
                              if (next.has(key)) next.delete(key);
                              else next.add(key);
                              return next;
                            });
                          }}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-semibold text-slate-900">{inst.name}</div>
                        <div className="text-[11px] text-slate-500">{inst.city}, {inst.state} · {inst.kind === 'college' ? 'College' : 'Boarding School'}</div>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          value={ov.views ?? ''}
                          onChange={(e) => {
                            if (!ticked) setTickedKeys((prev) => new Set(prev).add(key));
                            setOverrides((prev) => ({ ...prev, [key]: { ...prev[key], views: e.target.value } }));
                          }}
                          placeholder="Real count"
                          className="w-28 border border-slate-300 rounded px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          value={ov.reviews_count ?? ''}
                          onChange={(e) => {
                            if (!ticked) setTickedKeys((prev) => new Set(prev).add(key));
                            setOverrides((prev) => ({ ...prev, [key]: { ...prev[key], reviews_count: e.target.value } }));
                          }}
                          placeholder={String(inst.reviews_count ?? 0)}
                          className="w-28 border border-slate-300 rounded px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        {ticked && (
                          <button
                            type="button"
                            onClick={() => {
                              setTickedKeys((prev) => { const n = new Set(prev); n.delete(key); return n; });
                              setOverrides((prev) => { const n = { ...prev }; delete n[key]; return n; });
                            }}
                            className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                          >
                            Use Real
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mode === 'reviews' && (
        <div className="space-y-3">
          <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-2">
            <input value={rvSearch} onChange={(e) => setRvSearch(e.target.value)} placeholder="Search reviewer, title, text..." className="flex-1 min-w-[180px] border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            <select value={rvSchoolFilter} onChange={(e) => setRvSchoolFilter(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
              <option value="">All Schools / Colleges</option>
              {distinctSchools.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={rvRatingFilter} onChange={(e) => setRvRatingFilter(Number(e.target.value))} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
              <option value={0}>All Ratings</option>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <select value={rvSourceFilter} onChange={(e) => setRvSourceFilter(e.target.value as '' | 'admin' | 'user')} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
              <option value="">All Sources</option>
              <option value="admin">Admin-added</option>
              <option value="user">User submitted</option>
            </select>
            <input type="date" value={rvDateFilter} onChange={(e) => setRvDateFilter(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
          </div>

          {filteredReviews.map((r) => {
            const src = getSource(r);
            return (
              <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-xs">{getInstName(r)}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${src === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-50 text-blue-700'}`}>
                      {src === 'admin' ? 'Admin-added' : 'User submitted'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                      {r.status === 'approved' ? 'Published' : r.status === 'rejected' ? 'Hidden' : r.status}
                    </span>
                    <span className="text-[11px] text-amber-600 font-bold">{r.rating} ★</span>
                    <span className="text-[11px] text-slate-400">{r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN') : ''}</span>
                  </div>
                  <div className="font-semibold text-xs text-slate-800">{r.title || 'Review'} — <span className="font-normal text-slate-500">by {r.reviewer_name}</span></div>
                  <div className="text-xs text-slate-600">{r.comment}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setModal({
                        open: true,
                        editingId: r.id,
                        kind: r.boarding_school ? 'boarding_school' : 'college',
                        instId: String(r.boarding_school || r.college || ''),
                        reviewer_name: r.reviewer_name || '',
                        rating: Number(r.rating || 5),
                        title: r.title || '',
                        comment: r.comment || '',
                        date: r.created_at ? String(r.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10),
                        status: r.status === 'rejected' ? 'rejected' : 'approved',
                        source: src,
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-semibold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = r.status === 'approved' ? 'rejected' : 'approved';
                      await api.post(`/reviews/${r.id}/${next === 'approved' ? 'approve' : 'reject'}/`);
                      setMsg(`Review #${r.id} ${next === 'approved' ? 'published' : 'hidden'}.`);
                      onRefresh();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                  >
                    {r.status === 'approved' ? 'Hide' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm('Delete this review?')) return;
                      await api.delete(`/reviews/${r.id}/`);
                      setMsg(`Review #${r.id} deleted.`);
                      onRefresh();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal?.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const roleLabel = modal.source === 'admin' ? 'Admin-added' : 'Verified User';
              if (modal.editingId) {
                await api.patch(`/reviews/${modal.editingId}/`, {
                  reviewer_name: modal.reviewer_name,
                  reviewer_role: roleLabel,
                  rating: modal.rating,
                  title: modal.title,
                  comment: modal.comment,
                  status: modal.status,
                });
                setMsg('Review updated.');
              } else {
                await api.post('/reviews/', {
                  [modal.kind === 'boarding_school' ? 'boarding_school' : 'college']: Number(modal.instId),
                  reviewer_name: modal.reviewer_name,
                  reviewer_role: roleLabel,
                  rating: modal.rating,
                  title: modal.title,
                  comment: modal.comment,
                  status: modal.status,
                });
                setMsg('Review added.');
              }
              setModal(null);
              onRefresh();
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">{modal.editingId ? 'Edit Review' : 'Add Review'}</h3>
            {!modal.editingId && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Type</label>
                  <select value={modal.kind} onChange={(e) => setModal({ ...modal, kind: e.target.value as 'college' | 'boarding_school', instId: '' })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5">
                    <option value="college">College</option>
                    <option value="boarding_school">Boarding School</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Institution</label>
                  <select required value={modal.instId} onChange={(e) => setModal({ ...modal, instId: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5">
                    <option value="">Select...</option>
                    {institutions.filter((i) => i.kind === modal.kind).map((i) => (
                      <option key={i.id} value={i.id}>{i.name} ({i.city})</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reviewer Name</label>
                <input required value={modal.reviewer_name} onChange={(e) => setModal({ ...modal, reviewer_name: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Rating (1–5)</label>
                <select value={modal.rating} onChange={(e) => setModal({ ...modal, rating: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select value={modal.status} onChange={(e) => setModal({ ...modal, status: e.target.value as 'approved' | 'rejected' })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5">
                  <option value="approved">Published</option>
                  <option value="rejected">Hidden</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Source</label>
                <select value={modal.source} onChange={(e) => setModal({ ...modal, source: e.target.value as 'admin' | 'user' })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5">
                  <option value="admin">Admin-added</option>
                  <option value="user">User submitted</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Title</label>
              <input value={modal.title} onChange={(e) => setModal({ ...modal, title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Review Text</label>
              <textarea required rows={3} value={modal.comment} onChange={(e) => setModal({ ...modal, comment: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-1.5 rounded-lg border border-slate-200 font-semibold cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#0f1e3d] text-white font-bold cursor-pointer">Save Review</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
