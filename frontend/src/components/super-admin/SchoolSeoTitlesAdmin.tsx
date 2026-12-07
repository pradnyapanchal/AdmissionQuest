'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

export const SchoolSeoTitlesAdmin: React.FC = () => {
  const [category, setCategory] = useState<'all' | 'engineering' | 'management' | 'boarding_school'>('all');
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'custom' | 'default'>('all');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  // Editing modal/drawer
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({
    seo_title: '',
    seo_description: '',
    focus_keyword: '',
    canonical_url: '',
    meta_robots: 'index, follow',
  });
  const [saving, setSaving] = useState(false);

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
    load();
  }, [load]);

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
    // Fetch full detail to ensure seo_description/canonical_url/focus_keyword are loaded
    try {
      const ep = item._kind === 'boarding_school' ? `/boarding-schools/${item.slug || item.id}/` : `/colleges/${item.slug || item.id}/`;
      const res = await api.get(ep);
      const d = res.data;
      setForm({
        seo_title: d.seo_title || '',
        seo_description: d.seo_description || '',
        focus_keyword: d.focus_keyword || '',
        canonical_url: d.canonical_url || '',
        meta_robots: d.meta_robots || 'index, follow',
      });
    } catch {}
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setMsg('');
    try {
      const ep = editing._kind === 'boarding_school'
        ? `/boarding-schools/${editing.slug || editing.id}/`
        : `/colleges/${editing.slug || editing.id}/`;
      await api.patch(ep, form);
      setMsg(`SEO Title & Description saved for "${editing.name}".`);
      setEditing(null);
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.detail || 'Could not save SEO metadata.');
    } finally {
      setSaving(false);
    }
  };

  const applyTemplate = () => {
    if (!editing) return;
    const loc = [editing.city, editing.state].filter(Boolean).join(', ');
    setForm((f) => ({
      ...f,
      seo_title: `${editing.name}${loc ? ` in ${loc}` : ''} | Fees, Admissions & Reviews | AdmissionQuest`,
      seo_description: `Explore ${editing.name}${loc ? ` in ${loc}` : ''}: verified annual fees, courses, cutoffs, campus facilities, placements, and 2026–27 admission dates on AdmissionQuest.`,
      focus_keyword: f.focus_keyword || `${editing.name} ${editing.city || ''}`.trim(),
    }));
  };

  const filtered = rows.filter((r) => {
    const hasCustom = Boolean((r.seo_title || '').trim() || (r.seo_description || '').trim());
    if (sourceFilter === 'custom' && !hasCustom) return false;
    if (sourceFilter === 'default' && hasCustom) return false;
    return true;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">School &amp; College SEO Titles &amp; Descriptions ({totalCount})</h2>
          <p className="text-xs text-slate-500">
            Manage per-school and per-college SEO Title, Meta Description, Focus Keyword, Canonical URL, and live Google SERP preview.
          </p>
        </div>
        {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
      </div>

      {/* Category & Filter Bar */}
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

      {/* Editor Modal */}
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
              <button type="button" onClick={applyTemplate} className="px-3 py-1.5 rounded-lg bg-white border border-indigo-300 text-indigo-700 text-xs font-semibold cursor-pointer">
                Auto-Fill SEO Template
              </button>
              <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs cursor-pointer">
                Cancel
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                  <span>SEO Title</span>
                  <span className={form.seo_title.length > 60 ? 'text-amber-600' : 'text-emerald-700'}>{form.seo_title.length} / 60</span>
                </div>
                <input
                  value={form.seo_title}
                  onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
                  placeholder={`${editing.name} in ${editing.city || 'India'} | AdmissionQuest`}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                  <span>SEO Meta Description</span>
                  <span className={form.seo_description.length > 160 ? 'text-amber-600' : 'text-emerald-700'}>{form.seo_description.length} / 160</span>
                </div>
                <textarea
                  rows={3}
                  value={form.seo_description}
                  onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
                  placeholder={`Explore ${editing.name} fees, courses, facilities, and admissions...`}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={form.focus_keyword}
                  onChange={(e) => setForm({ ...form, focus_keyword: e.target.value })}
                  placeholder="Focus Keyword"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <input
                  value={form.canonical_url}
                  onChange={(e) => setForm({ ...form, canonical_url: e.target.value })}
                  placeholder="Canonical URL (optional)"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <select value={form.meta_robots} onChange={(e) => setForm({ ...form, meta_robots: e.target.value })} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                  <option value="index, follow">index, follow</option>
                  <option value="noindex, follow">noindex, follow</option>
                  <option value="noindex, nofollow">noindex, nofollow</option>
                </select>
              </div>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
                {saving ? 'Saving...' : 'Save SEO Title & Description'}
              </button>
            </div>

            {/* Live Google SERP Preview */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Live Google Search Preview</div>
              <div className="text-[11px] text-emerald-700 truncate">
                https://admission-quest.vercel.app/{editing._kind === 'boarding_school' ? 'boarding-school' : 'college'}/{editing.slug}
              </div>
              <div className="text-base font-semibold text-blue-700 leading-snug">
                {form.seo_title || `${editing.name} in ${editing.city || ''}, ${editing.state || ''} | AdmissionQuest`}
              </div>
              <div className="text-xs text-slate-600 leading-relaxed">
                {form.seo_description || `Explore ${editing.name} in ${editing.city || 'India'}, including verified fee structure, courses, campus facilities, and admission dates.`}
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Institutions SEO Table */}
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
                      <div className="font-semibold text-slate-800 truncate">{r.seo_title || `${r.name} in ${r.city || ''} | AdmissionQuest`}</div>
                      <div className="text-[11px] text-slate-500 truncate">{r.seo_description || 'Auto-generated from institution data'}</div>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${hasCustom ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {hasCustom ? 'Custom' : 'Template'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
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
  );
};
