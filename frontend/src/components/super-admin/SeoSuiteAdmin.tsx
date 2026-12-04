'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';

export const SeoSuiteAdmin: React.FC = () => {
  const [subTab, setSubTab] = useState<'audit' | 'redirects' | 'serp' | 'blogs' | 'vitals' | 'indexnow'>('audit');
  const [audit, setAudit] = useState<any>(null);
  const [redirects, setRedirects] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const [redirForm, setRedirForm] = useState({ old_path: '', new_path: '', status_code: 301 });
  const [serpTitle, setSerpTitle] = useState('IIIT Delhi: Fees, Cutoffs, Placements 2026 | AdmissionQuest');
  const [serpDesc, setSerpDesc] = useState('Explore IIIT Delhi B.Tech & M.Tech fees, JEE Main cutoffs, highest placement packages, campus facilities & verified reviews.');
  const [serpKw, setSerpKw] = useState('iiit delhi');
  const [serpSlug, setSerpSlug] = useState('/college/iiit-delhi');
  const [indexUrls, setIndexUrls] = useState('https://admissionquest.in/colleges\nhttps://admissionquest.in/boarding-schools');

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadAll() {
    try {
      const [a, r, b, v] = await Promise.all([
        api.get('/sections/seo-audit/').catch(() => ({ data: null })),
        api.get('/sections/slug-redirects/').catch(() => ({ data: [] })),
        api.get('/sections/blogs/').catch(() => ({ data: [] })),
        api.get('/sections/web-vitals/').catch(() => ({ data: null })),
      ]);
      setAudit(a.data);
      setRedirects(pick(r.data));
      setBlogs(pick(b.data));
      setVitals(v.data);
    } catch { /* ignore */ }
  }

  useEffect(() => {
    loadAll();
    const id = setInterval(loadAll, 15000);
    window.addEventListener('focus', loadAll);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', loadAll);
    };
  }, []);

  async function handleDeleteBlog(id: number) {
    if (!confirm(`Delete blog #${id}?`)) return;
    await api.delete(`/sections/blogs/${id}/`);
    setMsg(`Blog #${id} deleted.`);
    loadAll();
  }

  async function handleDeleteVital(id: number) {
    await api.delete(`/sections/web-vitals/${id}/`);
    loadAll();
  }

  async function handleAddRedirect(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/sections/slug-redirects/', redirForm);
    setRedirForm({ old_path: '', new_path: '', status_code: 301 });
    setMsg('Redirect rule saved.');
    loadAll();
  }

  async function handleDeleteRedirect(id: number) {
    await api.delete(`/sections/slug-redirects/${id}/`);
    loadAll();
  }

  async function handlePingIndexNow() {
    const res = await api.post('/sections/indexnow/', { urls: indexUrls });
    setMsg(`IndexNow submitted ${res.data?.submitted || 0} URLs (${res.data?.status}).`);
  }

  const kwLower = serpKw.trim().toLowerCase();
  const kwInTitle = kwLower && serpTitle.toLowerCase().includes(kwLower);
  const kwInDesc = kwLower && serpDesc.toLowerCase().includes(kwLower);
  const kwInSlug = kwLower && serpSlug.toLowerCase().includes(kwLower.replace(/\s+/g, '-'));

  return (
    <div className="space-y-4 text-xs text-slate-800">
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
        {[
          { id: 'audit', label: 'Duplicate & Cannibalization Audit' },
          { id: 'redirects', label: `301 / 410 Redirects (${redirects.length})` },
          { id: 'serp', label: 'SERP Preview & Keyword Checker' },
          { id: 'blogs', label: `SEO Blogs (${blogs.length})` },
          { id: 'vitals', label: 'Core Web Vitals' },
          { id: 'indexnow', label: 'IndexNow Ping' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as any)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold ${
              subTab === t.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {msg && <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">{msg}</div>}

      {subTab === 'audit' && audit && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="font-bold mb-2">Duplicate SEO Titles ({audit.duplicate_titles?.length || 0})</h3>
            {(audit.duplicate_titles || []).length === 0 ? (
              <p className="text-emerald-700 text-[11px]">No duplicate titles detected.</p>
            ) : (
              audit.duplicate_titles.map((d: any, i: number) => (
                <div key={i} className="p-2 bg-amber-50 rounded mb-1 text-[11px]">
                  <strong>{d.title}</strong>: {d.pages.join(', ')}
                </div>
              ))
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="font-bold mb-2">Keyword Cannibalization ({audit.cannibalized_keywords?.length || 0})</h3>
            {(audit.cannibalized_keywords || []).length === 0 ? (
              <p className="text-emerald-700 text-[11px]">No competing focus keywords detected.</p>
            ) : (
              audit.cannibalized_keywords.map((d: any, i: number) => (
                <div key={i} className="p-2 bg-rose-50 rounded mb-1 text-[11px]">
                  <strong>{d.keyword}</strong>: {d.pages.join(', ')}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'redirects' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleAddRedirect} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <h3 className="font-bold">Add 301 / 410 Rule</h3>
            <input
              type="text"
              required
              placeholder="Old Path (e.g. /college/old-slug)"
              value={redirForm.old_path}
              onChange={(e) => setRedirForm({ ...redirForm, old_path: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
            <input
              type="text"
              placeholder="New Path (leave blank for 410 Gone)"
              value={redirForm.new_path}
              onChange={(e) => setRedirForm({ ...redirForm, new_path: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
            <select
              value={redirForm.status_code}
              onChange={(e) => setRedirForm({ ...redirForm, status_code: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            >
              <option value={301}>301 Permanent Redirect</option>
              <option value={410}>410 Permanently Gone</option>
            </select>
            <button type="submit" className="w-full py-2 rounded bg-blue-600 text-white font-semibold">
              Save Rule
            </button>
          </form>
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <span className="font-bold">301 / 410 Redirects ({redirects.length})</span>
              <DataActionsBar rows={redirects} filename="slug_redirects" title="Slug Redirects" onRefresh={loadAll} />
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Old Path</th>
                  <th className="px-3 py-2">New Path</th>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {redirects.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-mono text-[11px]">{r.old_path}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">{r.new_path || '—'}</td>
                    <td className="px-3 py-2">{r.status_code}</td>
                    <td className="px-3 py-2 text-right">
                      <button onClick={() => handleDeleteRedirect(r.id)} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'serp' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <h3 className="font-bold">SERP Meta &amp; Keyword Placement Simulator</h3>
            <input type="text" value={serpKw} onChange={(e) => setSerpKw(e.target.value)} placeholder="Focus Keyword" className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs" />
            <input type="text" value={serpSlug} onChange={(e) => setSerpSlug(e.target.value)} placeholder="URL Slug" className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs" />
            <input type="text" value={serpTitle} onChange={(e) => setSerpTitle(e.target.value)} placeholder="SEO Title" className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs" />
            <div className="text-[10px] text-slate-500">Title length: {serpTitle.length}/60 chars</div>
            <textarea rows={3} value={serpDesc} onChange={(e) => setSerpDesc(e.target.value)} placeholder="Meta Description" className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs" />
            <div className="text-[10px] text-slate-500">Description length: {serpDesc.length}/160 chars</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="font-bold">Live Google SERP Preview</h3>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-emerald-700">https://admissionquest.in{serpSlug}</div>
              <div className="text-sm font-semibold text-blue-700 mt-0.5">{serpTitle}</div>
              <div className="text-[11px] text-slate-600 mt-1">{serpDesc}</div>
            </div>
            <div className="space-y-1 text-[11px]">
              <div>{kwInTitle ? '✓' : '✗'} Focus keyword in Title</div>
              <div>{kwInDesc ? '✓' : '✗'} Focus keyword in Meta Description</div>
              <div>{kwInSlug ? '✓' : '✗'} Focus keyword in URL Slug</div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'blogs' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <h3 className="font-bold">SEO Articles &amp; Guides ({blogs.length})</h3>
            <DataActionsBar rows={blogs} filename="seo_blogs" title="SEO Blogs" onRefresh={loadAll} />
          </div>
          {blogs.map((b) => (
            <div key={b.id} className="p-2.5 rounded border border-slate-200 flex items-center justify-between gap-2">
              <div>
                <div className="font-semibold">{b.title}</div>
                <div className="text-[11px] text-slate-500">Slug: {b.slug} &bull; Keyword: {b.focus_keyword || '—'}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400">{b.published_date || 'Draft'}</span>
                <button onClick={() => handleDeleteBlog(b.id)} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'vitals' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Core Web Vitals (Free Browser Telemetry)</h3>
            <DataActionsBar rows={vitals?.results || []} filename="web_vitals_logs" title="Core Web Vitals Logs" onRefresh={loadAll} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded bg-slate-50 border">
              <div className="text-[10px] text-slate-500">Avg LCP</div>
              <div className="text-base font-bold">{vitals?.summary?.avg_lcp_ms ?? 0} ms</div>
            </div>
            <div className="p-3 rounded bg-slate-50 border">
              <div className="text-[10px] text-slate-500">Avg INP</div>
              <div className="text-base font-bold">{vitals?.summary?.avg_inp_ms ?? 0} ms</div>
            </div>
            <div className="p-3 rounded bg-slate-50 border">
              <div className="text-[10px] text-slate-500">Avg CLS</div>
              <div className="text-base font-bold">{vitals?.summary?.avg_cls ?? 0}</div>
            </div>
            <div className="p-3 rounded bg-slate-50 border">
              <div className="text-[10px] text-slate-500">Total Samples</div>
              <div className="text-base font-bold">{vitals?.summary?.total_samples ?? 0}</div>
            </div>
          </div>
          {(vitals?.results || []).length > 0 && (
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 border-b text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-2.5 py-1.5">Route</th>
                    <th className="px-2.5 py-1.5">Device</th>
                    <th className="px-2.5 py-1.5">LCP (ms)</th>
                    <th className="px-2.5 py-1.5">CLS</th>
                    <th className="px-2.5 py-1.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {vitals.results.slice(0, 20).map((v: any) => (
                    <tr key={v.id}>
                      <td className="px-2.5 py-1.5 font-mono">{v.route}</td>
                      <td className="px-2.5 py-1.5">{v.device}</td>
                      <td className="px-2.5 py-1.5">{v.lcp_ms ?? '-'}</td>
                      <td className="px-2.5 py-1.5">{v.cls_score ?? '-'}</td>
                      <td className="px-2.5 py-1.5 text-right">
                        <button onClick={() => handleDeleteVital(v.id)} className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px]">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'indexnow' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 max-w-xl">
          <h3 className="font-bold">Free IndexNow Instant Crawl Ping</h3>
          <textarea
            rows={4}
            value={indexUrls}
            onChange={(e) => setIndexUrls(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-[11px]"
          />
          <button onClick={handlePingIndexNow} className="px-4 py-2 rounded bg-blue-600 text-white font-semibold">
            Submit to IndexNow
          </button>
        </div>
      )}
    </div>
  );
};
