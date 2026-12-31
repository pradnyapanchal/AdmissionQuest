'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api, startImpersonationHandoff } from '@/lib/api';
import { exportRows } from '@/lib/exportData';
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
  const [pickedIds, setPickedIds] = useState<string[]>([]);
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
    const res = await api.post('/sections/watermark-batch/', {
      action,
      target: target === 'first_n' ? 'sample' : target,
      limit,
      pickedIds,
      instCategory: instCategory === 'boarding_school' ? 'boarding' : instCategory,
      instQuery: instQuery.trim(),
    });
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
                      const pickKey = `${inst._kind === 'Boarding School' ? 'boarding' : 'college'}:${inst.id}`;
                      const checked = pickedIds.includes(pickKey);
                      return (
                        <label key={`${inst._kind}-${inst.id}`} className="flex items-center justify-between px-2.5 py-1.5 text-xs hover:bg-slate-50 cursor-pointer">
                          <span className="flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setPickedIds((prev) => (e.target.checked ? [...prev, pickKey] : prev.filter((x) => x !== pickKey)))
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
  const [formatFilter, setFormatFilter] = useState('valid_images');
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [wmCfg, setWmCfg] = useState({ enabled: true, text: 'ADMISSIONQUEST', style: 'diagonal', color: 'white', opacity: 60, size: 70 });
  const [msg, setMsg] = useState('');

  const isValidImageUrl = (url: string, fmt: string) => {
    const u = (url || '').toLowerCase().split('?')[0];
    const isJpg = u.endsWith('.jpg') || u.endsWith('.jpeg');
    const isPng = u.endsWith('.png');
    const isDownloadedOrImg =
      isJpg ||
      isPng ||
      u.endsWith('.webp') ||
      u.includes('/media/') ||
      u.includes('googleusercontent') ||
      u.includes('unsplash') ||
      u.includes('cloudinary') ||
      u.includes('amazonaws') ||
      (u.startsWith('http') && !u.endsWith('.svg') && !u.endsWith('.pdf'));
    if (fmt === 'jpg') return isJpg;
    if (fmt === 'png') return isPng;
    if (fmt === 'valid_images') return isDownloadedOrImg;
    return true;
  };

  const load = useCallback(async () => {
    try {
      api.get('/sections/watermark-settings/').then((r) => {
        if (r.data) setWmCfg((prev) => ({ ...prev, ...r.data }));
      }).catch(() => {});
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
  const visiblePhotos = photos.filter((p) => isValidImageUrl(p.url, formatFilter));

  const toggleSelect = (id: string | number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedIds(new Set(visiblePhotos.map((p) => p.id)));
  };

  const runBulkAction = async (action: 'approve' | 'reject' | 'watermark' | 'remove_watermark') => {
    const targets = visiblePhotos.filter((p) => selectedIds.has(p.id));
    if (targets.length === 0) return;
    setBulkBusy(true);
    try {
      const latestWm = await api.get('/sections/watermark-settings/').then((r) => r.data || wmCfg).catch(() => wmCfg);
      setWmCfg((prev) => ({ ...prev, ...latestWm }));
      for (const p of targets) {
        await api.post('/sections/photo-queue/', {
          id: p.id,
          action: action === 'reject' ? 'reject' : 'approve',
          watermark: action === 'watermark',
          override_watermark: action === 'watermark',
          remove_watermark: action === 'remove_watermark',
          watermark_config: action === 'watermark' ? latestWm : undefined,
        });
      }
      if (action === 'reject') {
        const rm = new Set(targets.map((t) => t.id));
        setPhotos((prev) => prev.filter((x) => !rm.has(x.id)));
        setTotalCount((c) => Math.max(0, c - targets.length));
      }
      setMsg(
        action === 'watermark'
          ? `Overrode & applied latest Watermark Studio settings (${latestWm.text || 'ADMISSIONQUEST'}, ${latestWm.opacity ?? 60}% opacity) to ${targets.length} photos.`
          : action === 'remove_watermark'
            ? `Removed watermark from ${targets.length} selected photos.`
            : `${action === 'approve' ? 'Approved' : 'Rejected'} ${targets.length} selected photos.`
      );
      setSelectedIds(new Set());
    } catch {
      setMsg('Some photos could not be updated.');
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Photo Queue &amp; Watermark Moderation ({totalCount})</h2>
          <p className="text-xs text-slate-500">Select college-wise or check JPG/PNG/downloaded photos to apply AdmissionQuest watermark. Shortcuts: <b>A</b> Approve · <b>R</b> Reject · <b>N</b>/→ Next · <b>P</b>/← Prev</p>
        </div>
        {msg && <span className="text-xs px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">{msg}</span>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search college/school..."
          className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white"
        />
        <select value={institutionFilter} onChange={(e) => { setInstitutionFilter(e.target.value); setPage(1); setSelectedIds(new Set()); }} className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white">
          <option value="">All Colleges / Schools ({institutions.length})</option>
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
        <select value={formatFilter} onChange={(e) => setFormatFilter(e.target.value)} className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white font-semibold text-blue-700">
          <option value="valid_images">Valid JPG/PNG/Downloaded</option>
          <option value="jpg">JPG / JPEG Only</option>
          <option value="png">PNG Only</option>
          <option value="all">All URLs</option>
        </select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50/60 border border-blue-200 rounded-lg px-3 py-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button type="button" onClick={selectAllVisible} className="px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-800 font-semibold cursor-pointer hover:bg-slate-50">
            ☑ Check All ({visiblePhotos.length})
          </button>
          {selectedIds.size > 0 && (
            <>
              <button type="button" onClick={() => setSelectedIds(new Set())} className="px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-600 cursor-pointer">
                Clear ({selectedIds.size})
              </button>
              <button type="button" disabled={bulkBusy} onClick={() => runBulkAction('watermark')} className="px-3 py-1 rounded bg-blue-600 text-white font-bold cursor-pointer hover:bg-blue-700 disabled:opacity-50">
                💧 Apply Latest Watermark / Override ({selectedIds.size})
              </button>
              <button type="button" disabled={bulkBusy} onClick={() => runBulkAction('remove_watermark')} className="px-3 py-1 rounded bg-amber-600 text-white font-bold cursor-pointer hover:bg-amber-700 disabled:opacity-50">
                🧹 Remove Watermark ({selectedIds.size})
              </button>
              <button type="button" disabled={bulkBusy} onClick={() => runBulkAction('approve')} className="px-3 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer hover:bg-emerald-700 disabled:opacity-50">
                ✓ Approve ({selectedIds.size})
              </button>
              <button type="button" disabled={bulkBusy} onClick={() => runBulkAction('reject')} className="px-3 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer hover:bg-rose-700 disabled:opacity-50">
                ✕ Reject Selected ({selectedIds.size})
              </button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <button type="button" onClick={() => setViewMode('grid')} className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${viewMode === 'grid' ? 'bg-[#0f1e3d] text-white' : 'bg-white border border-slate-300 text-slate-700'}`}>
            All Photos Grid
          </button>
          <button type="button" onClick={() => setViewMode('focus')} className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${viewMode === 'focus' ? 'bg-[#0f1e3d] text-white' : 'bg-white border border-slate-300 text-slate-700'}`}>
            Single Focus
          </button>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-2.5 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer">← Prev</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-2.5 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer">Next →</button>
        </div>
      </div>
      {visiblePhotos.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">No JPG/PNG/downloaded photos in moderation queue matching this filter.</div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visiblePhotos.map((p) => {
            const isChecked = selectedIds.has(p.id);
            return (
            <div key={p.id} className={`border rounded-xl overflow-hidden bg-white flex flex-col ${isChecked ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-slate-200'}`}>
              <div className="relative h-44 bg-slate-950 flex items-center justify-center overflow-hidden">
                <img src={p.url} alt={p.institution_name} className="w-full h-full object-cover" />
                {wmCfg.enabled && (
                  <span
                    className="absolute font-extrabold tracking-widest uppercase pointer-events-none select-none"
                    style={{
                      color: wmCfg.color === 'white' ? '#ffffff' : '#e2e8f0',
                      opacity: (wmCfg.opacity ?? 60) / 100,
                      fontSize: `${Math.max(10, Math.round(((wmCfg.size ?? 70) / 100) * 18))}px`,
                      transform: wmCfg.style === 'diagonal' ? 'rotate(-16deg)' : 'none',
                    }}
                  >
                    {wmCfg.text || 'ADMISSIONQUEST'}
                  </span>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] uppercase font-semibold">{p.kind}</span>
                <label className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded bg-white/90 text-slate-900 text-[10px] font-bold cursor-pointer shadow">
                  <input type="checkbox" checked={isChecked} onChange={() => toggleSelect(p.id)} className="w-3.5 h-3.5" />
                  <span>Select</span>
                </label>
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
            );
          })}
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
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [editingRow, setEditingRow] = useState<any | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [userForm, setUserForm] = useState({ first_name: '', email: '', phone: '', role: 'student', password: '', organization_name: '' });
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

  const handleAction = async (id: number, action: 'suspend' | 'activate' | 'signout' | 'delete') => {
    if (action === 'delete') {
      if (!window.confirm('Delete this record?')) return;
      await api.delete(mode === 'owners' ? `/auth/owners/${id}/` : `/auth/users/${id}/`);
      setMsg('Record deleted.');
    } else if (action === 'suspend') {
      await api.patch(mode === 'owners' ? `/auth/owners/${id}/` : `/auth/users/${id}/`, { is_active: false, status: 'suspended' });
      setMsg('Account suspended.');
    } else if (action === 'activate') {
      await api.patch(mode === 'owners' ? `/auth/owners/${id}/` : `/auth/users/${id}/`, { is_active: true, status: 'approved' });
      setMsg('Account activated.');
    } else {
      await api.post(mode === 'owners' ? `/auth/owners/${id}/force-logout/` : `/auth/users/${id}/force-logout/`, {});
      setMsg('Active sessions revoked.');
    }
    load();
  };

  const handleBulkAction = async (action: 'suspend' | 'activate' | 'delete') => {
    if (!selectedIds.length) return;
    if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected record(s)?`)) return;
    const epBase = mode === 'owners' ? '/auth/owners/' : '/auth/users/';
    for (const id of selectedIds) {
      try {
        if (action === 'delete') await api.delete(`${epBase}${id}/`);
        else if (action === 'suspend') await api.patch(`${epBase}${id}/`, { is_active: false, status: 'suspended' });
        else await api.patch(`${epBase}${id}/`, { is_active: true, status: 'approved' });
      } catch {}
    }
    setMsg(`Bulk ${action} applied to ${selectedIds.length} record(s).`);
    setSelectedIds([]);
    load();
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRow) {
        const ep = mode === 'owners' ? `/auth/owners/${editingRow.id}/` : `/auth/users/${editingRow.id}/`;
        await api.patch(ep, {
          first_name: userForm.first_name,
          email: userForm.email,
          organization_name: userForm.organization_name || undefined,
        });
        setMsg('Account updated.');
      } else {
        await api.post('/auth/register/', {
          name: userForm.first_name,
          email: userForm.email,
          phone: userForm.phone || '9999999999',
          password: userForm.password || 'Welcome@1234',
          role: mode === 'owners' ? 'owner' : userForm.role,
          organization_name: userForm.organization_name || userForm.first_name,
        });
        setMsg('Account created.');
      }
      setEditingRow(null);
      setShowCreate(false);
      setUserForm({ first_name: '', email: '', phone: '', role: 'student', password: '', organization_name: '' });
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.error || 'Could not save account.');
    }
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
        <div className="flex flex-wrap items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">{msg}</span>}
          <DataActionsBar rows={filtered} filename={`aq_${mode}`} title={mode} onRefresh={load} />
          <button
            type="button"
            onClick={() => {
              setEditingRow(null);
              setUserForm({ first_name: '', email: '', phone: '', role: mode === 'owners' ? 'owner' : 'student', password: '', organization_name: '' });
              setShowCreate(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#0f1e3d] text-white text-xs font-semibold cursor-pointer"
          >
            + Add Account
          </button>
        </div>
      </div>

      {(showCreate || editingRow) && (
        <form onSubmit={handleSaveUser} className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input required value={userForm.first_name} onChange={(e) => setUserForm({ ...userForm, first_name: e.target.value })} placeholder="Full Name" className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white" />
          <input required type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} placeholder="Email" className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white" />
          {!editingRow && (
            <>
              <input value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} placeholder="Phone" className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white" />
              <input type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} placeholder="Password (default Welcome@1234)" className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white" />
              {mode === 'users' && (
                <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white">
                  <option value="student">Student</option>
                  <option value="owner">Owner</option>
                </select>
              )}
            </>
          )}
          <div className="flex gap-2">
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">{editingRow ? 'Update' : 'Create'}</button>
            <button type="button" onClick={() => { setShowCreate(false); setEditingRow(null); }} className="px-3 py-1.5 rounded-lg border text-xs bg-white cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs">
          <span className="font-bold text-blue-900">{selectedIds.length} selected</span>
          <button type="button" onClick={() => handleBulkAction('activate')} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">Activate Selected</button>
          <button type="button" onClick={() => handleBulkAction('suspend')} className="px-2.5 py-1 rounded bg-amber-600 text-white font-semibold cursor-pointer">Suspend Selected</button>
          <button type="button" onClick={() => handleBulkAction('delete')} className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer">Delete Selected</button>
        </div>
      )}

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
              <th className="px-2 py-2">
                <input
                  type="checkbox"
                  checked={filtered.length > 0 && filtered.every((r) => selectedIds.includes(r.id))}
                  onChange={(e) => setSelectedIds(e.target.checked ? filtered.map((r) => r.id) : [])}
                />
              </th>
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
                <td className="px-2 py-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(r.id)}
                    onChange={(e) => setSelectedIds((prev) => (e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id)))}
                  />
                </td>
                <td className="px-3 py-2 font-semibold text-slate-900">
                  <div className="flex items-center gap-2">
                    {(r.avatar_url || r.profile?.avatar_url) ? (
                      <img src={r.avatar_url || r.profile?.avatar_url} alt="DP" className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0" />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                        {String(r.organization_name || r.first_name || r.username || 'U').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <div>{r.organization_name || r.first_name || r.username}</div>
                      {(r.phone || r.profile?.phone) && <div className="text-[10px] text-slate-500 font-normal">{r.phone || r.profile?.phone}</div>}
                    </div>
                  </div>
                </td>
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
                  {mode === 'owners' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.post(`/auth/owners/${r.id}/approve/`);
                          setMsg(`Verified ${r.organization_name || r.email}.`);
                          load();
                        }}
                        className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const reason = window.prompt('Rejection reason:') || 'Details incomplete';
                          await api.post(`/auth/owners/${r.id}/reject/`, { reason });
                          setMsg(`Rejected ${r.organization_name || r.email}.`);
                          load();
                        }}
                        className="text-amber-700 hover:underline font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleImpersonate(r)}
                    className="px-2.5 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold cursor-pointer"
                    title="View portal silently in a new tab without affecting your Super Admin session"
                  >
                    👁 View as {mode === 'owners' ? 'Owner' : (String(r.role || r.profile?.role || '').toLowerCase() === 'owner' ? 'Owner' : 'Student')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRow(r);
                      setShowCreate(false);
                      setUserForm({
                        first_name: r.first_name || r.organization_name || r.username || '',
                        email: r.email || r.user_email || '',
                        phone: r.phone || '',
                        role: r.role || 'student',
                        password: '',
                        organization_name: r.organization_name || '',
                      });
                    }}
                    className="px-2 py-1 rounded border border-slate-300 text-[11px] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button type="button" onClick={() => handleAction(r.id, r.is_active === false || r.status === 'suspended' ? 'activate' : 'suspend')} className="px-2 py-1 rounded border border-slate-300 text-[11px] cursor-pointer">
                    {r.is_active === false || r.status === 'suspended' ? 'Activate' : 'Suspend'}
                  </button>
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
export const LeadsSegregationAdmin: React.FC<{ defaultTab?: 'all' | 'free_counselling' | 'profiles' | 'contacted' | 'converted' | 'sla_reports' }> = ({ defaultTab = 'all' }) => {
  const [leads, setLeads] = useState<any[]>([]);
  const [filterTab, setFilterTab] = useState<'all' | 'free_counselling' | 'profiles' | 'contacted' | 'converted' | 'sla_reports'>(defaultTab);
  const [paidFilter, setPaidFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [trashedOnly, setTrashedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([]);
  const [bulkStage, setBulkStage] = useState('contacted');
  const [reports, setReports] = useState<any>(null);
  const [owners, setOwners] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const [res, rep, own] = await Promise.all([
        api.get(`/leads/?page_size=200${trashedOnly ? '&trashed=1' : ''}`),
        api.get('/leads-crm/reports/').catch(() => ({ data: null })),
        api.get('/institution-plans/?filter=all').catch(() => ({ data: { results: [] } })),
      ]);
      setLeads(Array.isArray(res.data) ? res.data : res.data?.results || []);
      if (rep.data) setReports(rep.data);
      setOwners(own.data?.results || []);
    } catch {}
  }, [trashedOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const updateLead = async (id: number, patch: Record<string, any>) => {
    await api.patch(`/leads/${id}/`, patch);
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setMsg(`Updated lead #${id}.`);
  };

  const deleteLead = async (id: number, permanent = false) => {
    if (permanent) {
      if (!window.confirm('Permanently delete this lead forever? History will retain this action.')) return;
      await api.delete(`/leads/${id}/?permanent=1`);
      setMsg(`Lead #${id} permanently deleted.`);
    } else {
      if (!window.confirm('Move this lead to Trash?')) return;
      await api.delete(`/leads/${id}/`);
      setMsg(`Lead #${id} moved to Trash.`);
    }
    setLeads((prev) => prev.filter((l) => l.id !== id));
  };

  const restoreLead = async (id: number) => {
    await api.post(`/leads/${id}/restore/`);
    setLeads((prev) => prev.filter((l) => l.id !== id));
    setMsg(`Lead #${id} restored from Trash.`);
  };

  const downloadExport = async (fmt: 'csv' | 'xlsx' | 'pdf' | 'json') => {
    const res = await api.get(`/leads/export/?format=${fmt}${filterTab === 'profiles' ? '&profile_only=1' : ''}`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `admissionquest_leads.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = leads.filter((l) => {
    const stg = String(l.stage || 'new').toLowerCase();
    if (filterTab === 'free_counselling' && (l.college || l.boarding_school || l.is_profile_counselling)) return false;
    if (filterTab === 'profiles' && !l.college && !l.boarding_school && !l.is_profile_counselling) return false;
    if (filterTab === 'contacted' && stg !== 'contacted' && stg !== 'callback_scheduled') return false;
    if (filterTab === 'converted' && stg !== 'converted' && stg !== 'enrolled') return false;
    if (paidFilter === 'paid' && !l.owner_is_paid) return false;
    if (paidFilter === 'unpaid' && l.owner_is_paid) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${l.name} ${l.phone} ${l.email} ${l.stream_interest} ${l.college_name || ''} ${l.boarding_school_name || ''} ${l.assigned_to || ''}`.toLowerCase().includes(q);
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
          <div className="flex flex-wrap items-center gap-2">
            {msg && <span className="text-xs px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
            {(['xlsx', 'csv', 'pdf', 'json'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => downloadExport(fmt)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 uppercase cursor-pointer"
              >
                {fmt}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTrashedOnly((t) => !t)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${trashedOnly ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-700 border-slate-300'}`}
            >
              {trashedOnly ? 'Viewing Trash' : 'Trash'}
            </button>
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
              ['profiles', 'Profile Counselling Leads'],
              ['contacted', `Contacted (${contactedCount})`],
              ['converted', `Successfully Got Lead (${convertedCount})`],
              ['sla_reports', 'SLA & Analytics Reports'],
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
            <select
              value={paidFilter}
              onChange={(e) => setPaidFilter(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-700"
            >
              <option value="all">All (Paid &amp; Unpaid)</option>
              <option value="paid">Paid Owners Only</option>
              <option value="unpaid">Unpaid / Free Only</option>
            </select>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, phone, interest, assignee..."
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64"
          />
        </div>

        {selectedLeadIds.length > 0 && filterTab !== 'sla_reports' && (
          <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs">
            <span className="font-bold text-blue-900">{selectedLeadIds.length} selected</span>
            <select value={bulkStage} onChange={(e) => setBulkStage(e.target.value)} className="border border-slate-300 rounded px-2 py-1 bg-white text-xs">
              <option value="contacted">Contacted</option>
              <option value="callback_scheduled">Callback Scheduled</option>
              <option value="counselled">Counselled</option>
              <option value="converted">Converted</option>
              <option value="closed">Closed</option>
            </select>
            <button
              type="button"
              onClick={async () => {
                await api.post('/leads-crm/bulk/', { ids: selectedLeadIds, action: 'set_stage', stage: bulkStage });
                setMsg(`Bulk updated ${selectedLeadIds.length} lead(s) to ${bulkStage}.`);
                setSelectedLeadIds([]);
                load();
              }}
              className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold cursor-pointer"
            >
              Apply Stage
            </button>
            {selectedLeadIds.length >= 2 && (
              <button
                type="button"
                onClick={async () => {
                  const [primaryId, ...dupIds] = selectedLeadIds;
                  await api.post('/leads-crm/merge/', { primary_id: primaryId, duplicate_ids: dupIds });
                  setMsg(`Merged ${dupIds.length} duplicate lead(s) into #${primaryId}.`);
                  setSelectedLeadIds([]);
                  load();
                }}
                className="px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold cursor-pointer"
              >
                Merge Duplicates (Keep #{selectedLeadIds[0]})
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm(`Delete ${selectedLeadIds.length} selected lead(s)?`)) return;
                await api.post('/leads-crm/bulk/', { ids: selectedLeadIds, action: 'delete' });
                setSelectedLeadIds([]);
                load();
              }}
              className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer"
            >
              Bulk Delete
            </button>
          </div>
        )}

        {filterTab === 'sla_reports' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="border border-slate-200 rounded-xl p-3 bg-slate-50">
                <div className="text-[11px] text-slate-500">Avg First Response</div>
                <div className="text-lg font-bold text-slate-900">{reports?.avg_first_response_seconds != null ? `${reports.avg_first_response_seconds}s` : '—'}</div>
              </div>
              <div className="border border-slate-200 rounded-xl p-3 bg-emerald-50">
                <div className="text-[11px] text-emerald-700">SLA &le; 15 min</div>
                <div className="text-lg font-bold text-emerald-800">{reports?.sla?.within_15m ?? 0}</div>
              </div>
              <div className="border border-slate-200 rounded-xl p-3 bg-amber-50">
                <div className="text-[11px] text-amber-700">SLA &le; 1 hr</div>
                <div className="text-lg font-bold text-amber-800">{reports?.sla?.within_1h ?? 0}</div>
              </div>
              <div className="border border-slate-200 rounded-xl p-3 bg-indigo-50">
                <div className="text-[11px] text-indigo-700">Merged Duplicates</div>
                <div className="text-lg font-bold text-indigo-800">{reports?.merged_leads ?? 0}</div>
              </div>
            </div>

            {owners.length > 0 && (
              <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                <div className="text-xs font-bold text-slate-900">Free vs. Paid Owner Lead Masking Toggle</div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                  {owners.slice(0, 18).map((o) => {
                    const isPaid = o.plan_status === 'active' && !String(o.plan_name || '').toLowerCase().includes('free');
                    return (
                      <div key={o.owner_id} className="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 text-[11px]">
                        <div className="truncate">
                          <div className="font-semibold text-slate-800 truncate">{o.organization_name}</div>
                          <div className="text-slate-500">{o.plan_name}</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.post('/leads-crm/toggle-owner-plan/', { owner_id: o.owner_id, mode: isPaid ? 'free' : 'paid' });
                            setMsg(`Switched ${o.organization_name} to ${isPaid ? 'FREE' : 'PAID'}.`);
                            load();
                          }}
                          className={`px-2 py-1 rounded font-semibold shrink-0 cursor-pointer ${isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}
                        >
                          {isPaid ? 'Paid (Unmasked)' : 'Free (Masked)'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Lead Merge &amp; Stage History ({(reports?.history || []).length})</span>
                <DataActionsBar rows={reports?.history || []} filename="lead_crm_history" title="Lead CRM & SLA History" onRefresh={load} />
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                  <tr><th className="px-3 py-2">Time</th><th className="px-3 py-2">Lead</th><th className="px-3 py-2">Action</th><th className="px-3 py-2">Notes</th><th className="px-3 py-2">Actor</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(reports?.history || []).map((h: any) => (
                    <tr key={h.id}>
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(h.created_at).toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2 font-semibold">{h.lead_name || `#${h.lead_id}`}</td>
                      <td className="px-3 py-2 font-bold text-blue-700">{h.action}</td>
                      <td className="px-3 py-2 text-slate-600">{h.notes}</td>
                      <td className="px-3 py-2 text-slate-500">{h.actor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-2 py-2">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && filtered.every((l) => selectedLeadIds.includes(l.id))}
                    onChange={(e) => setSelectedLeadIds(e.target.checked ? filtered.map((l) => l.id) : [])}
                  />
                </th>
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
                    <td className="px-2 py-2">
                      <input
                        type="checkbox"
                        checked={selectedLeadIds.includes(l.id)}
                        onChange={(e) => setSelectedLeadIds((prev) => (e.target.checked ? [...prev, l.id] : prev.filter((id) => id !== l.id)))}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-semibold text-slate-900">{l.name}</div>
                      <div className="text-[11px] text-slate-600">{l.phone} {l.email ? `· ${l.email}` : ''}</div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-slate-800 font-medium">{l.college_name || l.boarding_school_name || l.stream_interest || '—'}</div>
                      <div className="flex flex-wrap items-center gap-1 mt-0.5">
                        <span className="text-[10px] text-slate-500">{l.source || 'Website'} · {l.billing_type || 'subscription'}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${l.owner_is_paid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {l.owner_is_paid ? 'Paid' : 'Unpaid'}
                        </span>
                      </div>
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
                    <td className="px-3 py-2 text-right space-x-2 whitespace-nowrap">
                      {trashedOnly ? (
                        <>
                          <button type="button" onClick={() => restoreLead(l.id)} className="text-emerald-700 hover:underline text-xs font-semibold cursor-pointer">Restore</button>
                          <button type="button" onClick={() => deleteLead(l.id, true)} className="text-rose-700 hover:underline text-xs font-semibold cursor-pointer">Delete Forever</button>
                        </>
                      ) : (
                        <button type="button" onClick={() => deleteLead(l.id, false)} className="text-rose-600 hover:underline text-xs cursor-pointer">Trash</button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        )}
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
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/auth/tickets/');
      setTickets(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const statesList = useMemo(() => Array.from(new Set(tickets.map((t) => t.state || t.user_state).filter(Boolean))).sort(), [tickets]);
  const citiesList = useMemo(() => Array.from(new Set(tickets.map((t) => t.city || t.user_city).filter(Boolean))).sort(), [tickets]);

  const filtered = tickets.filter((t) => {
    const isClosedOrSolved = t.status === 'resolved' || t.status === 'closed';
    if (statusFilter === 'pending' && t.status !== 'open') return false;
    if (statusFilter === 'unsolved' && t.status !== 'in_progress') return false;
    if (statusFilter === 'history' && !isClosedOrSolved) return false;
    if (statusFilter === 'all' && isClosedOrSolved) return false;
    if (stateFilter && (t.state || t.user_state || '') !== stateFilter) return false;
    if (cityFilter && (t.city || t.user_city || '') !== cityFilter) return false;
    if (search.trim()) {
      return `${t.id} ${t.subject} ${t.message} ${t.user_email || ''} ${t.role || ''} ${t.state || ''} ${t.city || ''}`.toLowerCase().includes(search.toLowerCase());
    }
    return true;
  });

  const pendingCnt = tickets.filter((t) => t.status === 'open').length;
  const unsolvedCnt = tickets.filter((t) => t.status === 'in_progress').length;
  const historyCnt = tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length;
  const activeCnt = tickets.length - historyCnt;

  const bulkTicketAction = async (act: 'resolved' | 'closed' | 'open' | 'delete') => {
    if (!selectedIds.length) return;
    if (act === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected ticket(s)?`)) return;
    await Promise.all(
      selectedIds.map((id) =>
        act === 'delete'
          ? api.delete(`/auth/tickets/${id}/`).catch(() => null)
          : api.patch(`/auth/tickets/${id}/`, { status: act }).catch(() => null)
      )
    );
    setSelectedIds([]);
    load();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Support Tickets &amp; Owner Enquiries ({filtered.length})</h2>
          <p className="text-xs text-slate-500">Segregate, filter by State/City, bulk-manage, and view Closed/Solved History with JSON/CSV/Excel/PDF exports.</p>
        </div>
        <DataActionsBar rows={filtered} filename={`aq_support_tickets_${statusFilter}`} title="Support Tickets" onRefresh={load} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by ticket ID, subject, owner email, state, city..." className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs flex-1 min-w-[200px]" />
        <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
          <option value="">All States</option>
          {statesList.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
          <option value="">All Cities</option>
          {citiesList.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['all', `Active (${activeCnt})`],
            ['pending', `Pending (${pendingCnt})`],
            ['unsolved', `In Progress (${unsolvedCnt})`],
            ['history', `History / Closed (${historyCnt})`],
            ['everything', `All (${tickets.length})`],
          ].map(([id, label]) => (
            <button key={id} type="button" onClick={() => setStatusFilter(id)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${statusFilter === id ? 'bg-[#0f1e3d] text-white' : 'bg-slate-100 text-slate-700'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs">
        <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={filtered.length > 0 && filtered.every((t) => selectedIds.includes(t.id))}
            onChange={(e) => setSelectedIds(e.target.checked ? filtered.map((t) => t.id) : [])}
          />
          Select All ({selectedIds.length})
        </label>
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => bulkTicketAction('resolved')} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">Mark Resolved</button>
            <button type="button" onClick={() => bulkTicketAction('closed')} className="px-2.5 py-1 rounded bg-slate-700 text-white font-semibold cursor-pointer">Close (Move to History)</button>
            <button type="button" onClick={() => bulkTicketAction('open')} className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold cursor-pointer">Reopen</button>
            <button type="button" onClick={() => bulkTicketAction('delete')} className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer">Delete</button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">No support tickets found.</div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((t) => (
            <div key={t.id} className="border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(t.id)}
                  onChange={(e) => setSelectedIds((prev) => (e.target.checked ? [...prev, t.id] : prev.filter((id) => id !== t.id)))}
                  className="mt-1"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">#{t.id} · {t.subject}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{t.message}</div>
                </div>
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
              <div className="w-full text-[10px] text-slate-400 pt-1 border-t border-slate-100 mt-1 flex flex-wrap justify-between gap-2">
                <span>Created: {t.created_at ? new Date(t.created_at).toLocaleString() : '—'} · Updated: {t.updated_at ? new Date(t.updated_at).toLocaleString() : '—'}</span>
                <span>Sender: {t.username || t.user_email || 'Portal User'} · Status Log: <strong className="uppercase text-slate-600">{t.status}</strong></span>
              </div>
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
  const [emailPw, setEmailPw] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailStep, setEmailStep] = useState<'request' | 'confirm'>('request');
  const [togglePw, setTogglePw] = useState('');
  const [idleInput, setIdleInput] = useState<number>(30);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/auth/security-account/');
      setSec(res.data);
      if (res.data?.idle_minutes) setIdleInput(res.data.idle_minutes);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSetting = async (field: string, val: boolean | number) => {
    setErr('');
    setMsg('');
    if (!togglePw.trim()) {
      setErr('Enter your Current Password in the Sign-in Protection box before changing security settings.');
      return;
    }
    try {
      const res = await api.patch('/auth/security-account/', { [field]: val, current_password: togglePw });
      setSec((s: any) => ({ ...s, ...res.data }));
      setMsg('Security preference saved.');
      load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update security setting.');
    }
  };

  const pwChecks = useMemo(() => {
    const p = pwForm.new_password || '';
    const local = (sec.email || '').split('@')[0]?.toLowerCase() || '';
    return {
      len: p.length >= 12,
      upper: /[A-Z]/.test(p),
      lower: /[a-z]/.test(p),
      digit: /\d/.test(p),
      symbol: /[^A-Za-z0-9]/.test(p),
      uniq: new Set(p).size >= 6,
      noEmail: !local || local.length < 3 || !p.toLowerCase().includes(local),
    };
  }, [pwForm.new_password, sec.email]);

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (pwForm.new_password !== pwForm.confirm_password) {
      setErr('New passwords do not match.');
      return;
    }
    try {
      const res = await api.post('/auth/change-password/', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      setCaptchaCode('');
      const others = res.data?.signedOutOthers ?? 0;
      setMsg(`Password updated cleanly. Signed out ${others} other browser session(s).`);
      load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update password.');
    }
  };

  const handleRequestEmailChange = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/auth/change-email/request/', { new_email: newEmail, current_password: emailPw });
      setEmailStep('confirm');
      setMsg(res.data?.message || `6-digit verification code sent to ${newEmail}. Check your inbox and spam folder.`);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not initiate email change.');
    }
  };

  const handleConfirmEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/auth/change-email/confirm/', { new_email: newEmail, otp_code: emailOtp });
      setEmailStep('request');
      setEmailOtp('');
      setEmailPw('');
      setNewEmail('');
      setMsg('Admin email verified and updated.');
      load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Invalid or expired verification code.');
    }
  };

  const handleRevokeSession = async (id: number) => {
    setErr('');
    try {
      await api.delete(`/auth/sessions/${id}/`);
      setMsg('Browser session revoked.');
      load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not revoke session.');
    }
  };

  const handleSignOutAll = async () => {
    const res = await api.post('/auth/sign-out-everywhere/', { others_only: false });
    setMsg(res.data?.message || 'Signed out all active browser sessions.');
    load();
  };

  const exportSecLogs = (fmt: 'csv' | 'excel' | 'json' | 'pdf') => {
    const rows = (sec.security_logs || []).map((l: any) => ({
      Time: new Date(l.created_at).toLocaleString('en-IN'),
      Action: l.action,
      Target: `${l.target_type} ${l.target_id || ''}`,
      Actor: l.actor_email || 'System',
      Details: JSON.stringify(l.details || {}),
    }));
    exportRows(rows, 'security-session-logs', fmt, 'AdmissionQuest — Security & Session Logs');
  };

  return (
    <div className="space-y-4">
      {(msg || err) && (
        <div className={`p-3 rounded-xl text-xs font-semibold border ${err ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
          {err || msg}
        </div>
      )}

      {/* Live Security Telemetry Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">Active Browsers</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{(sec.sessions || []).length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">Failed Sign-ins (24h)</div>
          <div className="text-xl font-bold text-amber-600 mt-1">{sec.failed_24h ?? 0}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">Locked Right Now</div>
          <div className="text-xl font-bold text-rose-600 mt-1">{sec.locked_now ?? 0}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">Idle Auto-Logout</div>
          <div className="text-xl font-bold text-blue-600 mt-1">{sec.idle_minutes ?? 30} min</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={handleChangePw} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Change Password (Strong Policy)</h3>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Password</label>
            <input type="password" required value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Password (12+ chars, strong)</label>
            <input type="password" required value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-1 mt-1.5 text-[10px]">
              {[
                [pwChecks.len, '12+ characters'],
                [pwChecks.upper, 'Uppercase (A-Z)'],
                [pwChecks.lower, 'Lowercase (a-z)'],
                [pwChecks.digit, 'Digit (0-9)'],
                [pwChecks.symbol, 'Special symbol'],
                [pwChecks.uniq, '6+ unique chars'],
                [pwChecks.noEmail, 'No email username'],
              ].map(([ok, lbl], i) => (
                <span key={i} className={ok ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  {ok ? '✓' : '○'} {lbl as string}
                </span>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Confirm New Password</label>
            <input type="password" required value={pwForm.confirm_password} onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
          </div>
          <div className="bg-slate-900 rounded-xl p-3">
            <ImageCaptchaField token={captchaToken} code={captchaCode} onTokenChange={setCaptchaToken} onCodeChange={setCaptchaCode} />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
            Change Password &amp; Sign Out Others
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
          <h3 className="text-sm font-bold text-slate-900">2-Step Verified Email Change</h3>
          <p className="text-xs text-slate-500">Current e-mail: <b>{sec.email || '—'}</b></p>
          {emailStep === 'request' ? (
            <form onSubmit={handleRequestEmailChange} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Email Address</label>
                <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Password</label>
                <input type="password" required value={emailPw} onChange={(e) => setEmailPw(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
                Send 6-Digit Verification Code
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmEmailChange} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">6-Digit OTP sent to {newEmail}</label>
                <input type="text" required value={emailOtp} onChange={(e) => setEmailOtp(e.target.value)} placeholder="123456" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                  Verify &amp; Save Email
                </button>
                <button type="button" onClick={() => handleRequestEmailChange()} className="px-3 py-2 rounded-lg border text-xs font-semibold text-blue-700 border-blue-200 hover:bg-blue-50 cursor-pointer">
                  Resend Code
                </button>
                <button type="button" onClick={() => setEmailStep('request')} className="px-3 py-2 rounded-lg border text-xs cursor-pointer">
                  Back
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Sign-in Protection &amp; Idle Timeout</h3>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Password (required to toggle)</label>
            <input
              type="password"
              value={togglePw}
              onChange={(e) => setTogglePw(e.target.value)}
              placeholder="Enter current password to unlock toggles..."
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
            />
          </div>
          {[
            ['require_captcha_login', 'Image code (captcha)', 'Require security image code to sign in and change password.'],
            ['require_email_otp_login', 'E-mail 2FA 6-digit code', 'Ask for a one-time email OTP code via SMTP email after password.'],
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
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
            <div>
              <div className="text-xs font-semibold text-slate-900">Inactivity Auto-Logout (minutes)</div>
              <div className="text-[11px] text-slate-500">Automatically signs out Super Admin after idle period (5–240 min).</div>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={5}
                max={240}
                value={idleInput}
                onChange={(e) => setIdleInput(Number(e.target.value))}
                className="w-16 border border-slate-300 rounded-lg px-2 py-1 text-xs"
              />
              <button type="button" onClick={() => toggleSetting('idle_minutes', idleInput)} className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                Save
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Signed-in Browsers ({(sec.sessions || []).length})</h3>
            <button type="button" onClick={handleSignOutAll} className="px-3 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer">
              Sign out everywhere
            </button>
          </div>
          {(sec.sessions || []).length === 0 ? (
            <p className="text-xs text-slate-400">No active browser sessions recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(sec.sessions || []).map((s: any, i: number) => (
                <div key={s.id} className="border border-slate-200 rounded-lg p-2.5 text-[11px] flex justify-between items-center gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-800 truncate">{s.user_agent || 'Browser Session'}</div>
                    <div className="text-slate-500">
                      IP {s.ip_address || '—'} · Signed in {new Date(s.created_at).toLocaleString('en-IN')} · Active {new Date(s.last_active).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(s.is_current || i === 0) && <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">This browser</span>}
                    <button type="button" onClick={() => handleRevokeSession(s.id)} className="px-2 py-0.5 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer">
                      Revoke
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Security & Session History Logs with Excel, CSV, JSON, PDF */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Security &amp; Session History Logs ({(sec.security_logs || []).length})</h3>
            <p className="text-[11px] text-slate-500">Export login, session revoke, password &amp; email change history.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => exportSecLogs('excel')} className="px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold cursor-pointer">Excel</button>
            <button type="button" onClick={() => exportSecLogs('csv')} className="px-2.5 py-1 rounded border border-blue-300 bg-blue-50 text-blue-800 text-xs font-semibold cursor-pointer">CSV</button>
            <button type="button" onClick={() => exportSecLogs('json')} className="px-2.5 py-1 rounded border border-violet-300 bg-violet-50 text-violet-800 text-xs font-semibold cursor-pointer">JSON</button>
            <button type="button" onClick={() => exportSecLogs('pdf')} className="px-2.5 py-1 rounded border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold cursor-pointer">PDF</button>
          </div>
        </div>
        <div className="overflow-x-auto max-h-64 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2 px-3">Time</th>
                <th className="py-2 px-3">Action</th>
                <th className="py-2 px-3">Actor</th>
                <th className="py-2 px-3">Target</th>
                <th className="py-2 px-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(sec.security_logs || []).map((l: any) => (
                <tr key={l.id}>
                  <td className="py-2 px-3 text-slate-500 whitespace-nowrap">{new Date(l.created_at).toLocaleString('en-IN')}</td>
                  <td className="py-2 px-3 font-semibold text-slate-900">{l.action}</td>
                  <td className="py-2 px-3">{l.actor_email}</td>
                  <td className="py-2 px-3 text-slate-600">{l.target_type} {l.target_id}</td>
                  <td className="py-2 px-3 text-[11px] text-slate-500 max-w-xs truncate">{JSON.stringify(l.details || {})}</td>
                </tr>
              ))}
              {(!sec.security_logs || sec.security_logs.length === 0) && (
                <tr><td colSpan={5} className="py-6 text-center text-slate-400">No security logs yet.</td></tr>
              )}
            </tbody>
          </table>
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
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    eyebrow_badge: 'Curated Rankings',
    session_tag: '2027-28',
    slug: '',
    category: 'all',
    city: 'India',
    description: '',
    seo_title: '',
    seo_description: '',
    bottom_content: '',
    related_tables: [] as Array<{ title: string; columns: string[]; rows: string[][] }>,
    institutions: [] as any[],
  });
  const [allCatalog, setAllCatalog] = useState<any[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [instSearch, setInstSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('high_rating');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [cityFilter, setCityFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [boardFilter, setBoardFilter] = useState<string>('All');
  const [feeRange, setFeeRange] = useState<string>('All');
  const [onlyAdmissionsOpen, setOnlyAdmissionsOpen] = useState<boolean>(false);
  const [onlyFeatured, setOnlyFeatured] = useState<boolean>(false);
  const [msg, setMsg] = useState('');

  const toSlug = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/sections/top-lists/');
      setLists(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {}
  }, []);

  const loadCatalog = useCallback(async () => {
    if (allCatalog.length > 0) return;
    setCatalogLoading(true);
    try {
      const [cRes, bRes] = await Promise.all([
        api.get('/colleges/?page_size=1000').catch(() => ({ data: { results: [] } })),
        api.get('/boarding-schools/?page_size=1000').catch(() => ({ data: { results: [] } })),
      ]);
      const cRows = (cRes.data?.results || []).map((c: any) => {
        const feeNum = Number(c.annual_fee_min_inr || c.tuition_fee_inr || 0);
        const rawSections: string[] = Array.isArray(c.sections) ? c.sections.filter(Boolean) : [];
        const cats = ['Colleges'];
        rawSections.forEach((sec) => {
          const low = String(sec).toLowerCase();
          if (low.includes('eng')) cats.push('Engineering Colleges');
          else if (low.includes('manag') || low.includes('mba')) cats.push('Management Colleges');
          else cats.push(sec.charAt(0).toUpperCase() + sec.slice(1));
        });
        return {
          id: c.id,
          kind: 'college',
          name: c.name,
          slug: c.slug || `college-${c.id}`,
          city: c.city || '',
          state: c.state || '',
          type_label: rawSections.length ? rawSections.join(' / ') : 'College',
          categories: Array.from(new Set(cats)),
          boards: c.accreditation || c.ownership || 'AICTE / UGC',
          rating: Number(c.rating ?? 0),
          views: Number(c.view_count ?? c.views ?? 0),
          reviews: Number(c.reviews_count ?? 0),
          admissions_open: Boolean(c.admissions_open),
          featured: Boolean(c.is_featured || c.featured),
          fee_num: feeNum > 0 ? feeNum : 9999999,
          fee_display:
            feeNum > 0
              ? `₹${(feeNum / 100000).toFixed(2)} Lakh / yr`
              : c.highest_package_lpa
                ? `₹${c.highest_package_lpa} LPA Max`
                : c.ownership || 'Private',
        };
      });
      const bRows = (bRes.data?.results || []).map((s: any) => {
        const feeNum = Number(s.annual_fee_min_inr || 0);
        return {
          id: s.id,
          kind: 'boarding_school',
          name: s.name,
          slug: s.slug || `school-${s.id}`,
          city: s.city || '',
          state: s.state || '',
          type_label: s.boarding_type || 'Boarding School',
          categories: Array.from(new Set(['Boarding Schools', s.boarding_type || 'Boarding School'].filter(Boolean))),
          boards: Array.isArray(s.boards) ? s.boards.join(' / ') : s.boards || 'CBSE / ICSE / IB',
          rating: Number(s.rating ?? 0),
          views: Number(s.view_count ?? s.views ?? 0),
          reviews: Number(s.reviews_count ?? 0),
          admissions_open: Boolean(s.admissions_open),
          featured: Boolean(s.is_featured || s.featured),
          fee_num: feeNum > 0 ? feeNum : 9999999,
          fee_display: feeNum > 0 ? `₹${(feeNum / 100000).toFixed(2)} Lakh / yr` : 'Residential',
        };
      });
      setAllCatalog([...cRows, ...bRows]);
    } catch {
    } finally {
      setCatalogLoading(false);
    }
  }, [allCatalog.length]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = (preset?: Partial<typeof form>, defaultSort: 'low_fee' | 'high_rating' = 'high_rating') => {
    loadCatalog();
    setSlugTouched(false);
    setSortBy(defaultSort);
    setStateFilter('All');
    setCityFilter('All');
    setCategoryFilter('All');
    setBoardFilter('All');
    setFeeRange('All');
    setOnlyAdmissionsOpen(false);
    setOnlyFeatured(false);
    setInstSearch('');
    const title = preset?.title || '';
    setEditing({ id: null });
    setForm({
      title,
      eyebrow_badge: preset?.eyebrow_badge || 'Curated Rankings',
      session_tag: preset?.session_tag || '2027-28',
      slug: preset?.slug || toSlug(title),
      category: preset?.category || 'all',
      city: preset?.city || 'India',
      description: preset?.description || '',
      seo_title: preset?.seo_title || '',
      seo_description: preset?.seo_description || '',
      bottom_content: preset?.bottom_content || '',
      related_tables: Array.isArray(preset?.related_tables) ? preset.related_tables : [],
      institutions: preset?.institutions || [],
    });
  };

  const openEdit = (item: any) => {
    loadCatalog();
    setSlugTouched(true);
    setStateFilter('All');
    setCityFilter('All');
    setCategoryFilter('All');
    setBoardFilter('All');
    setFeeRange('All');
    setOnlyAdmissionsOpen(false);
    setOnlyFeatured(false);
    setInstSearch('');
    const itemsList = Array.isArray(item.institutions)
      ? item.institutions
      : Array.isArray(item.items)
        ? item.items
        : [];
    setEditing(item);
    setForm({
      title: item.title || '',
      eyebrow_badge: item.eyebrow_badge || `${item.city || 'India'} Rankings`,
      session_tag: item.session_tag || '2027-28',
      slug: item.slug || '',
      category: item.category || 'all',
      city: item.city || 'India',
      description: item.description || '',
      seo_title: item.seo_title || '',
      seo_description: item.seo_description || '',
      bottom_content: item.bottom_content || '',
      related_tables: Array.isArray(item.related_tables) ? item.related_tables : [],
      institutions: itemsList,
    });
  };

  const stateOptions = React.useMemo(() => {
    const s = new Set<string>();
    allCatalog.forEach((r) => { if (r.state?.trim()) s.add(r.state.trim()); });
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [allCatalog]);

  const cityOptions = React.useMemo(() => {
    const s = new Set<string>();
    allCatalog.forEach((r) => {
      if (stateFilter !== 'All' && (r.state || '').trim().toLowerCase() !== stateFilter.toLowerCase()) return;
      if (r.city?.trim()) s.add(r.city.trim());
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [allCatalog, stateFilter]);

  const categoryOptions = React.useMemo(() => {
    const s = new Set<string>();
    allCatalog.forEach((r) => {
      if (Array.isArray(r.categories)) r.categories.forEach((c: string) => { if (c?.trim()) s.add(c.trim()); });
      else if (r.type_label?.trim()) s.add(r.type_label.trim());
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [allCatalog]);

  const boardOptions = React.useMemo(() => {
    const s = new Set<string>();
    allCatalog.forEach((r) => {
      if (r.boards) {
        String(r.boards).split(/[\/,]/).forEach((b) => { if (b.trim()) s.add(b.trim()); });
      }
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [allCatalog]);

  const filteredCatalog = React.useMemo(() => {
    const q = instSearch.trim().toLowerCase();
    let rows = allCatalog.filter((r) => {
      if (stateFilter !== 'All' && (r.state || '').trim().toLowerCase() !== stateFilter.toLowerCase()) return false;
      if (cityFilter !== 'All') {
        const cf = cityFilter.toLowerCase();
        const matchCity =
          (r.city || '').trim().toLowerCase() === cf ||
          (r.state || '').trim().toLowerCase() === cf;
        if (!matchCity) return false;
      }
      if (categoryFilter !== 'All') {
        const catf = categoryFilter.toLowerCase();
        const matchCat =
          (Array.isArray(r.categories) && r.categories.some((c: string) => c.toLowerCase() === catf)) ||
          (r.type_label || '').toLowerCase().includes(catf);
        if (!matchCat) return false;
      }
      if (boardFilter !== 'All') {
        const bf = boardFilter.toLowerCase();
        if (!String(r.boards || '').toLowerCase().includes(bf)) return false;
      }
      if (feeRange !== 'All') {
        const fee = r.fee_num >= 9999999 ? 0 : r.fee_num;
        if (feeRange === 'under_1l' && !(fee > 0 && fee < 100000)) return false;
        if (feeRange === '1l_3l' && !(fee >= 100000 && fee <= 300000)) return false;
        if (feeRange === '3l_5l' && !(fee > 300000 && fee <= 500000)) return false;
        if (feeRange === '5l_plus' && !(fee > 500000)) return false;
      }
      if (onlyAdmissionsOpen && !r.admissions_open) return false;
      if (onlyFeatured && !r.featured) return false;
      if (q) {
        const hay = `${r.name} ${r.city} ${r.state} ${r.boards} ${r.type_label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const AQ_SORT_KEYS = sortBy.split(',').map((k) => k.trim()).filter(Boolean);
    const cmp = (a: any, b: any, key: string): number => {
      const fa = a.fee_num >= 9999999 ? 0 : a.fee_num;
      const fb = b.fee_num >= 9999999 ? 0 : b.fee_num;
      switch (key) {
        case 'low_fee': return a.fee_num - b.fee_num;
        case 'high_fee': return fb - fa;
        case 'high_rating': return (b.rating || 0) - (a.rating || 0);
        case 'low_rating': return (a.rating || 0) - (b.rating || 0);
        case 'views': return (b.views || 0) - (a.views || 0);
        case 'views_asc': return (a.views || 0) - (b.views || 0);
        case 'reviews': return (b.reviews || 0) - (a.reviews || 0);
        case 'reviews_asc': return (a.reviews || 0) - (b.reviews || 0);
        case 'recommended_first': return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        case 'admissions_open': return Number(Boolean(b.admissions_open)) - Number(Boolean(a.admissions_open));
        case 'name_az': return (a.name || '').localeCompare(b.name || '');
        case 'name_za': return (b.name || '').localeCompare(a.name || '');
        case 'city_az': return (a.city || '').localeCompare(b.city || '');
        case 'state_az': return (a.state || '').localeCompare(b.state || '');
        default: return 0;
      }
    };
    if (AQ_SORT_KEYS.length > 0) {
      rows = [...rows].sort((a, b) => {
        for (const key of AQ_SORT_KEYS) {
          const d = cmp(a, b, key);
          if (d !== 0) return d;
        }
        return (a.name || '').localeCompare(b.name || '');
      });
    }
    return rows;
  }, [allCatalog, stateFilter, cityFilter, categoryFilter, boardFilter, feeRange, onlyAdmissionsOpen, onlyFeatured, instSearch, sortBy]);

  const isSameInstitution = (a: any, b: any) =>
    (a.slug && b.slug && a.slug === b.slug) ||
    (a.kind === b.kind && String(a.id) === String(b.id));

  const toggleInstitution = (inst: any) => {
    const exists = form.institutions.some((x) => isSameInstitution(x, inst));
    if (exists) {
      setForm({ ...form, institutions: form.institutions.filter((x) => !isSameInstitution(x, inst)) });
    } else {
      setForm({ ...form, institutions: [...form.institutions, inst] });
    }
  };

  const moveInstitution = (index: number, dir: -1 | 1) => {
    const next = [...form.institutions];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setForm({ ...form, institutions: next });
  };

  const quickAddTopN = (n: number) => {
    const next = [...form.institutions];
    let added = 0;
    for (const r of filteredCatalog) {
      if (added >= n) break;
      if (!next.some((x) => isSameInstitution(x, r))) {
        next.push(r);
        added += 1;
      }
    }
    setForm({ ...form, institutions: next });
  };

  const selectAllFiltered = () => {
    const next = [...form.institutions];
    for (const r of filteredCatalog) {
      if (!next.some((x) => isSameInstitution(x, r))) next.push(r);
    }
    setForm({ ...form, institutions: next });
  };

  const deselectAllFiltered = () => {
    setForm({
      ...form,
      institutions: form.institutions.filter((x) => !filteredCatalog.some((r) => isSameInstitution(x, r))),
    });
  };

  const saveList = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        eyebrow_badge: form.eyebrow_badge || 'Curated Rankings',
        session_tag: form.session_tag || '2027-28',
        slug: form.slug.trim() || toSlug(form.title),
        category: form.category === 'all' ? 'engineering' : form.category,
        city: form.city || 'India',
        description: form.description,
        items: form.institutions,
        seo_title: form.seo_title.trim() || `${form.title} | AdmissionQuest`,
        seo_description: form.seo_description.trim() || form.description,
        bottom_content: form.bottom_content || '',
        related_tables: form.related_tables || [],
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
    } catch {
      setMsg('Could not save ranking list. Check slug uniqueness and required fields.');
    } finally {
      setSaving(false);
    }
  };

  const CITY_CHIPS = ['All', 'Dehradun', 'Pune', 'Mumbai', 'New Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Ajmer', 'Shimla', 'Karnataka', 'Uttarakhand'];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <span>🏆</span> Top Schools &amp; Curated Lists Manager
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, search, customize, and edit curated ranking lists (e.g. <strong>Low Fees School</strong>, Top 20 Engineering / Management / Boarding Schools). Full search system and live preview included.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">{msg}</span>}
          <a href="/top-schools" target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">
            View Public /top-schools ↗
          </a>
          <button
            type="button"
            onClick={() =>
              openNew(
                {
                  title: 'Low Fees Schools in India',
                  eyebrow_badge: 'Affordable Residential Education',
                  session_tag: '2027-28',
                  category: 'boarding_school',
                  city: 'India',
                  description:
                    'Verified boarding institutions in India offering complete residential education, quality teaching, and hostel facilities under affordable annual fee structures.',
                },
                'low_fee'
              )
            }
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            + Add Low Fees School List
          </button>
          <button
            type="button"
            onClick={() => openNew()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            + Create Custom List
          </button>
        </div>
      </div>

      {!editing && (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {lists.map((item, idx) => {
          const count = Array.isArray(item.institutions)
            ? item.institutions.length
            : Array.isArray(item.items)
              ? item.items.length
              : 0;
          return (
            <div key={item.id} className="border border-slate-200 rounded-2xl p-5 space-y-3 flex flex-col justify-between bg-white hover:shadow-md transition-shadow">
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">
                    {item.eyebrow_badge || `${item.city || 'India'} Rankings`}
                  </span>
                  <span className="text-slate-400 font-bold">#{idx + 1}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-2.5 leading-snug">{item.title}</h3>
                <p className="text-[11px] text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">{item.description}</p>
                <div className="flex flex-wrap items-center gap-2 mt-3 text-[10px]">
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                    Session: {item.session_tag || '2027-28'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold">
                    {count} Schools Selected
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <a href={`/top-schools/${item.slug}`} target="_blank" rel="noreferrer" className="text-blue-600 font-semibold hover:underline text-[11px]">
                  View Live →
                </a>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => openEdit(item)} className="px-3 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold cursor-pointer">
                    Edit List
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete "${item.title}"?`)) return;
                      await api.delete(`/sections/top-lists/${item.id}/`);
                      load();
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 text-[11px] font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {editing && (
        <div className="space-y-5">
          <form onSubmit={saveList} className="bg-slate-50/70 border border-slate-200 rounded-2xl overflow-hidden space-y-5 p-5">
            <div className="pb-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  ← Back to All Lists
                </button>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {editing.id ? `Edit Curated Ranking List` : 'Create New Curated Ranking List'}
                  </h3>
                  <p className="text-xs text-slate-500">Configure list title, session tag, search, filter, and sort institutions across the full database.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                  {saving ? 'Saving...' : editing.id ? 'Save Ranking List' : 'Create Ranking List'}
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {/* 1. LIST DETAILS & TITLES */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">1. LIST DETAILS &amp; TITLES</div>
                  <span className="text-[11px] text-slate-400">Customize card identity and text</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">List Title * (e.g. Low Fees Schools in India, Top 10 Dehradun Schools)</label>
                    <input
                      required
                      value={form.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          title,
                          slug: slugTouched ? prev.slug : toSlug(title),
                        }));
                      }}
                      placeholder="Top Ranked Schools"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Category Eyebrow Badge * (e.g. Curated Rankings, Affordable Residential)</label>
                    <input
                      required
                      value={form.eyebrow_badge}
                      onChange={(e) => setForm({ ...form, eyebrow_badge: e.target.value })}
                      placeholder="Curated Rankings"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Academic Session Tag *</label>
                    <input
                      required
                      value={form.session_tag}
                      onChange={(e) => setForm({ ...form, session_tag: e.target.value })}
                      placeholder="2027-28"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">URL Slug (Auto-generated)</label>
                    <input
                      value={form.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setForm({ ...form, slug: e.target.value });
                      }}
                      placeholder="top-ranked-schools"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-700 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Primary Category</label>
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900">
                      <option value="all">All Categories</option>
                      <option value="engineering">Engineering</option>
                      <option value="management">Management</option>
                      <option value="boarding_school">Boarding School</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">City / Region Scope</label>
                    <input
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="India / Mumbai / Dehradun"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Introductory Description *</label>
                    <textarea
                      required
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Top ranked institutions evaluated through verified academic pass rates, placement records, and campus infrastructure audits."
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* 2. LIVE CARD & UI PREVIEW */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                  2. LIVE CARD &amp; UI PREVIEW (AS DISPLAYED ON /TOP-SCHOOLS)
                </div>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 bg-slate-50/70 flex justify-center">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 max-w-md w-full shadow-sm space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">
                        {form.eyebrow_badge || 'Curated Rankings'}
                      </span>
                      <span className="text-slate-400 font-bold">#1</span>
                    </div>
                    <div className="text-base font-extrabold text-slate-900">{form.title || 'Top Ranked Schools'}</div>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {form.description || 'Introductory description preview appears here...'}
                    </p>
                    <div className="flex items-center justify-between pt-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                        Session {form.session_tag || '2027-28'}
                      </span>
                      <span className="text-blue-600 font-bold text-[11px]">
                        View Rankings ({form.institutions.length} Schools) →
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CURRENTLY SELECTED SCHOOLS IN THIS LIST */}
              <div className="bg-white border border-blue-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 uppercase">
                    <span className="px-2 py-0.5 rounded bg-blue-600 text-white">{form.institutions.length}</span>
                    <span>CURRENTLY SELECTED SCHOOLS IN THIS LIST</span>
                  </div>
                  {form.institutions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, institutions: [] })}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear All ({form.institutions.length})
                    </button>
                  )}
                </div>
                {form.institutions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No schools/colleges selected yet. Use the search &amp; quick-add buttons below.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {form.institutions.map((inst, i) => (
                      <div key={`${inst.slug}-${i}`} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold text-[10px]">#{i + 1}</span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{inst.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {inst.city || 'India'} · {inst.fee_display || 'Verified'} · {Number(inst.rating) > 0 ? `★ ${Number(inst.rating).toFixed(1)}` : 'No reviews yet'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => moveInstitution(i, -1)} className="px-1.5 py-0.5 rounded hover:bg-slate-200 text-slate-600 cursor-pointer" title="Move Up">▲</button>
                          <button type="button" onClick={() => moveInstitution(i, 1)} className="px-1.5 py-0.5 rounded hover:bg-slate-200 text-slate-600 cursor-pointer" title="Move Down">▼</button>
                          <button type="button" onClick={() => setForm({ ...form, institutions: form.institutions.filter((_, k) => k !== i) })} className="px-1.5 py-0.5 rounded hover:bg-rose-100 text-rose-600 font-bold cursor-pointer" title="Remove">✕</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. SEARCH & ADD SCHOOLS TO THIS LIST */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div>
                  <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                    🔍 3. SEARCH &amp; ADD SCHOOLS TO THIS LIST
                  </div>
                  <p className="text-[11px] text-slate-500">Search any school or college across India by name, city, board, or type. Check the box to add or remove.</p>
                </div>

                {(() => {
                  const SORT_OPTS = [
                    { id: 'low_fee', label: '💰 Lowest Fee', group: 'fee' },
                    { id: 'high_fee', label: '💎 Highest Fee', group: 'fee' },
                    { id: 'high_rating', label: '⭐ Highest Rating', group: 'rating' },
                    { id: 'low_rating', label: '☆ Lowest Rating', group: 'rating' },
                    { id: 'views', label: '👁 Most Viewed', group: 'views' },
                    { id: 'views_asc', label: '👁 Least Viewed', group: 'views' },
                    { id: 'reviews', label: '💬 Most Reviewed', group: 'reviews' },
                    { id: 'reviews_asc', label: '💬 Least Reviewed', group: 'reviews' },
                    { id: 'recommended_first', label: '🏅 Featured First', group: 'featured' },
                    { id: 'admissions_open', label: '🟢 Admissions Open First', group: 'admissions' },
                    { id: 'name_az', label: '🔤 Name (A–Z)', group: 'name' },
                    { id: 'name_za', label: '🔤 Name (Z–A)', group: 'name' },
                    { id: 'city_az', label: '📍 City (A–Z)', group: 'city' },
                    { id: 'state_az', label: '🗺 State (A–Z)', group: 'state' },
                  ];
                  const groupOf = (id: string) => SORT_OPTS.find((o) => o.id === id)?.group;
                  const active = sortBy.split(',').map((k) => k.trim()).filter(Boolean);
                  const toggle = (id: string) => {
                    if (active.includes(id)) {
                      setSortBy(active.filter((k) => k !== id).join(','));
                      return;
                    }
                    const g = groupOf(id);
                    const idx = active.findIndex((k) => groupOf(k) === g);
                    const next = [...active];
                    if (idx >= 0) next[idx] = id;
                    else next.push(id);
                    setSortBy(next.join(','));
                  };
                  return (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-600">Sort By (select multiple):</span>
                        {SORT_OPTS.map((s) => {
                          const pos = active.indexOf(s.id);
                          const isActive = pos >= 0;
                          const groupTaken = !isActive && active.some((k) => groupOf(k) === s.group);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => toggle(s.id)}
                              title={groupTaken ? 'Replaces the other option of the same type' : undefined}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                isActive
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : groupTaken
                                    ? 'bg-slate-50 text-slate-400 border-dashed border-slate-300 hover:bg-slate-100'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {isActive && (
                                <span className="w-4 h-4 grid place-items-center rounded-full bg-white text-blue-700 text-[10px] font-extrabold">
                                  {pos + 1}
                                </span>
                              )}
                              {s.label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        {active.length === 0 ? (
                          <span>No sort selected — default order.</span>
                        ) : (
                          <span>
                            Sorting order:{' '}
                            <strong className="text-slate-700">
                              {active.map((k, i) => `${i + 1}. ${(SORT_OPTS.find((o) => o.id === k)?.label || k).replace(/^\S+\s/, '')}`).join('  →  ')}
                            </strong>
                          </span>
                        )}
                        {active.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSortBy('')}
                            className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            Clear Sort
                          </button>
                        )}
                        <span className="text-slate-400">Only one option per type (e.g. Lowest OR Highest Fee).</span>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={instSearch}
                    onChange={(e) => setInstSearch(e.target.value)}
                    placeholder="🔍 Search school/college name (e.g. Doon, Welham, IIT, IIM), city, or board..."
                    className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
                  />
                  <button type="button" onClick={() => quickAddTopN(5)} className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer">+ Top 5</button>
                  <button type="button" onClick={() => quickAddTopN(10)} className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer">+ Top 10</button>
                  <button type="button" onClick={() => quickAddTopN(20)} className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer">+ Top 20</button>
                  <button type="button" onClick={selectAllFiltered} className="px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-xs font-bold cursor-pointer">
                    ✓ Select All Filtered ({filteredCatalog.length})
                  </button>
                  {form.institutions.length > 0 && (
                    <button type="button" onClick={deselectAllFiltered} className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-bold cursor-pointer">
                      ✕ Deselect Filtered
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-2 border-t border-slate-200/70">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Category ({categoryOptions.length})</label>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800"
                    >
                      <option value="All">All Categories</option>
                      {categoryOptions.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">State ({stateOptions.length})</label>
                    <select
                      value={stateFilter}
                      onChange={(e) => {
                        setStateFilter(e.target.value);
                        setCityFilter('All');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800"
                    >
                      <option value="All">All States</option>
                      {stateOptions.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">City ({cityOptions.length})</label>
                    <select
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800"
                    >
                      <option value="All">All Cities</option>
                      {cityOptions.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Board / Accreditation ({boardOptions.length})</label>
                    <select
                      value={boardFilter}
                      onChange={(e) => setBoardFilter(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800"
                    >
                      <option value="All">All Boards</option>
                      {boardOptions.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        setInstSearch('');
                        setCategoryFilter('All');
                        setStateFilter('All');
                        setCityFilter('All');
                        setBoardFilter('All');
                        setFeeRange('All');
                        setOnlyAdmissionsOpen(false);
                        setOnlyFeatured(false);
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 text-xs">
                  <select
                    value={feeRange}
                    onChange={(e) => setFeeRange(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800"
                  >
                    <option value="All">All Fee Ranges</option>
                    <option value="under_1l">Under ₹1 Lakh / yr</option>
                    <option value="1l_3l">₹1 – 3 Lakh / yr</option>
                    <option value="3l_5l">₹3 – 5 Lakh / yr</option>
                    <option value="5l_plus">₹5 Lakh+ / yr</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setOnlyAdmissionsOpen((v) => !v)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      onlyAdmissionsOpen ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {onlyAdmissionsOpen ? '✓ ' : ''}Admissions Open
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyFeatured((v) => !v)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      onlyFeatured ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {onlyFeatured ? '✓ ' : ''}Featured Only
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Showing {filteredCatalog.length} institutions matching search criteria:</span>
                  <span>{form.institutions.length} currently selected</span>
                </div>

                <div className="max-h-[420px] overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {catalogLoading ? (
                    <div className="p-4 text-center text-xs text-slate-500">Loading institutions catalog...</div>
                  ) : filteredCatalog.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">No matching institutions found.</div>
                  ) : (
                    filteredCatalog.slice(0, 300).map((r) => {
                      const checked = form.institutions.some((x) => isSameInstitution(x, r));
                      return (
                        <label
                          key={`${r.kind}-${r.id}`}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs cursor-pointer hover:bg-blue-50/50 ${
                            checked ? 'bg-blue-50/40' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleInstitution(r)}
                              className="w-4 h-4 rounded border-slate-300 text-blue-600"
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900">{r.name}</span>{' '}
                              <span className="text-[11px] text-slate-500">
                                {[r.city, r.state].filter(Boolean).join(', ')} · {r.type_label} · {r.boards}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-bold text-slate-700">{r.fee_display}</span>
                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold text-[10px]">★ {r.rating}</span>
                            {checked && <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">✓ Selected</span>}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 4. SEO TITLE, DESCRIPTION, RELATED TABLES & BOTTOM PARAGRAPH (READ MORE) */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div>
                  <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                    4. SEO TITLE, DESCRIPTION, RELATED TABLES &amp; BOTTOM PARAGRAPH (READ MORE)
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Controls the SEO meta title/description, related comparison tables below the listing, and the collapsible Read More paragraph.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">SEO Title</label>
                    <input
                      value={form.seo_title}
                      onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
                      placeholder="e.g. Top 20 Engineering Colleges in Delhi NCR 2027–28"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">SEO Description</label>
                    <input
                      value={form.seo_description}
                      onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
                      placeholder="Concise SEO meta description for search engines..."
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                </div>
                <div className="text-xs">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Bottom SEO Content Paragraph (shown below listing with Read More / Read Less)
                  </label>
                  <textarea
                    rows={4}
                    value={form.bottom_content}
                    onChange={(e) => setForm({ ...form, bottom_content: e.target.value })}
                    placeholder="Write detailed editorial content, admission tips, cutoffs overview, or fee analysis..."
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                  />
                </div>
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Related Tables ({form.related_tables.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          related_tables: [
                            ...form.related_tables,
                            { title: 'Fee & Ranking Comparison', columns: ['Institution', 'City', 'Annual Fee', 'Rating'], rows: [['', '', '', '']] },
                          ],
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold hover:bg-blue-100 cursor-pointer"
                    >
                      + Add Related Table
                    </button>
                  </div>
                  {form.related_tables.map((tbl, ti) => (
                    <div key={ti} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={tbl.title}
                          onChange={(e) => {
                            const next = [...form.related_tables];
                            next[ti] = { ...tbl, title: e.target.value };
                            setForm({ ...form, related_tables: next });
                          }}
                          placeholder="Table Title"
                          className="flex-1 min-w-[180px] bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-900"
                        />
                        <input
                          value={(tbl.columns || []).join(', ')}
                          onChange={(e) => {
                            const cols = e.target.value.split(',').map((c) => c.trim());
                            const next = [...form.related_tables];
                            next[ti] = { ...tbl, columns: cols };
                            setForm({ ...form, related_tables: next });
                          }}
                          placeholder="Columns (comma separated)"
                          className="flex-1 min-w-[200px] bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800"
                        />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, related_tables: form.related_tables.filter((_, k) => k !== ti) })}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold cursor-pointer"
                        >
                          Remove Table
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {(tbl.rows || []).map((row, ri) => (
                          <div key={ri} className="flex flex-wrap items-center gap-1.5">
                            {(tbl.columns || []).map((_, ci) => (
                              <input
                                key={ci}
                                value={row[ci] ?? ''}
                                onChange={(e) => {
                                  const next = [...form.related_tables];
                                  const rowsCopy = [...(tbl.rows || [])];
                                  const rowCopy = [...(rowsCopy[ri] || [])];
                                  rowCopy[ci] = e.target.value;
                                  rowsCopy[ri] = rowCopy;
                                  next[ti] = { ...tbl, rows: rowsCopy };
                                  setForm({ ...form, related_tables: next });
                                }}
                                placeholder={tbl.columns[ci] || `Col ${ci + 1}`}
                                className="flex-1 min-w-[100px] bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-800"
                              />
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...form.related_tables];
                                next[ti] = { ...tbl, rows: (tbl.rows || []).filter((_, k) => k !== ri) };
                                setForm({ ...form, related_tables: next });
                              }}
                              className="px-2 py-1 rounded text-rose-600 hover:bg-rose-100 font-bold cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...form.related_tables];
                            next[ti] = { ...tbl, rows: [...(tbl.rows || []), (tbl.columns || []).map(() => '')] };
                            setForm({ ...form, related_tables: next });
                          }}
                          className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          + Add Row
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                {saving ? 'Saving...' : editing.id ? 'Save Ranking List' : 'Create Ranking List'}
              </button>
            </div>
          </form>
        </div>
      )}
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

const DEFAULT_ADMISSIONS_ADMIN_CFG = {
  process_badge: 'Step-by-Step Admissions Process',
  process_heading: 'From Shortlisting to Confirmed Admission',
  docs_title: 'Required Document Checklist',
  docs_items: [
    'Marksheets (Class 10, Class 12 / Graduation / Previous 2 Years Report Cards)',
    'Entrance Exam Scorecards (JEE, GATE, CAT, XAT, CMAT, MAT)',
    'Transfer Certificate (TC), Migration & Character Certificate',
    'Identity Proof (Aadhaar / Passport) & Passport-size Photographs',
  ],
  scholarships_title: 'Scholarships & Fee Waivers',
  scholarships_items: [
    'Merit-Cum-Means Scholarships for top entrance rankers & board toppers',
    'Partner Institution Tuition Waivers & Early-Bird Fee Concessions',
    'Sports, Cultural & Defence Personnel Quota Scholarships',
    'Education Loan & Zero-Cost EMI Guidance via Partner Banks',
  ],
};

export const EditorialPagesCrudAdmin: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [aboutCfgId, setAboutCfgId] = useState<number | null>(null);
  const [aboutCfg, setAboutCfg] = useState(DEFAULT_ABOUT_CONFIG);
  const [aboutMsg, setAboutMsg] = useState('');
  const [admCfgId, setAdmCfgId] = useState<number | null>(null);
  const [admCfg, setAdmCfg] = useState(DEFAULT_ADMISSIONS_ADMIN_CFG);
  const [admMsg, setAdmMsg] = useState('');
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
      setRows(list.filter((x: any) => x.slug !== 'about-us-page-config' && x.slug !== 'admissions-guide-page-config'));
      const cfgRow = list.find((x: any) => x.slug === 'about-us-page-config');
      if (cfgRow) {
        setAboutCfgId(cfgRow.id);
        try {
          const parsed = JSON.parse(cfgRow.body || '{}');
          setAboutCfg({ ...DEFAULT_ABOUT_CONFIG, ...parsed });
        } catch {}
      }
      const admRow = list.find((x: any) => x.slug === 'admissions-guide-page-config');
      if (admRow) {
        setAdmCfgId(admRow.id);
        try {
          const parsed = JSON.parse(admRow.body || '{}');
          setAdmCfg({ ...DEFAULT_ADMISSIONS_ADMIN_CFG, ...parsed });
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

  const handleSaveAdmissionsPage = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdmMsg('');
    const payload = {
      kind: 'guide',
      title: 'Admissions Guide Page Configuration',
      slug: 'admissions-guide-page-config',
      summary: admCfg.process_heading,
      body: JSON.stringify(admCfg),
      is_published: true,
    };
    if (admCfgId) {
      await api.patch(`/sections/editorial-content/${admCfgId}/`, payload);
    } else {
      const res = await api.post('/sections/editorial-content/', payload);
      setAdmCfgId(res.data?.id || null);
    }
    setAdmMsg('Admissions Guide cards updated live on /admissions!');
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

      {/* Live Admissions Guide Page Manipulator */}
      <form onSubmit={handleSaveAdmissionsPage} className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-[#0f1e3d]">Admissions Guide Page Editor (/admissions)</h3>
            <p className="text-[11px] text-slate-500">Edit Process, Document Checklist &amp; Scholarships cards live.</p>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer">
            Save Admissions Guide
          </button>
        </div>
        {admMsg && <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 font-semibold">{admMsg}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Process Heading</label>
            <input value={admCfg.process_heading} onChange={(e) => setAdmCfg({ ...admCfg, process_heading: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Process Badge</label>
            <input value={admCfg.process_badge} onChange={(e) => setAdmCfg({ ...admCfg, process_badge: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Document Checklist Title</label>
            <input value={admCfg.docs_title} onChange={(e) => setAdmCfg({ ...admCfg, docs_title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 mb-2" />
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Checklist Items (one per line)</label>
            <textarea
              rows={4}
              value={admCfg.docs_items.join('\n')}
              onChange={(e) => setAdmCfg({ ...admCfg, docs_items: e.target.value.split('\n').filter(Boolean) })}
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Scholarships Card Title</label>
            <input value={admCfg.scholarships_title} onChange={(e) => setAdmCfg({ ...admCfg, scholarships_title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 mb-2" />
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Scholarship Items (one per line)</label>
            <textarea
              rows={4}
              value={admCfg.scholarships_items.join('\n')}
              onChange={(e) => setAdmCfg({ ...admCfg, scholarships_items: e.target.value.split('\n').filter(Boolean) })}
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5"
            />
          </div>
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
              https://www.admissionquest.com/{previewRow._kind === 'college' ? 'college' : 'boarding-school'}/{previewRow.slug}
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


/* ------------------------------------------------------------------ */
/* 12. LEGAL PAGES MANAGER (PRIVACY, TERMS, REFUND)                    */
/* ------------------------------------------------------------------ */
const DEFAULT_LEGAL_DOCS: Record<string, { title: string; subtitle?: string; path: string; clauses: { title: string; text: string }[] }> = {
  'legal-privacy': {
    title: 'Privacy Policy',
    path: '/privacy',
    clauses: [
      {
        title: 'Information We Collect',
        text: 'When students, parents, or institution owners use AdmissionQuest, we collect names, verified mobile numbers, official email addresses, academic stream preferences, and city of residence. For institutions, we collect registration certificates and official accreditation IDs.',
      },
      {
        title: 'Student & Child Data Protection',
        text: 'In compliance with child data privacy standards and the Digital Personal Data Protection Act, student profiles are never sold, rented, or broadcast to unauthorized third parties. Lead contact details (phone numbers and emails) are strictly masked on free institution views and only unlocked for verified subscribed partners.',
      },
    ],
  },
  'legal-terms': {
    title: 'Terms Of Service',
    path: '/terms',
    clauses: [
      {
        title: 'Platform Usage & Verified Listings',
        text: 'AdmissionQuest provides verified institutional profiles, fee benchmarks, and counselling workflows. Institution owners are responsible for submitting accurate academic, fee, and placement records subject to Super Admin moderation.',
      },
      {
        title: 'Subscription & Lead Access',
        text: 'Paid institutional plans unlock direct enquiry contact details, analytics, and priority placement. Sharing or reselling student lead data outside institutional admissions is strictly prohibited.',
      },
    ],
  },
  'legal-refund': {
    title: 'Refund Policy',
    path: '/refund',
    clauses: [
      {
        title: 'Subscription Cancellation & Refunds',
        text: 'Institutional subscription plans may be cancelled prior to the next billing cycle. Refunds for duplicate charges or verified technical billing errors are processed within 7–10 business days to the original payment method.',
      },
    ],
  },
};

export const LegalPagesManagerAdmin: React.FC = () => {
  const [activeSlug, setActiveSlug] = useState<'legal-privacy' | 'legal-terms' | 'legal-refund'>('legal-privacy');
  const [docs, setDocs] = useState(DEFAULT_LEGAL_DOCS);
  const [recordIds, setRecordIds] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api
      .get('/sections/editorial/?kind=legal')
      .then((res) => {
        const rows = Array.isArray(res.data) ? res.data : res.data?.results || [];
        const nextDocs = { ...DEFAULT_LEGAL_DOCS };
        const nextIds: Record<string, number> = {};
        for (const r of rows) {
          if (r.slug && nextDocs[r.slug]) {
            nextIds[r.slug] = r.id;
            try {
              const parsed = JSON.parse(r.body || '{}');
              if (Array.isArray(parsed.clauses)) {
                nextDocs[r.slug] = {
                  ...nextDocs[r.slug],
                  title: r.title || nextDocs[r.slug].title,
                  subtitle: r.summary && !String(r.summary).startsWith('Legal policy document for /') ? r.summary : (nextDocs[r.slug] as any).subtitle || '',
                  clauses: parsed.clauses,
                };
              }
            } catch {}
          }
        }
        setDocs(nextDocs);
        setRecordIds(nextIds);
      })
      .catch(() => {});
  }, []);

  const current = docs[activeSlug];

  const updateCurrent = (patch: Partial<typeof current>) => {
    setDocs((prev) => ({ ...prev, [activeSlug]: { ...prev[activeSlug], ...patch } }));
  };

  const saveDoc = async () => {
    setSaving(true);
    setMsg('');
    try {
      const payload = {
        kind: 'legal',
        title: current.title,
        slug: activeSlug,
        summary: (current as any).subtitle || `Legal policy document for ${current.path}`,
        body: JSON.stringify({ clauses: current.clauses }),
        is_published: true,
      };
      if (recordIds[activeSlug]) {
        await api.patch(`/sections/editorial/${recordIds[activeSlug]}/`, payload);
      } else {
        const res = await api.post('/sections/editorial/', payload);
        if (res.data?.id) setRecordIds((p) => ({ ...p, [activeSlug]: res.data.id }));
      }
      setMsg(`Saved ${current.title}!`);
    } catch {
      setMsg('Could not save legal document.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Pages &amp; Legal Content Manager</h2>
          <p className="text-xs text-slate-500">Directly control and update the Privacy Policy, Terms of Service, and Refund &amp; Cancellation rules.</p>
        </div>
        <div className="flex items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
          <a href={current.path} target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">
            Preview Live {current.path} ↗
          </a>
          <button
            type="button"
            onClick={async () => {
              if (!window.confirm(`Reset ${DEFAULT_LEGAL_DOCS[activeSlug].title} to default and save?`)) return;
              const def = DEFAULT_LEGAL_DOCS[activeSlug];
              setDocs((prev) => ({ ...prev, [activeSlug]: def }));
              setSaving(true);
              try {
                const payload = {
                  kind: 'legal',
                  title: def.title,
                  slug: activeSlug,
                  summary: `Legal policy document for ${def.path}`,
                  body: JSON.stringify({ clauses: def.clauses }),
                  is_published: true,
                };
                if (recordIds[activeSlug]) {
                  await api.patch(`/sections/editorial/${recordIds[activeSlug]}/`, payload);
                } else {
                  const res = await api.post('/sections/editorial/', payload);
                  if (res.data?.id) setRecordIds((p) => ({ ...p, [activeSlug]: res.data.id }));
                }
                setMsg(`Reset ${def.title} to default!`);
              } catch {
                setMsg('Could not reset legal document.');
              } finally {
                setSaving(false);
              }
            }}
            className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 cursor-pointer"
          >
            Reset to Default
          </button>
          <button type="button" onClick={saveDoc} disabled={saving} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer">
            {saving ? 'Saving...' : 'Save Document'}
          </button>
        </div>
      </div>

      <div className="flex border-b border-slate-200 gap-6 text-xs font-semibold">
        {[
          { slug: 'legal-privacy', label: 'Privacy Policy (/privacy)' },
          { slug: 'legal-terms', label: 'Terms Of Service (/terms)' },
          { slug: 'legal-refund', label: 'Refund Policy (/refund)' },
        ].map((t) => (
          <button
            key={t.slug}
            type="button"
            onClick={() => setActiveSlug(t.slug as any)}
            className={`pb-2.5 border-b-2 cursor-pointer transition ${
              activeSlug === t.slug ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="border border-slate-200 rounded-2xl p-5 space-y-4 bg-slate-50/40">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full max-w-sm">
            <label className="block text-xs font-bold text-slate-700 mb-1">Document Title</label>
            <input
              value={current.title}
              onChange={(e) => updateCurrent({ title: e.target.value })}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold"
            />
          </div>
          <div className="w-full max-w-md">
            <label className="block text-xs font-bold text-slate-700 mb-1">Banner Subtitle</label>
            <input
              value={(current as any).subtitle || ''}
              onChange={(e) => updateCurrent({ subtitle: e.target.value } as any)}
              placeholder="Short subtitle shown in the centered header banner"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700"
            />
          </div>
          <button
            type="button"
            onClick={() => updateCurrent({ clauses: [...current.clauses, { title: 'New Policy Clause', text: '' }] })}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
          >
            + Add Clause / Section
          </button>
        </div>

        <div className="space-y-3">
          {current.clauses.map((cl, idx) => (
            <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-400">CLAUSE {idx + 1}</span>
                <button
                  type="button"
                  onClick={() => updateCurrent({ clauses: current.clauses.filter((_, k) => k !== idx) })}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Delete Section
                </button>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Clause Title</label>
                <input
                  value={cl.title}
                  onChange={(e) => {
                    const next = [...current.clauses];
                    next[idx] = { ...next[idx], title: e.target.value };
                    updateCurrent({ clauses: next });
                  }}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Clause Text / Policy Terms</label>
                <textarea
                  rows={3}
                  value={cl.text}
                  onChange={(e) => {
                    const next = [...current.clauses];
                    next[idx] = { ...next[idx], text: e.target.value };
                    updateCurrent({ clauses: next });
                  }}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 13. FAQS, ABOUT & HOMEPAGE MEDIA MANAGER                            */
/* ------------------------------------------------------------------ */
const DEFAULT_FAQS = [
  { id: '1', category: 'Admissions & Shortlisting', question: 'How does AdmissionQuest help students shortlist colleges and schools?', answer: 'Students and parents can compare Engineering Colleges, Management B-Schools, and Boarding Schools across verified fee structures, cutoffs, placement packages, and campus facilities, or request free counselling.' },
  { id: '2', category: 'Fees & Costs', question: 'Are college and boarding school fees verified on AdmissionQuest?', answer: 'Yes. We track disclosed annual tuition, hostel, and residential fees and display transparent fee bands so families can evaluate total ROI before applying.' },
  { id: '3', category: 'School Rankings', question: 'How are Top 20 rankings and ratings computed?', answer: 'Rankings are computed transparently from verified academic outcomes, placement records, student-teacher ratios, infrastructure completeness, and authentic parent/student reviews. No institution can pay to inflate rankings.' },
  { id: '4', category: 'School Owners', question: 'What is the difference between Free and Paid institution profiles?', answer: 'Free profiles include verified directory listing and lead notifications with masked contact details. Paid subscription plans unlock full student phone numbers, email addresses, CRM pipeline tools, and export features.' },
  { id: '5', category: 'Counselling & Support', question: 'How do I book a 1-on-1 admission counselling session?', answer: 'Click Request Counselling on any institution page or visit /counselling to connect with an AdmissionQuest advisor for personalized shortlisting.' },
];

export const FaqsManagerAdmin: React.FC = () => {
  const [faqs, setFaqs] = useState<any[]>(DEFAULT_FAQS);
  const [instFaqs, setInstFaqs] = useState<any[]>([]);
  const [scopeFilter, setScopeFilter] = useState<'all' | 'homepage' | 'college' | 'boarding'>('all');
  const [instSearch, setInstSearch] = useState('');
  const [recordId, setRecordId] = useState<number | null>(null);
  const [catFilter, setCatFilter] = useState('All');
  const [editingFaq, setEditingFaq] = useState<any | null>(null);
  const [msg, setMsg] = useState('');

  const loadAllFaqs = useCallback(async () => {
    try {
      const [edRes, colFaqRes, bsFaqRes] = await Promise.all([
        api.get('/sections/editorial/?kind=faq').catch(() => ({ data: [] })),
        api.get('/faqs/?page_size=200').catch(() => ({ data: [] })),
        api.get('/boarding-school-faqs/?page_size=200').catch(() => ({ data: [] })),
      ]);
      const rows = Array.isArray(edRes.data) ? edRes.data : edRes.data?.results || [];
      const match = rows.find((r: any) => r.slug === 'platform-faqs-config') || rows[0];
      if (match) {
        setRecordId(match.id);
        try {
          const parsed = JSON.parse(match.body || '[]');
          if (Array.isArray(parsed) && parsed.length) setFaqs(parsed);
        } catch {}
      }
      const cList = (Array.isArray(colFaqRes.data) ? colFaqRes.data : colFaqRes.data?.results || []).map((x: any) => ({ ...x, _scope: 'college' }));
      const bList = (Array.isArray(bsFaqRes.data) ? bsFaqRes.data : bsFaqRes.data?.results || []).map((x: any) => ({ ...x, _scope: 'boarding' }));
      setInstFaqs([...cList, ...bList]);
    } catch {}
  }, []);

  useEffect(() => {
    loadAllFaqs();
  }, [loadAllFaqs]);

  const persistFaqs = async (nextFaqs: any[], notice: string) => {
    setFaqs(nextFaqs);
    try {
      const payload = {
        kind: 'faq',
        title: 'Platform FAQs',
        slug: 'platform-faqs-config',
        summary: 'Frequently Asked Questions across AdmissionQuest',
        body: JSON.stringify(nextFaqs),
        is_published: true,
      };
      if (recordId) {
        await api.patch(`/sections/editorial/${recordId}/`, payload);
      } else {
        const res = await api.post('/sections/editorial/', payload);
        if (res.data?.id) setRecordId(res.data.id);
      }
      setMsg(notice);
    } catch {
      setMsg('Failed to save FAQs.');
    }
  };

  const CATEGORIES = ['All', 'Admissions & Shortlisting', 'Fees & Costs', 'School Rankings', 'School Owners', 'Counselling & Support', 'General'];
  const visibleHomepage = (scopeFilter === 'all' || scopeFilter === 'homepage')
    ? (catFilter === 'All' ? faqs : faqs.filter((f) => f.category === catFilter)).filter((f) => !instSearch.trim() || `${f.question} ${f.answer}`.toLowerCase().includes(instSearch.toLowerCase()))
    : [];
  const visibleInst = instFaqs.filter((f) => {
    if (scopeFilter === 'homepage') return false;
    if (scopeFilter === 'college' && f._scope !== 'college') return false;
    if (scopeFilter === 'boarding' && f._scope !== 'boarding') return false;
    if (instSearch.trim()) {
      return `${f.question} ${f.answer} ${f.college_name || f.school_name || ''}`.toLowerCase().includes(instSearch.toLowerCase());
    }
    return true;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">FAQs, About &amp; Homepage Media ({visibleHomepage.length + visibleInst.length})</h2>
          <p className="text-xs text-slate-500">Filter by Homepage, College, or Boarding School FAQs — Add, Edit, Read &amp; Delete in real time.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
          <button
            type="button"
            onClick={() => persistFaqs(DEFAULT_FAQS, 'Reset Homepage FAQs to default!')}
            className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={() => setEditingFaq({ id: null, category: 'Admissions & Shortlisting', question: '', answer: '' })}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            + Add New Question
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            ['all', `All FAQs (${faqs.length + instFaqs.length})`],
            ['homepage', `Homepage FAQs (${faqs.length})`],
            ['college', `College FAQs (${instFaqs.filter((x) => x._scope === 'college').length})`],
            ['boarding', `Boarding School FAQs (${instFaqs.filter((x) => x._scope === 'boarding').length})`],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScopeFilter(id as any)}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer font-semibold ${
                scopeFilter === id ? 'bg-[#0f1e3d] text-white border-[#0f1e3d]' : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          value={instSearch}
          onChange={(e) => setInstSearch(e.target.value)}
          placeholder="Search question, answer, or institution..."
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64"
        />
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCatFilter(c)}
            className={`px-3 py-1.5 rounded-full border cursor-pointer font-semibold ${
              catFilter === c ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {editingFaq && (
        <div className="border border-blue-200 bg-blue-50/40 rounded-xl p-4 space-y-3 text-xs">
          <div className="font-bold text-slate-900">{editingFaq.id ? 'Edit FAQ' : 'Add New FAQ'}</div>
          <select
            value={editingFaq.category}
            onChange={(e) => setEditingFaq({ ...editingFaq, category: e.target.value })}
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2"
          >
            {CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            value={editingFaq.question}
            onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })}
            placeholder="Question..."
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2"
          />
          <textarea
            rows={3}
            value={editingFaq.answer}
            onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })}
            placeholder="Answer..."
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if (!editingFaq.question.trim()) return;
                const next = editingFaq.id
                  ? faqs.map((f) => (f.id === editingFaq.id ? editingFaq : f))
                  : [...faqs, { ...editingFaq, id: String(Date.now()) }];
                persistFaqs(next, editingFaq.id ? 'FAQ updated!' : 'FAQ added!');
                setEditingFaq(null);
              }}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
            >
              Save FAQ
            </button>
            <button type="button" onClick={() => setEditingFaq(null)} className="px-4 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 cursor-pointer">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {visibleHomepage.map((fq) => (
          <div key={`hp-${fq.id}`} className="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4 bg-white">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase">Homepage</span>
                <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">{fq.category}</span>
              </div>
              <div className="text-sm font-bold text-slate-900">{fq.question}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{fq.answer}</p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button type="button" onClick={() => setEditingFaq(fq)} className="px-3 py-1 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer">
                Edit
              </button>
              <button
                type="button"
                onClick={() => persistFaqs(faqs.filter((f) => f.id !== fq.id), 'FAQ deleted!')}
                className="px-3 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {visibleInst.map((fq) => (
          <div key={`${fq._scope}-${fq.id}`} className="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4 bg-white">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase">
                  {fq._scope === 'college' ? 'College FAQ' : 'Boarding School FAQ'}
                </span>
                {(fq.college_name || fq.school_name) && (
                  <span className="text-[11px] font-semibold text-slate-500">{fq.college_name || fq.school_name}</span>
                )}
              </div>
              <div className="text-sm font-bold text-slate-900">{fq.question}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{fq.answer}</p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  const nextQ = window.prompt('Edit Question:', fq.question);
                  if (nextQ === null) return;
                  const nextA = window.prompt('Edit Answer:', fq.answer);
                  if (nextA === null) return;
                  const ep = fq._scope === 'college' ? `/faqs/${fq.id}/` : `/boarding-school-faqs/${fq.id}/`;
                  await api.patch(ep, { question: nextQ, answer: nextA });
                  setMsg('Institution FAQ updated!');
                  loadAllFaqs();
                }}
                className="px-3 py-1 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Delete this institution FAQ?')) return;
                  const ep = fq._scope === 'college' ? `/faqs/${fq.id}/` : `/boarding-school-faqs/${fq.id}/`;
                  await api.delete(ep);
                  setMsg('Institution FAQ deleted!');
                  loadAllFaqs();
                }}
                className="px-3 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {visibleHomepage.length === 0 && visibleInst.length === 0 && (
          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">No FAQs match the selected filter.</div>
        )}
      </div>
    </div>
  );
};


/* ------------------------------------------------------------------ */
/* 14. NOTIFICATION HISTORY & AUDIT LOGS                               */
/* ------------------------------------------------------------------ */
export const NotificationHistoryAdmin: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/auth/notifications/');
      setItems(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = items.filter((n) => {
    if (filter === 'unread' && n.is_read) return false;
    if (filter === 'read' && !n.is_read) return false;
    if (search.trim()) {
      return `${n.title} ${n.body} ${n.link || ''}`.toLowerCase().includes(search.toLowerCase());
    }
    return true;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Notification History ({items.length})</h2>
          <p className="text-xs text-slate-500">Complete log of all Super Admin notifications, approvals, and leads with CSV/JSON export.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
          <DataActionsBar rows={filtered} filename="notification_history" title="Notification History" onRefresh={load} />
          <button
            type="button"
            onClick={async () => {
              await api.post('/auth/notifications/mark-all-read/');
              setMsg('All notifications marked read.');
              load();
            }}
            className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            Mark All Read
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notifications..."
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs flex-1 min-w-[200px]"
        />
        {(['all', 'unread', 'read'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
              filter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No notifications matching filter.</div>
        ) : (
          filtered.map((n) => (
            <div key={n.id} className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${n.is_read ? 'bg-white border-slate-200' : 'bg-blue-50/50 border-blue-200'}`}>
              <div>
                <div className="font-bold text-slate-900">{n.title}</div>
                <p className="text-slate-600 mt-0.5">{n.body}</p>
                <div className="text-[10px] text-slate-400 mt-1">{new Date(n.created_at).toLocaleString()} · {n.is_read ? 'Read' : 'Unread'}</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={async () => {
                      await api.patch(`/auth/notifications/${n.id}/`, { is_read: true });
                      load();
                    }}
                    className="px-2.5 py-1 rounded bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await api.delete(`/auth/notifications/${n.id}/`);
                    load();
                  }}
                  className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};


/* ------------------------------------------------------------------ */
/* 15. ALL INSTITUTIONS FULL DATA (INCLUDING HIDDEN / DRAFT / ARCHIVED)*/
/* ------------------------------------------------------------------ */
export const AllInstitutionsFullDataAdmin: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [kindFilter, setKindFilter] = useState<'all' | 'college' | 'boarding_school'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, bRes] = await Promise.all([
        api.get(`/colleges/?page_size=5000&include_hidden=1&_t=${Date.now()}`).catch(() => ({ data: { results: [] } })),
        api.get(`/boarding-schools/?page_size=5000&include_hidden=1&_t=${Date.now()}`).catch(() => ({ data: { results: [] } })),
      ]);
      const cList = (Array.isArray(cRes.data) ? cRes.data : cRes.data?.results || []).map((c: any) => ({
        ...c,
        _kind: 'college',
      }));
      const bList = (Array.isArray(bRes.data) ? bRes.data : bRes.data?.results || []).map((b: any) => ({
        ...b,
        _kind: 'boarding_school',
      }));
      setRows([...cList, ...bList]);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = rows.filter((r) => {
    if (kindFilter !== 'all' && r._kind !== kindFilter) return false;
    const st = (r.status || 'published').toLowerCase();
    if (statusFilter !== 'all' && st !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${r.name} ${r.slug} ${r.city || ''} ${r.state || ''} ${r.phone || ''} ${r.email || ''}`.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">All Institutions Full Data — Including Hidden ({filtered.length})</h2>
          <p className="text-xs text-slate-500">Shows every College and Boarding School (published, draft, hidden, or archived) with full contact, fee, and address records.</p>
        </div>
        <div className="flex items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
          <DataActionsBar rows={filtered} filename="all_institutions_full_data" title="All Institutions Full Data" onRefresh={load} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, slug, city, phone, email..."
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs flex-1 min-w-[220px]"
        />
        <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value as any)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
          <option value="all">All Types</option>
          <option value="college">Colleges</option>
          <option value="boarding_school">Boarding Schools</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
          <option value="all">All Statuses (Incl. Hidden)</option>
          <option value="published">Published</option>
          <option value="draft">Draft / Hidden</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Institution</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Contact (Phone / Email / Web)</th>
              <th className="px-3 py-2">Location &amp; Address</th>
              <th className="px-3 py-2">Fees &amp; Rating</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">Loading all institutions...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">No institutions found.</td></tr>
            ) : (
              filtered.slice(0, 120).map((r) => {
                const st = r.status || 'published';
                const ep = r._kind === 'college' ? `/colleges/${r.id}/` : `/boarding-schools/${r.id}/`;
                return (
                  <tr key={`${r._kind}-${r.id}`} className="hover:bg-slate-50 align-top">
                    <td className="px-3 py-2.5 min-w-[200px]">
                      <div className="font-bold text-slate-900">{r.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{r.slug}</div>
                      <div className="text-[10px] text-blue-600 capitalize">{r._kind.replace('_', ' ')}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${st === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                        {st}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-600 min-w-[190px]">
                      <div><b>Phone:</b> {r.phone || '—'}</div>
                      <div><b>Email:</b> {r.email || '—'}</div>
                      <div className="truncate max-w-[200px]"><b>Web:</b> {r.website || '—'}</div>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-600 min-w-[180px]">
                      <div>{[r.city, r.state].filter(Boolean).join(', ') || '—'}</div>
                      <div className="text-[10px] text-slate-400">{r.address || '—'}</div>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-600">
                      <div><b>Rating:</b> ★ {r.rating ?? 0}</div>
                      <div><b>Min Fee:</b> {r.annual_fee_min_inr ? `₹${r.annual_fee_min_inr}` : '—'}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={async () => {
                          const nextStatus = st === 'published' ? 'draft' : 'published';
                          await api.patch(ep, { status: nextStatus });
                          setRows((prev) => prev.map((x) => (x.id === r.id && x._kind === r._kind ? { ...x, status: nextStatus } : x)));
                          setMsg(`${r.name} is now ${nextStatus}.`);
                        }}
                        className="px-2 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold cursor-pointer"
                      >
                        {st === 'published' ? 'Hide (Draft)' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Delete "${r.name}"?`)) return;
                          await api.delete(ep);
                          setRows((prev) => prev.filter((x) => !(x.id === r.id && x._kind === r._kind)));
                          setMsg(`Deleted ${r.name}.`);
                        }}
                        className="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
