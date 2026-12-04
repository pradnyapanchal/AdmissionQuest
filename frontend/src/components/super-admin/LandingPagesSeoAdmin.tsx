'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';

export const LandingPagesSeoAdmin: React.FC = () => {
  const [subTab, setSubTab] = useState<'landing' | 'toplists' | 'editorial'>('landing');
  const [pages, setPages] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [topLists, setTopLists] = useState<any[]>([]);
  const [editorials, setEditorials] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const emptyForm = {
    page_key: '',
    url_path: '',
    live_href: '',
    status: 'published',
    city: '',
    state: '',
    institution_type: 'engineering',
    board_or_stream: '',
    gender: '',
    fee_to: '',
    low_fees: false,
    default_sort: 'featured',
    manual_stats_override: false,
    institution_count: 0,
    fee_min: 0,
    fee_max: 0,
    avg_fee: 0,
    avg_rating: 4.4,
    review_count: 0,
    ranking_mode: 'weighted',
    rating_weight: 0.7,
    fee_weight: 0.3,
    seo_title: '',
    seo_description: '',
    focus_keyword: '',
    canonical_url: '',
    meta_robots: 'index, follow',
    no_index: false,
    breadcrumb_label: '',
    h1: '',
    intro_paragraph: '',
    overview_text: '',
    why_popular_text: '',
    admission_process_text: '',
    how_to_choose_text: '',
    methodology_text: '',
    bottom_text: '',
    author_name: 'AdmissionQuest Editorial Team',
    author_role: 'Education Research Desk',
    author_bio: '',
    custom_faqs: [] as { question: string; answer: string }[],
  };

  const [form, setForm] = useState(emptyForm);
  const [topForm, setTopForm] = useState({ title: '', slug: '', category: 'engineering', description: '', seo_title: '', seo_description: '' });
  const [edForm, setEdForm] = useState({ kind: 'guide', title: '', slug: '', summary: '', body: '', media_url: '', seo_title: '', seo_description: '', focus_keyword: '' });

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadAll() {
    try {
      const [pRes, vRes, tRes, eRes] = await Promise.all([
        api.get('/sections/seo-pages/'),
        api.get('/sections/landing-versions/').catch(() => ({ data: [] })),
        api.get('/sections/top-lists/').catch(() => ({ data: [] })),
        api.get('/sections/editorial-content/').catch(() => ({ data: [] })),
      ]);
      const pList = pick(pRes.data);
      setPages(pList);
      setVersions(pick(vRes.data));
      setTopLists(pick(tRes.data));
      setEditorials(pick(eRes.data));
      if (!selectedId && pList.length > 0) {
        selectPage(pList[0]);
      }
    } catch { /* ignore */ }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectPage(p: any) {
    setSelectedId(p.id);
    setForm({
      ...emptyForm,
      ...p,
      custom_faqs: Array.isArray(p.custom_faqs) ? p.custom_faqs : [],
    });
  }

  async function handleSavePage(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (selectedId) {
      await api.patch(`/sections/seo-pages/${selectedId}/`, form);
      setMsg(`Saved & snapshotted SEO page "${form.page_key}".`);
    } else {
      const res = await api.post('/sections/seo-pages/', form);
      setSelectedId(res.data?.id || null);
      setMsg(`Created SEO page "${form.page_key}".`);
    }
    loadAll();
  }

  async function handleRecalculate() {
    if (!selectedId) return;
    const res = await api.post(`/sections/seo-pages/${selectedId}/recalculate-stats/`);
    selectPage(res.data);
    setMsg('Auto-computed stats recalculated from PostgreSQL.');
    loadAll();
  }

  async function handleDeletePage(id: number) {
    if (!confirm('Delete this SEO landing page?')) return;
    await api.delete(`/sections/seo-pages/${id}/`);
    setSelectedId(null);
    setForm(emptyForm);
    setMsg('Landing page deleted.');
    loadAll();
  }

  async function handleRestoreVersion(versionId: number) {
    if (!selectedId) return;
    const res = await api.post(`/sections/seo-pages/${selectedId}/restore-version/`, { version_id: versionId });
    selectPage(res.data);
    setMsg('Restored selected version snapshot.');
  }

  return (
    <div className="space-y-4 text-xs text-slate-800">
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
        {[
          { id: 'landing', label: `Listing & Below-Listing SEO Pages (${pages.length})` },
          { id: 'toplists', label: `Top 10 / Top 20 Lists (${topLists.length})` },
          { id: 'editorial', label: `Guides, Videos, Stories & Pages (${editorials.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as any)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold ${
              subTab === t.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {msg && <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">{msg}</div>}

      {subTab === 'landing' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <strong className="text-slate-900">Pages</strong>
              <button
                type="button"
                onClick={() => { setSelectedId(null); setForm(emptyForm); }}
                className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] font-semibold"
              >
                + New Page
              </button>
            </div>
            <DataActionsBar rows={pages} filename="listing_seo_pages" title="Listing SEO Pages" onRefresh={loadAll} />
            <div className="space-y-1 max-h-[520px] overflow-y-auto pt-1">
              {pages.map((p) => (
                <div
                  key={p.id}
                  onClick={() => selectPage(p)}
                  className={`p-2 rounded-lg border cursor-pointer flex items-center justify-between ${
                    selectedId === p.id ? 'bg-blue-50 border-blue-400' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{p.page_key}</div>
                    <div className="text-[10px] text-slate-500 truncate">{p.url_path || `/${p.page_key}`}</div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleDeletePage(p.id); }}
                    className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px]"
                  >
                    Del
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSavePage} className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <h3 className="font-bold text-sm text-slate-900">
                {selectedId ? `Editing: ${form.page_key}` : 'Create New Listing / Landing SEO Page'}
              </h3>
              <div className="flex items-center gap-2">
                {selectedId && (
                  <button type="button" onClick={handleRecalculate} className="px-2.5 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold">
                    Recalculate Stats from DB
                  </button>
                )}
                <button type="submit" className="px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold">
                  Save &amp; Snapshot
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input type="text" required placeholder="Page Key (e.g. colleges, engineering)" value={form.page_key} onChange={(e) => setForm({ ...form, page_key: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="URL Path (/colleges)" value={form.url_path} onChange={(e) => setForm({ ...form, url_path: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <select value={form.institution_type} onChange={(e) => setForm({ ...form, institution_type: e.target.value })} className="px-2.5 py-1.5 border rounded">
                <option value="engineering">Engineering</option>
                <option value="management">Management</option>
                <option value="boarding_school">Boarding School</option>
              </select>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="px-2.5 py-1.5 border rounded">
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input type="text" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="Board / Stream" value={form.board_or_stream} onChange={(e) => setForm({ ...form, board_or_stream: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="Fee To / Default Sort" value={form.default_sort} onChange={(e) => setForm({ ...form, default_sort: e.target.value })} className="px-2.5 py-1.5 border rounded" />
            </div>

            {/* Auto-Computed + Manual Override Stats & Ranking Formula */}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-slate-900">Stats &amp; Ranking Formula (Auto + Manual Override)</strong>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-700">
                  <input type="checkbox" checked={form.manual_stats_override} onChange={(e) => setForm({ ...form, manual_stats_override: e.target.checked })} />
                  <span>Manual Override Enabled</span>
                </label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <div><label className="text-[10px] text-slate-500">Count</label><input type="number" value={form.institution_count} onChange={(e) => setForm({ ...form, institution_count: Number(e.target.value), manual_stats_override: true })} className="w-full px-2 py-1 border rounded bg-white" /></div>
                <div><label className="text-[10px] text-slate-500">Fee Min</label><input type="number" value={form.fee_min} onChange={(e) => setForm({ ...form, fee_min: Number(e.target.value), manual_stats_override: true })} className="w-full px-2 py-1 border rounded bg-white" /></div>
                <div><label className="text-[10px] text-slate-500">Fee Max</label><input type="number" value={form.fee_max} onChange={(e) => setForm({ ...form, fee_max: Number(e.target.value), manual_stats_override: true })} className="w-full px-2 py-1 border rounded bg-white" /></div>
                <div><label className="text-[10px] text-slate-500">Avg Fee</label><input type="number" value={form.avg_fee} onChange={(e) => setForm({ ...form, avg_fee: Number(e.target.value), manual_stats_override: true })} className="w-full px-2 py-1 border rounded bg-white" /></div>
                <div><label className="text-[10px] text-slate-500">Avg Rating</label><input type="number" step="0.1" value={form.avg_rating} onChange={(e) => setForm({ ...form, avg_rating: Number(e.target.value), manual_stats_override: true })} className="w-full px-2 py-1 border rounded bg-white" /></div>
                <div><label className="text-[10px] text-slate-500">Reviews</label><input type="number" value={form.review_count} onChange={(e) => setForm({ ...form, review_count: Number(e.target.value), manual_stats_override: true })} className="w-full px-2 py-1 border rounded bg-white" /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500">Ranking Mode</label>
                  <select value={form.ranking_mode} onChange={(e) => setForm({ ...form, ranking_mode: e.target.value })} className="w-full px-2 py-1 border rounded bg-white">
                    <option value="weighted">weighted</option>
                    <option value="rating_desc">rating_desc</option>
                    <option value="fee_asc">fee_asc</option>
                  </select>
                </div>
                <div><label className="text-[10px] text-slate-500">Rating Weight</label><input type="number" step="0.1" value={form.rating_weight} onChange={(e) => setForm({ ...form, rating_weight: Number(e.target.value) })} className="w-full px-2 py-1 border rounded bg-white" /></div>
                <div><label className="text-[10px] text-slate-500">Fee Weight</label><input type="number" step="0.1" value={form.fee_weight} onChange={(e) => setForm({ ...form, fee_weight: Number(e.target.value) })} className="w-full px-2 py-1 border rounded bg-white" /></div>
              </div>
            </div>

            {/* Meta & Technical SEO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input type="text" placeholder="SEO Title" value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="H1 Heading" value={form.h1} onChange={(e) => setForm({ ...form, h1: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="Focus Keyword" value={form.focus_keyword} onChange={(e) => setForm({ ...form, focus_keyword: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="Canonical URL" value={form.canonical_url} onChange={(e) => setForm({ ...form, canonical_url: e.target.value })} className="px-2.5 py-1.5 border rounded" />
            </div>
            <textarea rows={2} placeholder="Meta Description" value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />

            {/* Below-Listing Editorial SEO Content */}
            <div className="space-y-2">
              <strong className="text-slate-900 block">Above &amp; Below-Listing SEO Content Sections</strong>
              <textarea rows={2} placeholder="introText (Top Intro Paragraph)" value={form.intro_paragraph} onChange={(e) => setForm({ ...form, intro_paragraph: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <textarea rows={2} placeholder="overviewText (Below Listing Overview)" value={form.overview_text} onChange={(e) => setForm({ ...form, overview_text: e.target.value })} className="px-2.5 py-1.5 border rounded" />
                <textarea rows={2} placeholder="whyPopularText (Why Popular)" value={form.why_popular_text} onChange={(e) => setForm({ ...form, why_popular_text: e.target.value })} className="px-2.5 py-1.5 border rounded" />
                <textarea rows={2} placeholder="admissionProcessText (Admission Process)" value={form.admission_process_text} onChange={(e) => setForm({ ...form, admission_process_text: e.target.value })} className="px-2.5 py-1.5 border rounded" />
                <textarea rows={2} placeholder="howToChooseText (How to Choose)" value={form.how_to_choose_text} onChange={(e) => setForm({ ...form, how_to_choose_text: e.target.value })} className="px-2.5 py-1.5 border rounded" />
                <textarea rows={2} placeholder="methodologyText (Methodology)" value={form.methodology_text} onChange={(e) => setForm({ ...form, methodology_text: e.target.value })} className="px-2.5 py-1.5 border rounded" />
                <textarea rows={2} placeholder="bottomText (Closing Below-Listing SEO)" value={form.bottom_text} onChange={(e) => setForm({ ...form, bottom_text: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              </div>
            </div>

            {/* Author & Custom FAQs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input type="text" placeholder="Author Name" value={form.author_name} onChange={(e) => setForm({ ...form, author_name: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="Author Role" value={form.author_role} onChange={(e) => setForm({ ...form, author_role: e.target.value })} className="px-2.5 py-1.5 border rounded" />
              <input type="text" placeholder="Breadcrumb Label" value={form.breadcrumb_label} onChange={(e) => setForm({ ...form, breadcrumb_label: e.target.value })} className="px-2.5 py-1.5 border rounded" />
            </div>

            {selectedId && versions.filter((v) => v.landing_page === selectedId).length > 0 && (
              <div className="border-t pt-3 space-y-1">
                <strong className="text-[11px] text-slate-700">Version History &amp; Rollback</strong>
                <div className="flex flex-wrap gap-1.5">
                  {versions
                    .filter((v) => v.landing_page === selectedId)
                    .slice(0, 5)
                    .map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleRestoreVersion(v.id)}
                        className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[10px]"
                      >
                        Restore {String(v.created_at).slice(0, 16)}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      {subTab === 'toplists' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/sections/top-lists/', topForm);
              setTopForm({ title: '', slug: '', category: 'engineering', description: '', seo_title: '', seo_description: '' });
              setMsg('Top ranking list created.');
              loadAll();
            }}
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5"
          >
            <h3 className="font-bold">Create Top 10 / Top 20 List</h3>
            <input type="text" required placeholder="List Title" value={topForm.title} onChange={(e) => setTopForm({ ...topForm, title: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <input type="text" required placeholder="Slug (top-20-engineering)" value={topForm.slug} onChange={(e) => setTopForm({ ...topForm, slug: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <select value={topForm.category} onChange={(e) => setTopForm({ ...topForm, category: e.target.value })} className="w-full px-2.5 py-1.5 border rounded">
              <option value="engineering">Engineering</option>
              <option value="management">Management</option>
              <option value="boarding_school">Boarding School</option>
            </select>
            <textarea rows={2} placeholder="Description" value={topForm.description} onChange={(e) => setTopForm({ ...topForm, description: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <button type="submit" className="w-full py-2 rounded bg-blue-600 text-white font-semibold">Save Top List</button>
          </form>
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">Curated Top Lists ({topLists.length})</h3>
              <DataActionsBar rows={topLists} filename="top_ranking_lists" title="Top Ranking Lists" onRefresh={loadAll} />
            </div>
            {topLists.map((tl) => (
              <div key={tl.id} className="p-2.5 rounded border flex items-center justify-between">
                <div><div className="font-semibold">{tl.title}</div><div className="text-[10px] text-slate-500">/{tl.slug} &bull; {tl.category}</div></div>
                <button onClick={async () => { await api.delete(`/sections/top-lists/${tl.id}/`); loadAll(); }} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'editorial' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/sections/editorial-content/', edForm);
              setEdForm({ kind: 'guide', title: '', slug: '', summary: '', body: '', media_url: '', seo_title: '', seo_description: '', focus_keyword: '' });
              setMsg('Content item published.');
              loadAll();
            }}
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5"
          >
            <h3 className="font-bold">Create Guide / Video / Story / Page</h3>
            <select value={edForm.kind} onChange={(e) => setEdForm({ ...edForm, kind: e.target.value })} className="w-full px-2.5 py-1.5 border rounded">
              <option value="guide">Guide</option>
              <option value="video">Video</option>
              <option value="story">Success Story</option>
              <option value="career">Career</option>
              <option value="why_us">Why Us</option>
              <option value="our_story">Our Story</option>
              <option value="page">Custom Page</option>
            </select>
            <input type="text" required placeholder="Title" value={edForm.title} onChange={(e) => setEdForm({ ...edForm, title: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <input type="text" required placeholder="Slug" value={edForm.slug} onChange={(e) => setEdForm({ ...edForm, slug: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <input type="text" placeholder="Media / Video URL (optional)" value={edForm.media_url} onChange={(e) => setEdForm({ ...edForm, media_url: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <textarea rows={3} placeholder="Content Body" value={edForm.body} onChange={(e) => setEdForm({ ...edForm, body: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <button type="submit" className="w-full py-2 rounded bg-blue-600 text-white font-semibold">Publish Content</button>
          </form>
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">Editorial &amp; Dynamic Pages ({editorials.length})</h3>
              <DataActionsBar rows={editorials} filename="editorial_content" title="Editorial Content" onRefresh={loadAll} />
            </div>
            {editorials.map((ed) => (
              <div key={ed.id} className="p-2.5 rounded border flex items-center justify-between">
                <div><div className="font-semibold">{ed.title}</div><div className="text-[10px] text-slate-500">{ed.kind} &bull; /{ed.slug}</div></div>
                <button onClick={async () => { await api.delete(`/sections/editorial-content/${ed.id}/`); loadAll(); }} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
