'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api, startImpersonationHandoff } from '@/lib/api';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';
import { DataActionsBar } from '@/components/DataActionsBar';

/* ------------------------------------------------------------------ */
/* 1. WATERMARK STUDIO & BATCH ENGINE (ADMISSIONQUEST DEFAULT ONLY)    */
/* ------------------------------------------------------------------ */
export const WatermarkStudioAdmin: React.FC = () => {
  const [cfg, setCfg] = useState({
    enabled: true,
    text: 'ADMISSIONQUEST',
    style: 'diagonal',
    color: 'white',
    opacity: 60,
    size: 70,
  });
  const [target, setTarget] = useState<'all' | 'filter' | 'pick' | 'first_n'>('all');
  const [limit, setLimit] = useState(100);
  const [instList, setInstList] = useState<any[]>([]);
  const [instQuery, setInstQuery] = useState('');
  const [instCategory, setInstCategory] = useState('');
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [samples, setSamples] = useState<any[]>([]);
  const [batchResult, setBatchResult] = useState<any>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/sections/watermark-settings/').then((r) => {
      if (r.data) setCfg((prev) => ({ ...prev, ...r.data }));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const p = new URLSearchParams({ page_size: '60' });
        if (instQuery.trim()) p.set('search', instQuery.trim());
        if (instCategory && instCategory !== 'boarding_school') p.set('section', instCategory);
        const [cRes, bRes] = await Promise.all([
          instCategory === 'boarding_school' ? Promise.resolve({ data: { results: [] } }) : api.get(`/colleges/?${p.toString()}`),
          instCategory && instCategory !== 'boarding_school' ? Promise.resolve({ data: { results: [] } }) : api.get(`/boarding-schools/?page_size=40${instQuery.trim() ? `&search=${encodeURIComponent(instQuery.trim())}` : ''}`),
        ]);
        const cols = (cRes.data?.results || []).map((x: any) => ({ ...x, _kind: 'College' }));
        const schs = (bRes.data?.results || []).map((x: any) => ({ ...x, _kind: 'Boarding School' }));
        setInstList([...cols, ...schs]);
      } catch {}
    }, 250);
    return () => clearTimeout(t);
  }, [instQuery, instCategory]);

  const saveStandard = async () => {
    await api.patch('/sections/watermark-settings/', cfg);
    setMsg('Saved Platform Standard Watermark (ADMISSIONQUEST · Diagonal · White · 60% Opacity · 70% Size).');
  };

  const runBatch = async (action: 'preview' | 'apply' | 'rollback') => {
    const res = await api.post('/sections/watermark-batch/', { action, target, limit });
    if (action === 'preview') setSamples(res.data?.samples || []);
    else {
      setBatchResult(res.data);
      setMsg(action === 'apply' ? 'Watermark batch applied across target institutions.' : 'Watermark batch rolled back to originals.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Watermark Studio &amp; Batch Engine</h2>
            <p className="text-xs text-slate-500">Default AdmissionQuest watermark overlay across institution photos (non-destructive archival).</p>
          </div>
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">{msg}</span>}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Platform Standard */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-4">
            <div>
              <h3 className="text-xs font-bold text-slate-900">Platform Standard Watermark</h3>
              <p className="text-[11px] text-slate-500">Single platform standard: Diagonal, White, 60% Opacity, 70% Size.</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} />
              Apply AdmissionQuest watermark
            </label>

            {/* Live Diagonal Preview Box */}
            <div className="relative h-36 rounded-xl overflow-hidden bg-gradient-to-br from-[#081b44] via-[#12377d] to-[#0d6e8a] flex items-center justify-center border border-slate-200 select-none">
              <span
                className="font-extrabold tracking-[0.22em] uppercase pointer-events-none"
                style={{
                  color: cfg.color === 'white' ? '#ffffff' : '#e2e8f0',
                  opacity: cfg.opacity / 100,
                  fontSize: `${Math.max(14, Math.round((cfg.size / 100) * 28))}px`,
                  transform: cfg.style === 'diagonal' ? 'rotate(-24deg)' : 'none',
                }}
              >
                {cfg.text || 'ADMISSIONQUEST'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Watermark Text</label>
                <input
                  value={cfg.text}
                  onChange={(e) => setCfg({ ...cfg, text: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Style &amp; Color</label>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  Diagonal · White
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Opacity ({cfg.opacity}%)</label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={cfg.opacity}
                  onChange={(e) => setCfg({ ...cfg, opacity: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Size ({cfg.size}%)</label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={cfg.size}
                  onChange={(e) => setCfg({ ...cfg, size: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>

            <button type="button" onClick={saveStandard} className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
              Save as Platform Standard
            </button>
          </div>

          {/* Right: Target Institutions & Batch Queue */}
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-900">1. Select Target Institutions</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  ['all', 'All Institutions'],
                  ['filter', 'By Filter'],
                  ['pick', 'Pick List'],
                  ['first_n', 'First N'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTarget(id as any)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      target === id ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {(target === 'pick' || target === 'filter') && (
                <div className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50">
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={instQuery}
                      onChange={(e) => setInstQuery(e.target.value)}
                      placeholder="Search colleges & boarding schools..."
                      className="flex-1 min-w-[160px] bg-white border border-slate-300 rounded px-2.5 py-1 text-xs"
                    />
                    <select
                      value={instCategory}
                      onChange={(e) => setInstCategory(e.target.value)}
                      className="bg-white border border-slate-300 rounded px-2.5 py-1 text-xs"
                    >
                      <option value="">All Categories</option>
                      <option value="engineering">Engineering</option>
                      <option value="management">Management</option>
                      <option value="boarding_school">Boarding School</option>
                    </select>
                  </div>
                  <div className="max-h-40 overflow-y-auto bg-white border border-slate-200 rounded divide-y divide-slate-100">
                    {instList.map((inst) => {
                      const checked = pickedIds.includes(inst.id);
                      return (
                        <label key={`${inst._kind}-${inst.id}`} className="flex items-center justify-between px-2.5 py-1.5 text-xs hover:bg-slate-50 cursor-pointer">
                          <span className="flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setPickedIds((prev) => (e.target.checked ? [...prev, inst.id] : prev.filter((x) => x !== inst.id)))
                              }
                            />
                            <span className="font-medium text-slate-800 truncate">{inst.name}</span>
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0 ml-2">{inst._kind} · {inst.city}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="text-[10px] text-slate-500">Showing {instList.length} institutions · Selected: {pickedIds.length}</div>
                </div>
              )}
              {target === 'first_n' && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Number of Institutions</label>
                  <input type="number" value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="w-32 border border-slate-300 rounded px-2.5 py-1 text-xs" />
                </div>
              )}
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <span className="text-[11px] text-amber-900 font-medium">Preview watermark overlay before running full batch</span>
                <button type="button" onClick={() => runBatch('preview')} className="px-2.5 py-1 rounded bg-white border border-slate-300 text-xs font-semibold text-blue-700 cursor-pointer">
                  Preview 3 Samples →
                </button>
              </div>
              {samples.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {samples.map((s) => (
                    <div key={s.id} className="relative h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
                      <img src={s.url} alt={s.institution} className="w-full h-full object-cover opacity-80" />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="text-[9px] font-extrabold text-white/60 -rotate-12 tracking-widest">{cfg.text}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">2. Background Execution Queue</h3>
                  <p className="text-[11px] text-slate-500">Originals never overwritten · Zero duplicates · 1-click rollback.</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => runBatch('rollback')} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer">
                    Rollback
                  </button>
                  <button type="button" onClick={() => runBatch('apply')} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                    Start Batch Job
                  </button>
                </div>
              </div>
              {batchResult && (
                <div className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-700">
                  Last run: <b>{batchResult.action}</b> · {batchResult.affected_institutions} institutions · {batchResult.affected_photos} photos
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 2. PHOTO QUEUE & WATERMARK MODERATION                               */
/* ------------------------------------------------------------------ */
export const PhotoQueueAdmin: React.FC = () => {
  const [photos, setPhotos] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [institutions, setInstitutions] = useState<{ key: string; name: string; category: string }[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [idx, setIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'grid' | 'focus'>('grid');
  const [search, setSearch] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (search.trim()) p.set('search', search.trim());
      if (institutionFilter) p.set('institution_id', institutionFilter);
      if (sectionFilter) p.set('category', sectionFilter);
      if (stateFilter) p.set('state', stateFilter);
      if (cityFilter) p.set('city', cityFilter);
      if (kindFilter) p.set('kind', kindFilter);
      p.set('page', String(page));
      p.set('page_size', '60');
      const res = await api.get(`/sections/photo-queue/?${p.toString()}`);
      setPhotos(res.data?.results || []);
      setTotalCount(res.data?.count ?? (res.data?.results || []).length);
      setTotalPages(res.data?.total_pages ?? 1);
      if (Array.isArray(res.data?.institutions)) setInstitutions(res.data.institutions);
      if (Array.isArray(res.data?.states)) setStates(res.data.states);
      if (Array.isArray(res.data?.cities)) setCities(res.data.cities);
      setIdx(0);
    } catch {}
  }, [search, institutionFilter, sectionFilter, stateFilter, cityFilter, kindFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const act = useCallback(async (action: 'approve' | 'reject') => {
    const cur = photos[idx];
    if (!cur) return;
    await api.post('/sections/photo-queue/', { id: cur.id, action });
    setMsg(`Photo (${cur.institution_name}) ${action === 'approve' ? 'approved' : 'rejected & removed'}.`);
    if (action === 'reject') {
      setPhotos((p) => p.filter((x) => x.id !== cur.id));
      setTotalCount((c) => Math.max(0, c - 1));
    } else {
      setIdx((i) => Math.min(photos.length - 1, i + 1));
    }
  }, [photos, idx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'a') act('approve');
      if (k === 'r') act('reject');
      if (k === 'n' || e.key === 'ArrowRight') setIdx((i) => Math.min(Math.max(0, photos.length - 1), i + 1));
      if (k === 'p' || e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, photos.length]);

  const cur = photos[idx];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Photo Queue &amp; Watermark Moderation ({totalCount})</h2>
          <p className="text-xs text-slate-500">Keyboard shortcuts: <b>A</b> Approve · <b>R</b> Reject · <b>N</b>/→ Next · <b>P</b>/← Previous</p>
        </div>
        {msg && <span className="text-xs px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">{msg}</span>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search institution..."
          className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white"
        />
        <select value={institutionFilter} onChange={(e) => { setInstitutionFilter(e.target.value); setPage(1); }} className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white">
          <option value="">All Institutions ({institutions.length})</option>
          {institutions.map((inst) => (
            <option key={inst.key} value={inst.key}>{inst.name} ({inst.category})</option>
          ))}
        </select>
        <select value={sectionFilter} onChange={(e) => { setSectionFilter(e.target.value); setPage(1); }} className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white">
          <option value="">All Categories</option>
          <option value="engineering">Engineering</option>
          <option value="management">Management</option>
          <option value="boarding_school">Boarding School</option>
        </select>
        <select value={stateFilter} onChange={(e) => { setStateFilter(e.target.value); setPage(1); }} className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white">
          <option value="">All States</option>
          {states.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
        <select value={cityFilter} onChange={(e) => { setCityFilter(e.target.value); setPage(1); }} className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white">
          <option value="">All Cities</option>
          {cities.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
        </select>
        <select value={kindFilter} onChange={(e) => { setKindFilter(e.target.value); setPage(1); }} className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white">
          <option value="">All Image Types</option>
          <option value="gallery">Gallery</option>
          <option value="cover">Cover</option>
          <option value="logo">Logo</option>
        </select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          <button type="button" onClick={() => setViewMode('grid')} className={`px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${viewMode === 'grid' ? 'bg-[#0f1e3d] text-white' : 'bg-white border border-slate-300 text-slate-700'}`}>
            All Photos Grid
          </button>
          <button type="button" onClick={() => setViewMode('focus')} className={`px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${viewMode === 'focus' ? 'bg-[#0f1e3d] text-white' : 'bg-white border border-slate-300 text-slate-700'}`}>
            Single Focus
          </button>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-2.5 py-1 rounded border border-slate-300 disabled:opacity-40 cursor-pointer">← Prev Page</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-2.5 py-1 rounded border border-slate-300 disabled:opacity-40 cursor-pointer">Next Page →</button>
        </div>
      </div>
      {photos.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">No photos in moderation queue matching this filter.</div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {photos.map((p) => (
            <div key={p.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col">
              <div className="relative h-44 bg-slate-950 flex items-center justify-center overflow-hidden">
                <img src={p.url} alt={p.institution_name} className="w-full h-full object-cover" />
                <span className="absolute text-xs font-extrabold text-white/60 -rotate-12 tracking-widest pointer-events-none">ADMISSIONQUEST</span>
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] uppercase font-semibold">{p.kind}</span>
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900 line-clamp-1">{p.institution_name}</div>
                  <div className="text-[10px] text-slate-500 capitalize">{(p.sections || []).join(', ') || 'college'}{p.city ? ` · ${p.city}` : ''}{p.state ? `, ${p.state}` : ''}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.post('/sections/photo-queue/', { id: p.id, action: 'approve' });
                      setMsg(`Approved photo for ${p.institution_name}.`);
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    ✓ Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.post('/sections/photo-queue/', { id: p.id, action: 'reject' });
                      setPhotos((prev) => prev.filter((x) => x.id !== p.id));
                      setTotalCount((c) => Math.max(0, c - 1));
                      setMsg(`Removed photo for ${p.institution_name}.`);
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    ✕ Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : !cur ? (
        <div className="py-12 text-center text-xs text-slate-400">No photos in moderation queue.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          <div className="md:col-span-2 relative rounded-xl overflow-hidden border border-slate-200 bg-slate-950 h-72 flex items-center justify-center">
            <img src={cur.url} alt={cur.institution_name} className="max-h-full max-w-full object-contain" />
            <span className="absolute text-lg font-extrabold text-white/50 -rotate-12 tracking-widest pointer-events-none">ADMISSIONQUEST</span>
          </div>
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="text-xs font-bold text-slate-900">{cur.institution_name}</div>
            <div className="text-[11px] text-slate-500 capitalize">Kind: {cur.kind} · Item {idx + 1} of {photos.length}</div>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => act('approve')} className="py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                ✓ Approve Photo (A)
              </button>
              <button type="button" onClick={() => act('reject')} className="py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">
                ✕ Reject &amp; Remove (R)
              </button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setIdx((i) => Math.max(0, i - 1))} className="flex-1 py-1.5 rounded border border-slate-300 text-xs">← Prev</button>
                <button type="button" onClick={() => setIdx((i) => Math.min(photos.length - 1, i + 1))} className="flex-1 py-1.5 rounded border border-slate-300 text-xs">Next →</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 3. OWNERS & USERS DIRECTORY                                         */
/* ------------------------------------------------------------------ */
export const OwnersUsersAdmin: React.FC<{ mode: 'owners' | 'users' }> = ({ mode }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const ep = mode === 'owners' ? '/auth/owners/' : '/auth/users/';
      const res = await api.get(ep);
      setRows(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {}
  }, [mode]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    const txt = `${r.organization_name || r.name || r.username || ''} ${r.email || r.user_email || ''}`.toLowerCase();
    if (q && !txt.includes(q)) return false;
    if (mode === 'users' && roleFilter !== 'all') {
      const role = String(r.role || r.profile?.role || '').toLowerCase();
      if (role !== roleFilter) return false;
    }
    return true;
  });

  const handleAction = async (id: number, action: 'suspend' | 'signout' | 'delete') => {
    if (action === 'delete') {
      if (!window.confirm('Delete this record?')) return;
      await api.delete(mode === 'owners' ? `/auth/owners/${id}/` : `/auth/users/${id}/`);
      setMsg('Record deleted.');
    } else if (action === 'suspend') {
      await api.patch(mode === 'owners' ? `/auth/owners/${id}/` : `/auth/users/${id}/`, { is_active: false, status: 'suspended' });
      setMsg('Account suspended.');
    } else {
      setMsg('Sign-out signal dispatched.');
    }
    load();
  };

  const handleImpersonate = async (r: any) => {
    try {
      const payload = mode === 'owners' ? { owner_id: r.id } : { user_id: r.id };
      const res = await api.post('/auth/impersonate/', payload);
      startImpersonationHandoff(res.data);
      const role = String(res.data?.user?.role || (mode === 'owners' ? 'owner' : 'student')).toLowerCase();
      const targetUrl = role === 'owner' ? '/owner/dashboard?impersonate=1' : '/account?impersonate=1';
      window.open(targetUrl, '_blank', 'noopener');
      setMsg(`Opened silent preview for ${r.email || r.user_email || r.username} in a new tab.`);
    } catch (err: any) {
      setMsg(err?.response?.data?.error || 'Could not start impersonation.');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {mode === 'owners' ? `Institution Owner Records (${filtered.length})` : `Users, Students & Owners (${filtered.length})`}
          </h2>
          <p className="text-xs text-slate-500">Search, filter, suspend, or manage portal accounts.</p>
        </div>
        {msg && <span className="text-xs px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">{msg}</span>}
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email..."
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64"
        />
        {mode === 'users' && (
          <div className="flex gap-1.5">
            {[
              ['all', 'All Accounts'],
              ['student', 'Students Only'],
              ['owner', 'Owners Only'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRoleFilter(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  roleFilter === id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">{mode === 'owners' ? 'Organization' : 'Role'}</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 font-semibold text-slate-900">{r.organization_name || r.first_name || r.username}</td>
                <td className="px-3 py-2 text-slate-600">{r.email || r.user_email}</td>
                <td className="px-3 py-2">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold capitalize">
                    {mode === 'owners' ? (r.designation || 'Owner') : (r.role || r.profile?.role || 'student')}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                    {r.status || (r.is_active !== false ? 'active' : 'suspended')}
                  </span>
                </td>
                <td className="px-3 py-2 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleImpersonate(r)}
                    className="px-2.5 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold cursor-pointer"
                    title="View portal silently in a new tab without affecting your Super Admin session"
                  >
                    👁 View as {mode === 'owners' ? 'Owner' : (String(r.role || r.profile?.role || '').toLowerCase() === 'owner' ? 'Owner' : 'Student')}
                  </button>
                  <button type="button" onClick={() => handleAction(r.id, 'suspend')} className="px-2 py-1 rounded border border-slate-300 text-[11px] cursor-pointer">Suspend</button>
                  <button type="button" onClick={() => handleAction(r.id, 'delete')} className="px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[11px] cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 4. ALL-SECTIONS LEADS SEGREGATION & TEAM CRM                        */
/* ------------------------------------------------------------------ */
export const LeadsSegregationAdmin: React.FC = () => {
  const [leads, setLeads] = useState<any[]>([]);
  const [filterTab, setFilterTab] = useState<'all' | 'free_counselling' | 'profiles' | 'contacted' | 'converted'>('all');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/leads/?page_size=200');
      setLeads(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateLead = async (id: number, patch: Record<string, any>) => {
    await api.patch(`/leads/${id}/`, patch);
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setMsg(`Updated lead #${id}.`);
  };

  const deleteLead = async (id: number) => {
    if (!window.confirm('Delete this lead record?')) return;
    await api.delete(`/leads/${id}/`);
    setLeads((prev) => prev.filter((l) => l.id !== id));
  };

  const filtered = leads.filter((l) => {
    const src = String(l.source || '').toLowerCase();
    const stg = String(l.stage || 'new').toLowerCase();
    if (filterTab === 'free_counselling' && !src.includes('counselling') && !src.includes('website')) return false;
    if (filterTab === 'profiles' && !l.college && !l.boarding_school) return false;
    if (filterTab === 'contacted' && stg !== 'contacted' && stg !== 'callback_scheduled') return false;
    if (filterTab === 'converted' && stg !== 'converted' && stg !== 'enrolled') return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${l.name} ${l.phone} ${l.email} ${l.stream_interest} ${l.assigned_to || ''}`.toLowerCase().includes(q);
    }
    return true;
  });

  const totalCount = leads.length;
  const freeCount = leads.filter((l) => !l.college && !l.boarding_school).length;
  const pendingCount = leads.filter((l) => (l.stage || 'new') === 'new').length;
  const contactedCount = leads.filter((l) => ['contacted', 'callback_scheduled', 'counselled'].includes(l.stage)).length;
  const convertedCount = leads.filter((l) => ['converted', 'enrolled'].includes(l.stage)).length;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Student Enquiries, Leads Segregation &amp; Team CRM</h2>
            <p className="text-xs text-slate-500">All leads from Free Counselling, College Profiles &amp; Boarding School Profiles — segregate contacted vs successfully got leads.</p>
          </div>
          <div className="flex items-center gap-2">
            {msg && <span className="text-xs px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
            <DataActionsBar rows={filtered} filename="admissionquest_all_leads" title="All Leads CRM" onRefresh={load} />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Total Leads', totalCount, 'text-slate-900'],
            ['Free Counselling', freeCount, 'text-blue-700'],
            ['Pending Callback', pendingCount, 'text-amber-700'],
            ['Contacted / Counselled', contactedCount, 'text-indigo-700'],
            ['Successfully Got Lead', convertedCount, 'text-emerald-700'],
          ].map(([label, val, cls]) => (
            <div key={String(label)} className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
              <div className="text-[11px] font-medium text-slate-500">{label}</div>
              <div className={`text-xl font-bold mt-0.5 tabular-nums ${cls}`}>{val}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              ['all', `All Enquiries (${totalCount})`],
              ['free_counselling', `Free Counselling (${freeCount})`],
              ['profiles', 'Institution Profiles'],
              ['contacted', `Contacted (${contactedCount})`],
              ['converted', `Successfully Got Lead (${convertedCount})`],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilterTab(id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  filterTab === id ? 'bg-[#0f1e3d] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, phone, interest, assignee..."
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64"
          />
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Student &amp; Contact</th>
                <th className="px-3 py-2">Source / Interest</th>
                <th className="px-3 py-2">Stage (Segregation)</th>
                <th className="px-3 py-2">Assigned Team</th>
                <th className="px-3 py-2">Team Notes</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-400">No leads match this filter.</td></tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <div className="font-semibold text-slate-900">{l.name}</div>
                      <div className="text-[11px] text-slate-600">{l.phone} {l.email ? `· ${l.email}` : ''}</div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-slate-800 font-medium">{l.stream_interest || '—'}</div>
                      <div className="text-[10px] text-slate-500">{l.college_name || l.source || 'Website'}</div>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={l.stage || 'new'}
                        onChange={(e) => updateLead(l.id, { stage: e.target.value })}
                        className="border border-slate-300 rounded px-2 py-1 text-xs bg-white font-medium"
                      >
                        <option value="new">New (Pending)</option>
                        <option value="contacted">Contacted</option>
                        <option value="callback_scheduled">Callback Scheduled</option>
                        <option value="counselled">Counselled</option>
                        <option value="converted">Successfully Got Lead ✓</option>
                        <option value="enrolled">Enrolled ✓</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        defaultValue={l.assigned_to || ''}
                        onBlur={(e) => {
                          if (e.target.value !== (l.assigned_to || '')) updateLead(l.id, { assigned_to: e.target.value });
                        }}
                        placeholder="Assign counsellor..."
                        className="w-32 border border-slate-200 rounded px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        defaultValue={l.notes || ''}
                        onBlur={(e) => {
                          if (e.target.value !== (l.notes || '')) updateLead(l.id, { notes: e.target.value });
                        }}
                        placeholder="Add note..."
                        className="w-40 border border-slate-200 rounded px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button type="button" onClick={() => deleteLead(l.id)} className="text-rose-600 hover:underline text-xs">Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 5. SUPPORT TICKETS                                                  */
/* ------------------------------------------------------------------ */
export const SupportTicketsAdmin: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/auth/tickets/');
      setTickets(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = tickets.filter((t) => {
    if (statusFilter === 'pending' && t.status !== 'open') return false;
    if (statusFilter === 'unsolved' && t.status !== 'in_progress') return false;
    if (statusFilter === 'solved' && t.status !== 'resolved' && t.status !== 'closed') return false;
    if (search.trim()) {
      return `${t.id} ${t.subject} ${t.message} ${t.user_email || ''} ${t.role || ''}`.toLowerCase().includes(search.toLowerCase());
    }
    return true;
  });

  const pendingCnt = tickets.filter((t) => t.status === 'open').length;
  const unsolvedCnt = tickets.filter((t) => t.status === 'in_progress').length;
  const solvedCnt = tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">Support Tickets &amp; Owner Enquiries ({filtered.length})</h2>
        <p className="text-xs text-slate-500">Segregate and resolve Owner &amp; Student enquiries cleanly (Pending, Unsolved, Solved).</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by ticket ID, subject, owner email..." className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs flex-1 min-w-[220px]" />
        <div className="flex flex-wrap gap-1.5">
          {[
            ['all', `All (${tickets.length})`],
            ['pending', `Pending (${pendingCnt})`],
            ['unsolved', `Unsolved (${unsolvedCnt})`],
            ['solved', `Solved (${solvedCnt})`],
          ].map(([id, label]) => (
            <button key={id} type="button" onClick={() => setStatusFilter(id)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${statusFilter === id ? 'bg-[#0f1e3d] text-white' : 'bg-slate-100 text-slate-700'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">No support tickets found.</div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((t) => (
            <div key={t.id} className="border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-900">#{t.id} · {t.subject}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">{t.message}</div>
              </div>
              <select
                value={t.status}
                onChange={async (e) => {
                  await api.patch(`/auth/tickets/${t.id}/`, { status: e.target.value });
                  load();
                }}
                className="border border-slate-300 rounded px-2.5 py-1 text-xs bg-white"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 6. BROADCAST MESSAGES                                               */
/* ------------------------------------------------------------------ */
export const BroadcastMessagesAdmin: React.FC = () => {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState({ audience: 'owners', title: '', message: '' });
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/auth/broadcasts/');
      setList(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/auth/broadcasts/', form);
    setForm({ audience: 'owners', title: '', message: '' });
    setMsg('Broadcast notice dispatched to notification bells!');
    load();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <form onSubmit={send} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Compose Broadcast Notice</h2>
          <p className="text-xs text-slate-500">Send platform alerts or policy updates directly to owners&apos; and students&apos; notification bells.</p>
        </div>
        {msg && <div className="text-xs px-3 py-1.5 rounded bg-emerald-50 text-emerald-700 font-semibold">{msg}</div>}
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Target Audience</label>
          <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
            <option value="owners">All Institution Owners</option>
            <option value="students">All Students &amp; Parents</option>
            <option value="all">All Registered Users</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Notice Title</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Important: Fee & Admission Update" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Notification Message</label>
          <textarea required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Detailed announcement content..." className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
          Dispatch Broadcast Notice
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Broadcast History ({list.length})</h3>
        {list.length === 0 ? (
          <p className="text-xs text-slate-400">No broadcast notices sent yet.</p>
        ) : (
          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {list.map((b) => (
              <div key={b.id} className="border border-slate-200 rounded-lg p-3 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-900">{b.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 uppercase">{b.audience}</span>
                </div>
                <p className="text-[11px] text-slate-600">{b.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 7. SECURITY & ACCOUNT CENTER (PASSWORD, EMAIL, SESSIONS, TOGGLES)   */
/* ------------------------------------------------------------------ */
export const SecurityAccountAdmin: React.FC = () => {
  const [sec, setSec] = useState<any>({
    email: '',
    require_captcha_login: true,
    require_email_otp_login: false,
    login_alert_email: false,
    sessions: [],
  });
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/auth/security-account/');
      setSec(res.data);
      setNewEmail(res.data?.email || '');
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSetting = async (field: string, val: boolean) => {
    const res = await api.patch('/auth/security-account/', { [field]: val });
    setSec((s: any) => ({ ...s, ...res.data }));
    setMsg('Security preference saved.');
  };

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (pwForm.new_password !== pwForm.confirm_password) {
      setErr('New passwords do not match.');
      return;
    }
    try {
      await api.post('/auth/change-password/', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      setCaptchaCode('');
      setMsg('Password updated cleanly.');
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update password.');
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/auth/change-email/', { new_email: newEmail });
      setMsg('Admin email updated.');
      load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update email.');
    }
  };

  const handleSignOutAll = async () => {
    await api.post('/auth/sign-out-everywhere/');
    setMsg('Signed out all active browser sessions.');
    load();
  };

  return (
    <div className="space-y-4">
      {(msg || err) && (
        <div className={`p-3 rounded-xl text-xs font-semibold border ${err ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
          {err || msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={handleChangePw} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Change Password</h3>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Password</label>
            <input type="password" required value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Password (min 8 chars)</label>
            <input type="password" required value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Confirm New Password</label>
            <input type="password" required value={pwForm.confirm_password} onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div className="bg-slate-900 rounded-xl p-3">
            <ImageCaptchaField token={captchaToken} code={captchaCode} onTokenChange={setCaptchaToken} onCodeChange={setCaptchaCode} />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
            Change Password
          </button>
        </form>

        <form onSubmit={handleChangeEmail} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
          <h3 className="text-sm font-bold text-slate-900">Change E-mail</h3>
          <p className="text-xs text-slate-500">Current e-mail: <b>{sec.email || '—'}</b></p>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Email Address</label>
            <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
            Save New Email
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Sign-in Protection</h3>
          {[
            ['require_captcha_login', 'Image code (captcha)', 'Require security image code to sign in and change password.'],
            ['require_email_otp_login', 'E-mail code at sign-in', 'Ask for a one-time email OTP code via Brevo after password.'],
            ['login_alert_email', 'Sign-in notification emails', 'Send email alerts whenever a new Super Admin login occurs.'],
          ].map(([key, title, desc]) => {
            const on = Boolean(sec[key]);
            return (
              <div key={key} className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
                <div>
                  <div className="text-xs font-semibold text-slate-900">{title}</div>
                  <div className="text-[11px] text-slate-500">{desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSetting(key, !on)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    on ? 'bg-rose-50 border border-rose-200 text-rose-700' : 'bg-blue-600 text-white'
                  }`}
                >
                  {on ? 'Turn off' : 'Turn on'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Signed-in Browsers ({(sec.sessions || []).length})</h3>
            <button type="button" onClick={handleSignOutAll} className="px-3 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer">
              Sign out everywhere
            </button>
          </div>
          {(sec.sessions || []).length === 0 ? (
            <p className="text-xs text-slate-400">No active browser sessions recorded yet (sessions record automatically on sign-in).</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {(sec.sessions || []).map((s: any, i: number) => (
                <div key={s.id} className="border border-slate-200 rounded-lg p-2.5 text-[11px] flex justify-between gap-2">
                  <div className="truncate">
                    <div className="font-medium text-slate-800 truncate">{s.user_agent || 'Browser Session'}</div>
                    <div className="text-slate-500">IP {s.ip_address || '—'} · Last active {new Date(s.last_active).toLocaleString('en-IN')}</div>
                  </div>
                  {i === 0 && <span className="px-2 py-0.5 h-fit rounded bg-emerald-50 text-emerald-700 font-semibold shrink-0">This browser</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 8. TOP INSTITUTIONS & CURATED LISTS MANAGER                         */
/* ------------------------------------------------------------------ */
export const TopListsCuratedAdmin: React.FC = () => {
  const [lists, setLists] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({
    title: '',
    slug: '',
    category: 'engineering',
    city: 'India',
    description: '',
    institutions: [] as any[],
  });
  const [instSearch, setInstSearch] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/sections/top-lists/');
      setLists(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const q = instSearch.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const [cRes, bRes] = await Promise.all([
          api.get(`/colleges/?search=${encodeURIComponent(q)}&page_size=8`).catch(() => ({ data: { results: [] } })),
          api.get(`/boarding-schools/?search=${encodeURIComponent(q)}&page_size=8`).catch(() => ({ data: { results: [] } })),
        ]);
        const cRows = (cRes.data?.results || []).map((c: any) => ({
          id: c.id,
          kind: 'college',
          name: c.name,
          slug: c.slug,
          city: c.city || '',
          state: c.state || '',
          rating: c.rating || 4.5,
          fee_display: c.highest_package_lpa ? `₹${c.highest_package_lpa} LPA` : (c.ownership || 'Private'),
        }));
        const bRows = (bRes.data?.results || []).map((s: any) => ({
          id: s.id,
          kind: 'boarding_school',
          name: s.name,
          slug: s.slug,
          city: s.city || '',
          state: s.state || '',
          rating: s.rating || 4.5,
          fee_display: s.annual_fee_min_inr ? `₹${Number(s.annual_fee_min_inr).toLocaleString('en-IN')}/yr` : 'Residential',
        }));
        setSearchResults([...bRows, ...cRows]);
      } catch {}
    }, 250);
    return () => clearTimeout(timer);
  }, [instSearch]);

  const openNew = (preset?: Partial<typeof form>) => {
    setEditing({ id: null });
    setForm({
      title: preset?.title || '',
      slug: preset?.slug || '',
      category: preset?.category || 'engineering',
      city: preset?.city || 'India',
      description: preset?.description || '',
      institutions: preset?.institutions || [],
    });
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      title: item.title || '',
      slug: item.slug || '',
      category: item.category || 'engineering',
      city: item.city || 'India',
      description: item.description || '',
      institutions: Array.isArray(item.institutions) ? item.institutions : [],
    });
  };

  const saveList = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      slug: form.slug.trim() || form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      seo_title: `${form.title} | AdmissionQuest`,
      seo_description: form.description,
      is_active: true,
    };
    if (editing?.id) {
      await api.patch(`/sections/top-lists/${editing.id}/`, payload);
      setMsg(`Updated "${form.title}".`);
    } else {
      await api.post('/sections/top-lists/', payload);
      setMsg(`Created "${form.title}".`);
    }
    setEditing(null);
    load();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Top Schools &amp; Curated Lists Manager ({lists.length})</h2>
          <p className="text-xs text-slate-500">Create, search, customize, and edit curated Top 20 / Top 10 / Low-Fee ranking lists shown on /top-schools.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
          <a href="/top-schools" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">
            View Public /top-schools ↗
          </a>
          <button
            type="button"
            onClick={() => openNew({
              title: 'Top 20 Low Fees Colleges & Schools in India 2027-28',
              category: 'engineering',
              city: 'India',
              description: 'Affordable, high-ROI colleges and boarding schools across India with transparent annual fee structures.',
            })}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
          >
            + Add Low Fees List
          </button>
          <button type="button" onClick={() => openNew()} className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">
            + Create Custom List
          </button>
        </div>
      </div>

      {editing && (
        <form onSubmit={saveList} className="border-2 border-indigo-200 bg-indigo-50/40 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
            <h3 className="text-sm font-bold text-slate-900">{editing.id ? `Edit List: ${form.title}` : 'Create New Curated Top List'}</h3>
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-1 rounded border border-slate-300 bg-white text-xs cursor-pointer">Cancel</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="List Title (e.g. Top 20 Boarding Schools in India 2027-28)" className="bg-white border border-slate-300 rounded-lg px-3 py-2 md:col-span-2" />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-white border border-slate-300 rounded-lg px-3 py-2">
              <option value="engineering">Engineering</option>
              <option value="management">Management</option>
              <option value="boarding_school">Boarding School</option>
            </select>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City / Region (e.g. India, Dehradun)" className="bg-white border border-slate-300 rounded-lg px-3 py-2" />
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Editorial summary for this curated ranking list..." className="bg-white border border-slate-300 rounded-lg px-3 py-2 md:col-span-4" />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
            <div className="font-bold text-xs text-slate-800">Search &amp; Add Schools / Colleges ({form.institutions.length} Selected)</div>
            <input
              value={instSearch}
              onChange={(e) => setInstSearch(e.target.value)}
              placeholder="Type college or boarding school name to add..."
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
            {searchResults.length > 0 && (
              <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg divide-y">
                {searchResults.map((r) => (
                  <button
                    key={`${r.kind}-${r.id}`}
                    type="button"
                    onClick={() => {
                      if (!form.institutions.some((x) => x.slug === r.slug)) {
                        setForm({ ...form, institutions: [...form.institutions, r] });
                      }
                      setInstSearch('');
                      setSearchResults([]);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-blue-50 flex justify-between items-center text-xs cursor-pointer"
                  >
                    <span><b>{r.name}</b> ({r.city}, {r.state})</span>
                    <span className="text-[10px] text-blue-600 font-semibold">+ Add</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {form.institutions.map((inst, i) => (
                <span key={`${inst.slug}-${i}`} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-medium">
                  #{i + 1} {inst.name}
                  <button type="button" onClick={() => setForm({ ...form, institutions: form.institutions.filter((_, k) => k !== i) })} className="text-rose-600 font-bold cursor-pointer">×</button>
                </span>
              ))}
            </div>
          </div>

          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f1e3d] text-white text-xs font-semibold cursor-pointer">
            Save Curated List
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {lists.map((item, idx) => (
          <div key={item.id} className="border border-slate-200 rounded-xl p-4 space-y-2.5 flex flex-col justify-between bg-white hover:shadow-sm transition-shadow">
            <div>
              <div className="flex items-center justify-between text-[10px]">
                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold capitalize">
                  {item.city || 'India'} · {(item.category || 'engineering').replace('_', ' ')}
                </span>
                <span className="text-slate-400 font-semibold">#{idx + 1}</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-2 leading-snug">{item.title}</h3>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{item.description}</p>
              <div className="flex items-center gap-2 mt-2.5 text-[10px]">
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">Session: 2027-28</span>
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">
                  {Array.isArray(item.institutions) ? item.institutions.length : 0} Selected
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-xs">
              <a href={`/top-schools#${item.slug}`} target="_blank" rel="noreferrer" className="text-blue-600 font-semibold hover:underline text-[11px]">
                View Live →
              </a>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => openEdit(item)} className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer">
                  Edit List
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Delete "${item.title}"?`)) return;
                    await api.delete(`/sections/top-lists/${item.id}/`);
                    load();
                  }}
                  className="px-2.5 py-1 rounded bg-rose-50 border border-rose-200 text-rose-600 text-[11px] font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 9. ABOUT US, ADMISSIONS GUIDE & EDITORIAL PAGES CRUD                */
/* ------------------------------------------------------------------ */
const DEFAULT_ABOUT_CONFIG = {
  hero_badge: 'India’s Verified Higher-Ed & Boarding Discovery Platform',
  hero_title: 'Clarity Before You',
  hero_highlight: 'Choose Your Campus',
  hero_subtitle: 'AdmissionQuest connects students and families with verified Engineering Colleges, Management B-Schools, and Residential Boarding Schools using real fee structures, placement records, and transparent cutoffs.',
  story_eyebrow: 'WHY WE BUILT ADMISSIONQUEST',
  story_heading: 'Admissions decisions deserve verified data, not sales brochures.',
  story_p1: 'Choosing between thousands of engineering colleges, MBA/PGDM institutes, and residential boarding schools is one of a family’s biggest academic and financial decisions.',
  story_p2: 'AdmissionQuest brings audited fee breakdowns, entrance exam cutoffs, placement metrics, campus facilities, and direct admissions desks into a single neutral platform.',
  commitments_title: 'Our 3 Core Commitments',
  commitment_1_title: 'Transparent Fee Breakdown:',
  commitment_1_desc: 'Tuition, hostel, mess, and one-time admission fees shown clearly upfront.',
  commitment_2_title: 'Merit-Driven Discovery:',
  commitment_2_desc: 'Rankings and comparisons based on real outcomes, never hidden pay-to-rank.',
  commitment_3_title: 'Zero Spam Guarantee:',
  commitment_3_desc: 'Your contact details are never sold to third-party telemarketing brokers.',
  pillar_1_title: 'Verified Campus Profiles',
  pillar_1_desc: 'Structured academic, hostel, and placement data audited across every listed institution.',
  pillar_2_title: 'Side-by-Side Comparison',
  pillar_2_desc: 'Compare fees, cutoffs, packages, and facilities across multiple campuses in seconds.',
  pillar_3_title: '1-to-1 Free Counselling',
  pillar_3_desc: 'Objective guidance tailored to entrance scores, budgets, and career goals.',
  pillar_4_title: 'Direct Institution Connect',
  pillar_4_desc: 'Institutions claim and verify ownership via official email OTP and Super Admin review.',
};

export const EditorialPagesCrudAdmin: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [aboutCfgId, setAboutCfgId] = useState<number | null>(null);
  const [aboutCfg, setAboutCfg] = useState(DEFAULT_ABOUT_CONFIG);
  const [aboutMsg, setAboutMsg] = useState('');
  const [form, setForm] = useState({
    kind: 'guide',
    title: '',
    slug: '',
    summary: '',
    body: '',
    seo_title: '',
    seo_description: '',
    is_published: true,
  });
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/sections/editorial-content/');
      const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setRows(list.filter((x: any) => x.slug !== 'about-us-page-config'));
      const cfgRow = list.find((x: any) => x.slug === 'about-us-page-config');
      if (cfgRow) {
        setAboutCfgId(cfgRow.id);
        try {
          const parsed = JSON.parse(cfgRow.body || '{}');
          setAboutCfg({ ...DEFAULT_ABOUT_CONFIG, ...parsed });
        } catch {}
      }
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveAboutPage = async (e: React.FormEvent) => {
    e.preventDefault();
    setAboutMsg('');
    const payload = {
      kind: 'our_story',
      title: 'About Us Page Configuration',
      slug: 'about-us-page-config',
      summary: aboutCfg.hero_subtitle,
      body: JSON.stringify(aboutCfg),
      is_published: true,
    };
    if (aboutCfgId) {
      await api.patch(`/sections/editorial-content/${aboutCfgId}/`, payload);
    } else {
      const res = await api.post('/sections/editorial-content/', payload);
      setAboutCfgId(res.data?.id || null);
    }
    setAboutMsg('About Us page updated live on /about!');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      slug: form.slug.trim() || form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    };
    if (editingId) {
      await api.patch(`/sections/editorial-content/${editingId}/`, payload);
      setMsg('Updated editorial page!');
    } else {
      await api.post('/sections/editorial-content/', payload);
      setMsg('Created editorial page!');
    }
    setEditingId(null);
    setForm({ kind: 'guide', title: '', slug: '', summary: '', body: '', seo_title: '', seo_description: '', is_published: true });
    load();
  };

  return (
    <div className="space-y-4">
      {/* Live About Us Page Manipulator */}
      <form onSubmit={handleSaveAboutPage} className="bg-white border-2 border-indigo-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">About Us Page Editor (Live on /about)</h2>
            <p className="text-xs text-slate-500">Edit every headline, story paragraph, commitment, and pillar on /about. Metrics are pulled live from PostgreSQL.</p>
          </div>
          <div className="flex items-center gap-2">
            {aboutMsg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{aboutMsg}</span>}
            <button type="button" onClick={() => setAboutCfg(DEFAULT_ABOUT_CONFIG)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer">Reset Defaults</button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">Save About Us Page</button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Hero Badge</label><input value={aboutCfg.hero_badge} onChange={(e) => setAboutCfg({ ...aboutCfg, hero_badge: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Hero Title</label><input value={aboutCfg.hero_title} onChange={(e) => setAboutCfg({ ...aboutCfg, hero_title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Hero Highlight Span</label><input value={aboutCfg.hero_highlight} onChange={(e) => setAboutCfg({ ...aboutCfg, hero_highlight: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div className="md:col-span-3"><label className="block text-[11px] font-semibold text-slate-600 mb-1">Hero Subtitle</label><textarea rows={2} value={aboutCfg.hero_subtitle} onChange={(e) => setAboutCfg({ ...aboutCfg, hero_subtitle: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Story Eyebrow</label><input value={aboutCfg.story_eyebrow} onChange={(e) => setAboutCfg({ ...aboutCfg, story_eyebrow: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div className="md:col-span-2"><label className="block text-[11px] font-semibold text-slate-600 mb-1">Story Heading</label><input value={aboutCfg.story_heading} onChange={(e) => setAboutCfg({ ...aboutCfg, story_heading: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Story Paragraph 1</label><textarea rows={2} value={aboutCfg.story_p1} onChange={(e) => setAboutCfg({ ...aboutCfg, story_p1: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
            <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Story Paragraph 2</label><textarea rows={2} value={aboutCfg.story_p2} onChange={(e) => setAboutCfg({ ...aboutCfg, story_p2: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          </div>
          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Commitment 1 Title</label><input value={aboutCfg.commitment_1_title} onChange={(e) => setAboutCfg({ ...aboutCfg, commitment_1_title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div className="md:col-span-2"><label className="block text-[11px] font-semibold text-slate-600 mb-1">Commitment 1 Text</label><input value={aboutCfg.commitment_1_desc} onChange={(e) => setAboutCfg({ ...aboutCfg, commitment_1_desc: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Commitment 2 Title</label><input value={aboutCfg.commitment_2_title} onChange={(e) => setAboutCfg({ ...aboutCfg, commitment_2_title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div className="md:col-span-2"><label className="block text-[11px] font-semibold text-slate-600 mb-1">Commitment 2 Text</label><input value={aboutCfg.commitment_2_desc} onChange={(e) => setAboutCfg({ ...aboutCfg, commitment_2_desc: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Commitment 3 Title</label><input value={aboutCfg.commitment_3_title} onChange={(e) => setAboutCfg({ ...aboutCfg, commitment_3_title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
          <div className="md:col-span-2"><label className="block text-[11px] font-semibold text-slate-600 mb-1">Commitment 3 Text</label><input value={aboutCfg.commitment_3_desc} onChange={(e) => setAboutCfg({ ...aboutCfg, commitment_3_desc: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" /></div>
        </div>
      </form>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">About Us, Admissions Guide &amp; Editorial Pages CRUD</h2>
            <p className="text-xs text-slate-500">Create, edit, or delete About Us, Why Us, Admissions Guide, and Custom Resource sections.</p>
          </div>
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Section / Page Type</label>
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
              <option value="guide">Admissions Guide</option>
              <option value="our_story">About Us / Our Story</option>
              <option value="why_us">Why AdmissionQuest</option>
              <option value="story">Success Story</option>
              <option value="career">Careers</option>
              <option value="page">Custom Page</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Engineering Admissions Guide 2026" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">URL Slug</label>
            <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated if blank" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Summary</label>
            <input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="Short summary..." className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Body Content (HTML or Text)</label>
            <textarea rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Write full content for About Us or Admissions Guide..." className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">SEO Title</label>
            <input value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">SEO Meta Description</label>
            <input value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f1e3d] text-white text-xs font-semibold cursor-pointer">
            {editingId ? 'Save Changes' : '+ Create Page Section'}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm({ kind: 'guide', title: '', slug: '', summary: '', body: '', seo_title: '', seo_description: '', is_published: true }); }} className="px-3 py-2 rounded-lg border border-slate-300 text-xs">
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900">Saved About Us &amp; Admissions Guide Entries ({rows.length})</h3>
        {rows.length === 0 ? (
          <p className="text-xs text-slate-400">No entries yet. Create your first About Us or Admissions Guide entry above.</p>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold uppercase mr-2">{r.kind}</span>
                <span className="font-bold text-slate-900">{r.title}</span>
                <p className="text-[11px] text-slate-500 mt-0.5">{r.summary}</p>
              </div>
              <div className="space-x-2">
                <button type="button" onClick={() => { setEditingId(r.id); setForm({ kind: r.kind, title: r.title, slug: r.slug, summary: r.summary, body: r.body, seo_title: r.seo_title || '', seo_description: r.seo_description || '', is_published: r.is_published !== false }); }} className="text-blue-600 hover:underline font-medium">Edit</button>
                <button type="button" onClick={async () => { await api.delete(`/sections/editorial-content/${r.id}/`); load(); }} className="text-rose-600 hover:underline">Delete</button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 10. PER-INSTITUTION SEO TABLE & LIVE GOOGLE PREVIEW                 */
/* ------------------------------------------------------------------ */
export const PerInstitutionSeoTableAdmin: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState<'all' | 'engineering' | 'management' | 'boarding_school'>('all');
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams({ page_size: '50' });
      if (search.trim()) p.set('search', search.trim());
      if (typeFilter === 'engineering' || typeFilter === 'management') p.set('section', typeFilter);
      if (stateFilter.trim()) p.set('state', stateFilter.trim());
      const [cRes, bRes] = await Promise.all([
        typeFilter === 'boarding_school' ? Promise.resolve({ data: { results: [] } }) : api.get(`/colleges/?${p.toString()}`),
        typeFilter === 'engineering' || typeFilter === 'management'
          ? Promise.resolve({ data: { results: [] } })
          : api.get(`/boarding-schools/?page_size=40${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ''}`),
      ]);
      const cols = (cRes.data?.results || []).map((c: any) => ({ ...c, _kind: 'college' }));
      const schs = (bRes.data?.results || []).map((s: any) => ({ ...s, _kind: 'boarding_school' }));
      const all = [...cols, ...schs];
      setRows(all);
      if (all.length > 0 && !previewId) setPreviewId(all[0].id);
    } catch {}
  }, [typeFilter, search, stateFilter, previewId]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const previewRow = rows.find((r) => r.id === previewId) || rows[0];

  const updateRowField = (id: number, kind: string, field: string, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id && r._kind === kind ? { ...r, [field]: value } : r)));
  };

  const saveRowSeo = async (r: any) => {
    setSavingId(r.id);
    try {
      const ep = r._kind === 'college' ? `/colleges/${r.id}/` : `/boarding-schools/${r.id}/`;
      await api.patch(ep, {
        seo_title: r.seo_title || '',
        seo_description: r.seo_description || '',
        focus_keyword: r.focus_keyword || '',
      });
      setMsg(`Saved SEO for ${r.name}`);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Per-Institution SEO Title, Meta Description &amp; Google Preview</h2>
          <p className="text-xs text-slate-500">Edit SEO title and meta description for any college or boarding school directly in the table below.</p>
        </div>
        {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
      </div>

      {/* Live Google SERP Preview Card */}
      {previewRow && (
        <div className="border border-blue-200 bg-blue-50/30 rounded-xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase text-blue-800">Google Search Preview</span>
            <select
              value={previewRow.id}
              onChange={(e) => setPreviewId(Number(e.target.value))}
              className="bg-white border border-slate-300 rounded px-2.5 py-1 text-xs"
            >
              {rows.slice(0, 30).map((r) => (
                <option key={`${r._kind}-${r.id}`} value={r.id}>{r.name} ({r.city})</option>
              ))}
            </select>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-0.5">
            <div className="text-[11px] text-emerald-700 truncate">
              https://admission-quest.vercel.app/{previewRow._kind === 'college' ? 'college' : 'boarding-school'}/{previewRow.slug}
            </div>
            <div className="text-sm font-semibold text-blue-700">
              {previewRow.seo_title || `${previewRow.name} in ${previewRow.city}, ${previewRow.state} | AdmissionQuest`}
            </div>
            <div className="text-xs text-slate-600 line-clamp-2">
              {previewRow.seo_description || `Explore ${previewRow.name} in ${previewRow.city}, ${previewRow.state} — fees, courses, cutoffs, placements, facilities & reviews.`}
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            ['all', 'All Types'],
            ['engineering', 'Engineering'],
            ['management', 'Management'],
            ['boarding_school', 'Boarding'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                typeFilter === id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, city or slug..."
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs flex-1 min-w-[200px]"
        />
        <input
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          placeholder="Filter state..."
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-40"
        />
      </div>

      {/* Institutions SEO Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Institution</th>
              <th className="px-3 py-2">Slug</th>
              <th className="px-3 py-2">SEO Title</th>
              <th className="px-3 py-2">Meta Description</th>
              <th className="px-3 py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={`${r._kind}-${r.id}`} className="hover:bg-slate-50 align-top">
                <td className="px-3 py-2.5 min-w-[180px]">
                  <div className="font-semibold text-slate-900">{r.name}</div>
                  <div className="text-[10px] text-slate-500">{[r.city, r.state].filter(Boolean).join(', ')} · {r._kind === 'college' ? (r.sections || []).join(', ') || 'College' : 'Boarding'}</div>
                </td>
                <td className="px-3 py-2.5 font-mono text-[10px] text-slate-500 max-w-[140px] truncate">{r.slug}</td>
                <td className="px-3 py-2 min-w-[200px]">
                  <input
                    value={r.seo_title || ''}
                    onChange={(e) => updateRowField(r.id, r._kind, 'seo_title', e.target.value)}
                    onFocus={() => setPreviewId(r.id)}
                    placeholder={`${r.name} | AdmissionQuest`}
                    className="w-full border border-slate-300 rounded px-2 py-1 text-xs"
                  />
                </td>
                <td className="px-3 py-2 min-w-[240px]">
                  <textarea
                    rows={2}
                    value={r.seo_description || ''}
                    onChange={(e) => updateRowField(r.id, r._kind, 'seo_description', e.target.value)}
                    onFocus={() => setPreviewId(r.id)}
                    placeholder="Custom meta description..."
                    className="w-full border border-slate-300 rounded px-2 py-1 text-xs"
                  />
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    disabled={savingId === r.id}
                    onClick={() => saveRowSeo(r)}
                    className="px-3 py-1.5 rounded bg-[#0f1e3d] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingId === r.id ? 'Saving...' : 'Save'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
