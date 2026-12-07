'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

const SEO_VARIABLES = [
  '{school_name}',
  '{city}',
  '{state}',
  '{category}',
  '{ownership}',
  '{established_year}',
  '{boards_or_streams}',
  '{admission_session}',
];

function resolveSeoTemplate(tpl: string, item: any): string {
  if (!tpl) return '';
  const isSchool = item?._kind === 'boarding_school';
  const categoryLabel = isSchool
    ? 'Boarding School'
    : Array.isArray(item?.sections) && item.sections.length
    ? item.sections.map((s: string) => s.charAt(0).toUpperCase() + s.slice(1)).join(' & ')
    : 'College';
  const boardsOrStreams = isSchool
    ? (Array.isArray(item?.boards) ? item.boards.join(', ') : item?.boards || 'CBSE')
    : (item?.streams || categoryLabel);
  return tpl
    .replaceAll('{school_name}', item?.name || '')
    .replaceAll('{city}', item?.city || '')
    .replaceAll('{state}', item?.state || '')
    .replaceAll('{category}', categoryLabel)
    .replaceAll('{ownership}', item?.ownership || 'Private')
    .replaceAll('{established_year}', item?.established_year ? String(item.established_year) : '')
    .replaceAll('{boards_or_streams}', boardsOrStreams)
    .replaceAll('{admission_session}', item?.academic_session || '2026-27')
    .replace(/\s+/g, ' ')
    .trim();
}

export const SchoolSeoTitlesAdmin: React.FC = () => {
  const [category, setCategory] = useState<'all' | 'engineering' | 'management' | 'boarding_school'>('all');
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'custom' | 'default'>('all');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  // Default template state (persisted in ListingPageSEO page_key='default_institution_seo')
  const [tplRecordId, setTplRecordId] = useState<number | null>(null);
  const [tplTitle, setTplTitle] = useState('{school_name} in {city}, {state} | AdmissionQuest');
  const [tplDesc, setTplDesc] = useState('Explore {school_name} in {city}, {state}, including fees, {boards_or_streams}, campus facilities, and {admission_session} admission information.');
  const [tplFocusField, setTplFocusField] = useState<'title' | 'desc'>('title');
  const [previewItemIdx, setPreviewItemIdx] = useState(0);

  // Editing modal/drawer for individual institution
  const [editing, setEditing] = useState<any | null>(null);
  const [historyRows, setHistoryRows] = useState<any[]>([]);
  const [historyTitle, setHistoryTitle] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [editFocusField, setEditFocusField] = useState<'title' | 'desc'>('title');
  const titleInputRef = useRef<HTMLInputElement>(null);
  const descInputRef = useRef<HTMLTextAreaElement>(null);
  const [form, setForm] = useState({
    seo_title: '',
    seo_description: '',
    focus_keyword: '',
    canonical_url: '',
    meta_robots: 'index, follow',
  });
  const [saving, setSaving] = useState(false);

  const loadDefaultTemplate = useCallback(async () => {
    try {
      const res = await api.get('/sections/seo-pages/?page_key=default_institution_seo');
      const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
      const rec = list.find((x: any) => x.page_key === 'default_institution_seo');
      if (rec) {
        setTplRecordId(rec.id);
        if (rec.seo_title) setTplTitle(rec.seo_title);
        if (rec.seo_description) setTplDesc(rec.seo_description);
      }
    } catch {}
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (category === 'boarding_school') {
        const p = new URLSearchParams({ page: String(page), page_size: '30' });
        if (search.trim()) p.set('search', search.trim());
        const res = await api.get(`/boarding-schools/?${p.toString()}`);
        const list = (res.data?.results || res.data || []).map((s: any) => ({ ...s, _kind: 'boarding_school' }));
        setRows(list);
        setTotalCount(res.data?.count ?? list.length);
      } else {
        const p = new URLSearchParams({ page: String(page), page_size: '30' });
        if (search.trim()) p.set('search', search.trim());
        if (category === 'engineering' || category === 'management') p.set('section', category);
        const [cRes, bRes] = await Promise.all([
          api.get(`/colleges/?${p.toString()}`),
          category === 'all' && page === 1
            ? api.get(`/boarding-schools/?page=1&page_size=20${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ''}`).catch(() => ({ data: { results: [] } }))
            : Promise.resolve({ data: { results: [], count: 0 } }),
        ]);
        const cList = (cRes.data?.results || cRes.data || []).map((c: any) => ({ ...c, _kind: 'college' }));
        const bList = (bRes.data?.results || []).map((s: any) => ({ ...s, _kind: 'boarding_school' }));
        setRows([...bList, ...cList]);
        setTotalCount((cRes.data?.count ?? cList.length) + (bRes.data?.count ?? bList.length));
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [category, search, page]);

  useEffect(() => {
    loadDefaultTemplate();
    load();
  }, [loadDefaultTemplate, load]);

  const saveDefaultTemplate = async () => {
    setMsg('');
    try {
      if (tplRecordId) {
        await api.patch(`/sections/seo-pages/${tplRecordId}/`, {
          seo_title: tplTitle,
          seo_description: tplDesc,
        });
      } else {
        const res = await api.post('/sections/seo-pages/', {
          page_key: 'default_institution_seo',
          url_path: '/institution-default-seo',
          seo_title: tplTitle,
          seo_description: tplDesc,
          status: 'published',
        });
        setTplRecordId(res.data?.id || null);
      }
      setMsg('Default SEO templates saved.');
    } catch {
      setMsg('Could not save default SEO template.');
    }
  };

  const insertVariableIntoTemplate = (v: string) => {
    if (tplFocusField === 'title') setTplTitle((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${v}`);
    else setTplDesc((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${v}`);
  };

  const insertVariableIntoEdit = (v: string) => {
    if (editFocusField === 'title') {
      const el = titleInputRef.current;
      if (el && typeof el.selectionStart === 'number') {
        const start = el.selectionStart;
        const end = el.selectionEnd ?? start;
        const next = form.seo_title.slice(0, start) + v + form.seo_title.slice(end);
        setForm({ ...form, seo_title: next });
      } else {
        setForm({ ...form, seo_title: `${form.seo_title}${form.seo_title ? ' ' : ''}${v}` });
      }
    } else {
      const el = descInputRef.current;
      if (el && typeof el.selectionStart === 'number') {
        const start = el.selectionStart;
        const end = el.selectionEnd ?? start;
        const next = form.seo_description.slice(0, start) + v + form.seo_description.slice(end);
        setForm({ ...form, seo_description: next });
      } else {
        setForm({ ...form, seo_description: `${form.seo_description}${form.seo_description ? ' ' : ''}${v}` });
      }
    }
  };

  const openEditor = async (item: any) => {
    setMsg('');
    setEditing(item);
    setForm({
      seo_title: item.seo_title || '',
      seo_description: item.seo_description || '',
      focus_keyword: item.focus_keyword || '',
      canonical_url: item.canonical_url || '',
      meta_robots: item.meta_robots || 'index, follow',
    });
    try {
      const ep = item._kind === 'boarding_school' ? `/boarding-schools/${item.slug || item.id}/` : `/colleges/${item.slug || item.id}/`;
      const [res, hRes] = await Promise.all([
        api.get(ep),
        api.get(`/sections/seo-versions/?entity_type=${item._kind}&entity_id=${item.id}`).catch(() => ({ data: [] })),
      ]);
      const d = res.data;
      setForm({
        seo_title: d.seo_title || '',
        seo_description: d.seo_description || '',
        focus_keyword: d.focus_keyword || '',
        canonical_url: d.canonical_url || '',
        meta_robots: d.meta_robots || 'index, follow',
      });
      setHistoryRows(Array.isArray(hRes.data) ? hRes.data : hRes.data?.results || []);
    } catch {}
  };

  const openHistory = async (entityType: string, entityId: number | string, label: string) => {
    setHistoryTitle(label);
    setShowHistory(true);
    try {
      const res = await api.get(`/sections/seo-versions/?entity_type=${entityType}&entity_id=${entityId}`);
      setHistoryRows(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {
      setHistoryRows([]);
    }
  };

  const handleRevertSeo = async (versionId: number) => {
    const res = await api.post(`/sections/seo-versions/${versionId}/revert/`);
    setMsg('Reverted SEO Title & Description to selected historical version.');
    if (editing && String(editing.id) === String(res.data?.entity_id)) {
      setForm((f) => ({
        ...f,
        seo_title: res.data?.seo_title || '',
        seo_description: res.data?.seo_description || '',
      }));
    }
    setShowHistory(false);
    loadDefaultTemplate();
    load();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setMsg('');
    try {
      const resolvedTitle = resolveSeoTemplate(form.seo_title, editing);
      const resolvedDesc = resolveSeoTemplate(form.seo_description, editing);
      const ep = editing._kind === 'boarding_school'
        ? `/boarding-schools/${editing.slug || editing.id}/`
        : `/colleges/${editing.slug || editing.id}/`;
      await api.patch(ep, {
        ...form,
        seo_title: resolvedTitle,
        seo_description: resolvedDesc,
      });
      setMsg(`SEO Title & Description saved for "${editing.name}".`);
      setEditing(null);
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.detail || 'Could not save SEO metadata.');
    } finally {
      setSaving(false);
    }
  };

  const applyTemplateToEditing = () => {
    if (!editing) return;
    setForm((f) => ({
      ...f,
      seo_title: resolveSeoTemplate(tplTitle, editing),
      seo_description: resolveSeoTemplate(tplDesc, editing),
      focus_keyword: f.focus_keyword || `${editing.name} ${editing.city || ''}`.trim(),
    }));
  };

  const previewTarget = rows[previewItemIdx] || rows[0] || {
    name: 'IIIT Delhi',
    slug: 'iiit-delhi',
    city: 'New Delhi',
    state: 'Delhi',
    sections: ['engineering'],
    ownership: 'Government',
    established_year: 2008,
  };
  const renderedTplTitle = resolveSeoTemplate(tplTitle, previewTarget);
  const renderedTplDesc = resolveSeoTemplate(tplDesc, previewTarget);

  const filtered = rows.filter((r) => {
    const hasCustom = Boolean((r.seo_title || '').trim() || (r.seo_description || '').trim());
    if (sourceFilter === 'custom' && !hasCustom) return false;
    if (sourceFilter === 'default' && hasCustom) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Default SEO Templates & Variables Card (GurukulGateway style) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Default SEO Templates &amp; School Variables</h2>
            <p className="text-xs text-slate-500">Click any variable chip below to insert it into the Title or Meta Description field.</p>
          </div>
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SEO_VARIABLES.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => insertVariableIntoTemplate(v)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-[11px] font-mono font-semibold text-slate-700 cursor-pointer"
            >
              {v}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                <span>SEO Title Template</span>
                <span className={renderedTplTitle.length > 60 ? 'text-amber-600' : 'text-emerald-700'}>{renderedTplTitle.length} / 60</span>
              </div>
              <input
                value={tplTitle}
                onFocus={() => setTplFocusField('title')}
                onChange={(e) => setTplTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                <span>SEO Meta Description Template</span>
                <span className={renderedTplDesc.length > 160 ? 'text-amber-600' : 'text-emerald-700'}>{renderedTplDesc.length} / 160</span>
              </div>
              <textarea
                rows={3}
                value={tplDesc}
                onFocus={() => setTplFocusField('desc')}
                onChange={(e) => setTplDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={saveDefaultTemplate} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
                Save Default Templates
              </button>
              {tplRecordId && (
                <button type="button" onClick={() => openHistory('listing', tplRecordId, 'Default SEO Template')} className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold cursor-pointer">
                  History &amp; Revert
                </button>
              )}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700">Preview with school / college</span>
              <select
                value={previewItemIdx}
                onChange={(e) => setPreviewItemIdx(Number(e.target.value))}
                className="px-2.5 py-1 rounded border border-slate-300 text-xs bg-white max-w-[240px]"
              >
                {rows.map((r, i) => (
                  <option key={`${r._kind}-${r.id}`} value={i}>{r.name}</option>
                ))}
              </select>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
              <div className="text-[10px] text-emerald-700 truncate">
                https://admission-quest.vercel.app/{previewTarget._kind === 'boarding_school' ? 'boarding-school' : 'college'}/{previewTarget.slug}
              </div>
              <div className="text-sm font-semibold text-blue-700 leading-snug">{renderedTplTitle}</div>
              <div className="text-xs text-slate-600 leading-relaxed">{renderedTplDesc}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Per-Institution SEO Table & Editor */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">All Schools &amp; Colleges SEO ({totalCount})</h2>
            <p className="text-xs text-slate-500">Edit individual SEO Title &amp; Meta Description with live variable insertion.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
          <div className="flex flex-wrap gap-1">
            {[
              ['all', 'All Institutions'],
              ['engineering', 'Engineering'],
              ['management', 'Management'],
              ['boarding_school', 'Boarding Schools'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => { setCategory(id as any); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  category === id ? 'bg-[#0f1e3d] text-white' : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search school / college name, city, or slug..."
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white flex-1 min-w-[200px]"
          />
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value as any)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="all">All (Template &amp; Custom)</option>
            <option value="custom">Custom SEO Only</option>
            <option value="default">Using Auto Default</option>
          </select>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="border-2 border-indigo-200 bg-indigo-50/40 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Editing SEO · {editing._kind === 'boarding_school' ? 'Boarding School' : 'College'}
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{editing.name} ({[editing.city, editing.state].filter(Boolean).join(', ')})</h3>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={applyTemplateToEditing} className="px-3 py-1.5 rounded-lg bg-white border border-indigo-300 text-indigo-700 text-xs font-semibold cursor-pointer">
                  Apply Default Template
                </button>
                <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs cursor-pointer">
                  Cancel
                </button>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-600 mb-1">Insert Variable for {editing.name}:</div>
              <div className="flex flex-wrap gap-1.5">
                {SEO_VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVariableIntoEdit(v)}
                    className="px-2 py-1 rounded border border-indigo-200 bg-white hover:bg-indigo-100 text-[11px] font-mono font-semibold text-indigo-700 cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                    <span>SEO Title</span>
                    <span className={resolveSeoTemplate(form.seo_title, editing).length > 60 ? 'text-amber-600' : 'text-emerald-700'}>
                      {resolveSeoTemplate(form.seo_title, editing).length} / 60
                    </span>
                  </div>
                  <input
                    ref={titleInputRef}
                    value={form.seo_title}
                    onFocus={() => setEditFocusField('title')}
                    onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
                    placeholder={resolveSeoTemplate(tplTitle, editing)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                    <span>SEO Meta Description</span>
                    <span className={resolveSeoTemplate(form.seo_description, editing).length > 160 ? 'text-amber-600' : 'text-emerald-700'}>
                      {resolveSeoTemplate(form.seo_description, editing).length} / 160
                    </span>
                  </div>
                  <textarea
                    ref={descInputRef}
                    rows={3}
                    value={form.seo_description}
                    onFocus={() => setEditFocusField('desc')}
                    onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
                    placeholder={resolveSeoTemplate(tplDesc, editing)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                </div>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
                  {saving ? 'Saving...' : 'Save SEO Title & Description'}
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Live Google Search Preview</div>
                <div className="text-[11px] text-emerald-700 truncate">
                  https://admission-quest.vercel.app/{editing._kind === 'boarding_school' ? 'boarding-school' : 'college'}/{editing.slug}
                </div>
                <div className="text-base font-semibold text-blue-700 leading-snug">
                  {resolveSeoTemplate(form.seo_title || tplTitle, editing)}
                </div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  {resolveSeoTemplate(form.seo_description || tplDesc, editing)}
                </div>
              </div>
            </div>
          </form>
        )}

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">School / College</th>
                <th className="px-3 py-2">City / State</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">SEO Title &amp; Description</th>
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Loading institutions...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No institutions match this filter.</td></tr>
              ) : (
                filtered.map((r) => {
                  const hasCustom = Boolean((r.seo_title || '').trim() || (r.seo_description || '').trim());
                  return (
                    <tr key={`${r._kind}-${r.id}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2">
                        <div className="font-bold text-slate-900">{r.name}</div>
                        <div className="text-[10px] text-slate-400">/{r._kind === 'boarding_school' ? 'boarding-school' : 'college'}/{r.slug}</div>
                      </td>
                      <td className="px-3 py-2 text-slate-600">{[r.city, r.state].filter(Boolean).join(', ') || '—'}</td>
                      <td className="px-3 py-2 capitalize">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
                          {r._kind === 'boarding_school' ? 'Boarding School' : (r.sections || ['college']).join(', ')}
                        </span>
                      </td>
                      <td className="px-3 py-2 max-w-md">
                        <div className="font-semibold text-slate-800 truncate">{r.seo_title || resolveSeoTemplate(tplTitle, r)}</div>
                        <div className="text-[11px] text-slate-500 truncate">{r.seo_description || resolveSeoTemplate(tplDesc, r)}</div>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${hasCustom ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                          {hasCustom ? 'Custom' : 'Template'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openHistory(r._kind, r.id, r.name)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-[11px] font-semibold cursor-pointer"
                        >
                          History / Revert
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditor(r)}
                          className="px-3 py-1.5 rounded-lg bg-[#0f1e3d] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Edit SEO
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>Showing {filtered.length} on page {page}</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 cursor-pointer">← Prev</button>
            <button type="button" onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded border border-slate-300 cursor-pointer">Next →</button>
          </div>
        </div>
      </div>
      {/* SEO History & 1-Click Revert Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">SEO Change History &amp; Revert</h3>
                <p className="text-[11px] text-slate-500">{historyTitle}</p>
              </div>
              <button type="button" onClick={() => setShowHistory(false)} className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">Close</button>
            </div>
            {historyRows.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No SEO change history recorded yet for this item.</p>
            ) : (
              <div className="space-y-2.5">
                {historyRows.map((h) => (
                  <div key={h.id} className="border border-slate-200 rounded-xl p-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-500">
                        {h.saved_by || 'Super Admin'} · {String(h.created_at || '').slice(0, 16).replace('T', ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRevertSeo(h.id)}
                        className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        ↺ Revert to This Version
                      </button>
                    </div>
                    <div className="font-bold text-slate-900">Title: {h.seo_title || '—'}</div>
                    <div className="text-slate-600">Desc: {h.seo_description || '—'}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
