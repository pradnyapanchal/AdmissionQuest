'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { LandingBuilderRulesPanel, type BuilderRulesConfig } from './LandingBuilderRulesPanel';
import { RichTextEditor } from '../RichTextEditor';

export const LandingPagesSeoAdmin: React.FC = () => {
  const [hubTab, setHubTab] = useState<'pages' | 'below-content' | 'bulk' | 'faqs' | 'health' | 'versions'>('pages');
  const [belowMode, setBelowMode] = useState<'shared' | 'single'>('shared');
  const [sharedScopeKey, setSharedScopeKey] = useState<'shared_all' | 'shared_engineering' | 'shared_management' | 'shared_boarding_school' | 'shared_colleges'>('shared_all');
  const [sharedDraft, setSharedDraft] = useState({
    overview_text: '',
    why_popular_text: '',
    admission_process_text: '',
    how_to_choose_text: '',
    methodology_text: '',
    bottom_text: '',
    author_name: '',
    author_role: '',
    author_bio: '',
  });
  const [savingShared, setSavingShared] = useState(false);
  const [singlePageKey, setSinglePageKey] = useState('');
  const [singleBelowDraft, setSingleBelowDraft] = useState({
    id: null as number | null,
    page_key: '',
    url_path: '',
    institution_type: 'engineering',
    city: '',
    state: '',
    h1: '',
    intro_paragraph: '',
    overview_text: '',
    why_popular_text: '',
    admission_process_text: '',
    how_to_choose_text: '',
    methodology_text: '',
    bottom_text: '',
    author_name: '',
    author_role: '',
    author_bio: '',
  });
  const [savingSingleBelow, setSavingSingleBelow] = useState(false);
  const [pages, setPages] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [sharedFaqs, setSharedFaqs] = useState<any[]>([]);
  const [bulkCandidates, setBulkCandidates] = useState<any[]>([]);
  const [selectedBulkKeys, setSelectedBulkKeys] = useState<string[]>([]);
  const [catFilter, setCatFilter] = useState<'all' | 'engineering' | 'management' | 'boarding_school'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  // 6-Step Wizard State
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [originalUrlPath, setOriginalUrlPath] = useState<string>('');
  const [createRedirectOnUrlChange, setCreateRedirectOnUrlChange] = useState<boolean>(true);
  const [catalogInsts, setCatalogInsts] = useState<any[]>([]);
  const [instFilterSearch, setInstFilterSearch] = useState('');
  const [instFilterCity, setInstFilterCity] = useState('');
  const [instFilterState, setInstFilterState] = useState('');
  const [selectedInstSlugs, setSelectedInstSlugs] = useState<string[]>([]);
  const [faqSearchFilter, setFaqSearchFilter] = useState('');
  const [rulesConfig, setRulesConfig] = useState<BuilderRulesConfig>({ selectionMode: 'auto', limitCount: 20, multiSort: ['rating_desc'] });
  const [faqDraft, setFaqDraft] = useState({ question: '', answer: '' });
  const [newSharedFaq, setNewSharedFaq] = useState({ question: '', answer: '' });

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
    avg_rating: 0,
    review_count: 0,
    ranking_mode: 'weighted',
    rating_weight: 0.7,
    fee_weight: 0.3,
    seo_title: '',
    seo_description: '',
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

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadAll() {
    try {
      const [pRes, vRes, fRes] = await Promise.all([
        api.get('/sections/seo-pages/'),
        api.get('/sections/landing-versions/').catch(() => ({ data: [] })),
        api.get('/sections/faqs/').catch(() => ({ data: [] })),
      ]);
      setPages(pick(pRes.data));
      setVersions(pick(vRes.data));
      setSharedFaqs(pick(fRes.data));
    } catch {}
  }

  async function loadBulkCandidates() {
    try {
      const res = await api.get('/sections/seo-pages/bulk-candidates/');
      setBulkCandidates(res.data?.candidates || []);
    } catch {}
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadCatalog() {
    if (catalogInsts.length > 0) return;
    try {
      const [cRes, bRes] = await Promise.all([
        api.get('/colleges/?page_size=200').catch(() => ({ data: { results: [] } })),
        api.get('/boarding-schools/?page_size=200').catch(() => ({ data: { results: [] } })),
      ]);
      const cRows = (cRes.data?.results || []).map((c: any) => ({
        slug: c.slug,
        name: c.name,
        city: c.city || '',
        state: c.state || '',
        type: Array.isArray(c.sections) && c.sections.length ? c.sections[0] : 'engineering',
        rating: Number(c.rating || 0),
      }));
      const bRows = (bRes.data?.results || []).map((s: any) => ({
        slug: s.slug,
        name: s.name,
        city: s.city || '',
        state: s.state || '',
        type: 'boarding_school',
        rating: Number(s.rating || 0),
      }));
      setCatalogInsts([...cRows, ...bRows]);
    } catch {}
  }

  const sharedPagesList = pages.filter((p) => String(p.page_key || '').startsWith('shared_'));
  const singlePagesList = pages.filter((p) => !String(p.page_key || '').startsWith('shared_') && p.page_key !== 'default_institution_seo');

  useEffect(() => {
    const existing = pages.find((p) => p.page_key === sharedScopeKey);
    setSharedDraft({
      overview_text: existing?.overview_text || '',
      why_popular_text: existing?.why_popular_text || '',
      admission_process_text: existing?.admission_process_text || '',
      how_to_choose_text: existing?.how_to_choose_text || '',
      methodology_text: existing?.methodology_text || '',
      bottom_text: existing?.bottom_text || '',
      author_name: existing?.author_name || '',
      author_role: existing?.author_role || '',
      author_bio: existing?.author_bio || '',
    });
  }, [sharedScopeKey, pages]);

  function selectSingleBelowPage(pk: string) {
    setSinglePageKey(pk);
    const found = singlePagesList.find((p) => p.page_key === pk);
    if (found) {
      setSingleBelowDraft({
        id: found.id,
        page_key: found.page_key || '',
        url_path: found.url_path || `/${found.page_key || ''}`,
        institution_type: found.institution_type || (found.page_key === 'boarding_school' ? 'boarding_school' : 'engineering'),
        city: found.city || '',
        state: found.state || '',
        h1: found.h1 || '',
        intro_paragraph: found.intro_paragraph || '',
        overview_text: found.overview_text || '',
        why_popular_text: found.why_popular_text || '',
        admission_process_text: found.admission_process_text || '',
        how_to_choose_text: found.how_to_choose_text || '',
        methodology_text: found.methodology_text || '',
        bottom_text: found.bottom_text || '',
        author_name: found.author_name || '',
        author_role: found.author_role || '',
        author_bio: found.author_bio || '',
      });
    } else {
      setSingleBelowDraft({
        id: null,
        page_key: '',
        url_path: '',
        institution_type: 'engineering',
        city: '',
        state: '',
        h1: '',
        intro_paragraph: '',
        overview_text: '',
        why_popular_text: '',
        admission_process_text: '',
        how_to_choose_text: '',
        methodology_text: '',
        bottom_text: '',
        author_name: '',
        author_role: '',
        author_bio: '',
      });
    }
  }

  async function handleSaveSharedBelow() {
    setSavingShared(true);
    setMsg('');
    try {
      const existing = pages.find((p) => p.page_key === sharedScopeKey);
      const instType = sharedScopeKey === 'shared_all' ? '' : sharedScopeKey.replace('shared_', '');
      const payload = {
        page_key: sharedScopeKey,
        status: 'published',
        institution_type: instType,
        ...sharedDraft,
        version_note: `Updated Shared Below Content (${sharedScopeKey})`,
      };
      if (existing?.id) {
        await api.patch(`/sections/seo-pages/${existing.id}/`, payload);
      } else {
        await api.post('/sections/seo-pages/', payload);
      }
      setMsg(`Saved Shared Below Content (${sharedScopeKey}) to PostgreSQL.`);
      await loadAll();
    } catch {
      setMsg('Failed to save Shared Below Content.');
    } finally {
      setSavingShared(false);
    }
  }

  async function handleSaveSingleBelow() {
    const cleanKey = (singleBelowDraft.page_key || singleBelowDraft.url_path || '')
      .trim()
      .toLowerCase()
      .replace(/^\/+|\/+$/g, '')
      .replace(/[^a-z0-9-_]+/g, '-');
    if (!cleanKey) {
      setMsg('Please select a landing page or enter a Page Key / URL Slug.');
      return;
    }
    const cleanPath = singleBelowDraft.url_path.trim()
      ? (singleBelowDraft.url_path.trim().startsWith('/') ? singleBelowDraft.url_path.trim() : `/${singleBelowDraft.url_path.trim()}`)
      : `/${cleanKey}`;
    setSavingSingleBelow(true);
    setMsg('');
    try {
      const liveHref =
        singleBelowDraft.institution_type === 'boarding_school'
          ? `/boarding-schools${singleBelowDraft.city ? `?city=${encodeURIComponent(singleBelowDraft.city)}` : ''}`
          : `/colleges?section=${encodeURIComponent(singleBelowDraft.institution_type || 'engineering')}${singleBelowDraft.city ? `&city=${encodeURIComponent(singleBelowDraft.city)}` : ''}`;
      const payload = {
        page_key: cleanKey,
        url_path: cleanPath,
        live_href: liveHref,
        status: 'published',
        institution_type: singleBelowDraft.institution_type,
        city: singleBelowDraft.city,
        state: singleBelowDraft.state,
        h1: singleBelowDraft.h1,
        intro_paragraph: singleBelowDraft.intro_paragraph,
        overview_text: singleBelowDraft.overview_text,
        why_popular_text: singleBelowDraft.why_popular_text,
        admission_process_text: singleBelowDraft.admission_process_text,
        how_to_choose_text: singleBelowDraft.how_to_choose_text,
        methodology_text: singleBelowDraft.methodology_text,
        bottom_text: singleBelowDraft.bottom_text,
        author_name: singleBelowDraft.author_name || 'AdmissionQuest Editorial Team',
        author_role: singleBelowDraft.author_role || 'Education Research Desk',
        author_bio: singleBelowDraft.author_bio,
        version_note: `Updated Single Landing Page Below Content (${cleanPath})`,
      };
      const existing = singleBelowDraft.id
        ? pages.find((p) => p.id === singleBelowDraft.id)
        : pages.find((p) => p.page_key === cleanKey);
      if (existing?.id) {
        await api.patch(`/sections/seo-pages/${existing.id}/`, payload);
      } else {
        const res = await api.post('/sections/seo-pages/', payload);
        if (res.data?.id) {
          setSingleBelowDraft((prev) => ({ ...prev, id: res.data.id, page_key: cleanKey, url_path: cleanPath }));
        }
      }
      setSinglePageKey(cleanKey);
      setMsg(`Saved Single Page Below Content for "${cleanPath}" to PostgreSQL.`);
      await loadAll();
    } catch {
      setMsg('Failed to save Single Page Below Content.');
    } finally {
      setSavingSingleBelow(false);
    }
  }

  function openNewWizard() {
    loadCatalog();
    setSelectedId(null);
    setOriginalUrlPath('');
    setCreateRedirectOnUrlChange(true);
    setSelectedInstSlugs([]);
    setForm(emptyForm);
    setWizardStep(1);
    setWizardOpen(true);
  }

  function openEditWizard(p: any) {
    loadCatalog();
    setSelectedId(p.id);
    const orig = p.url_path || '';
    setOriginalUrlPath(orig);
    setCreateRedirectOnUrlChange(true);
    setSelectedInstSlugs(Array.isArray(p.selected_institutions) ? p.selected_institutions : []);
    setForm({
      ...emptyForm,
      ...p,
      custom_faqs: Array.isArray(p.custom_faqs) ? p.custom_faqs : [],
    });
    setWizardStep(1);
    setWizardOpen(true);
  }

  async function handleSavePage(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setMsg('');
    const urlChanged = Boolean(selectedId && originalUrlPath && form.url_path && originalUrlPath.trim() !== form.url_path.trim());
    if (urlChanged && !createRedirectOnUrlChange) {
      if (!window.confirm(`Strict URL Warning: You changed "${originalUrlPath}" to "${form.url_path}" WITHOUT a 301 redirect. Continue anyway?`)) {
        return;
      }
    }
    const payload = {
      ...form,
      selected_institutions: selectedInstSlugs,
    };
    if (selectedId) {
      await api.patch(`/sections/seo-pages/${selectedId}/`, payload);
      if (urlChanged && createRedirectOnUrlChange) {
        await api.post('/sections/redirects/', {
          source_path: originalUrlPath.trim(),
          target_path: form.url_path.trim(),
          status_code: 301,
          is_active: true,
        }).catch(() => null);
        setMsg(`Saved "${form.page_key}" and created 301 redirect: ${originalUrlPath} → ${form.url_path}`);
      } else {
        setMsg(`Saved & snapshotted "${form.page_key}".`);
      }
      setOriginalUrlPath(form.url_path);
    } else {
      const res = await api.post('/sections/seo-pages/', payload);
      setSelectedId(res.data?.id || null);
      setOriginalUrlPath(form.url_path);
      setMsg(`Created landing page "${form.page_key}".`);
    }
    setWizardOpen(false);
    loadAll();
  }

  async function handleRecalculate(id?: number) {
    const targetId = id || selectedId;
    if (!targetId) return;
    const res = await api.post(`/sections/seo-pages/${targetId}/recalculate-stats/`);
    if (selectedId === targetId) {
      setForm({ ...emptyForm, ...res.data, custom_faqs: Array.isArray(res.data.custom_faqs) ? res.data.custom_faqs : [] });
    }
    setMsg('Live ScopeStats recalculated from PostgreSQL.');
    loadAll();
  }

  async function handleRestoreVersion(versionId: number, landingPageId: number) {
    await api.post(`/sections/seo-pages/${landingPageId}/restore-version/`, { version_id: versionId });
    setMsg('Restored version snapshot.');
    loadAll();
  }

  async function handleBulkGenerate() {
    const items = bulkCandidates.filter((c) => selectedBulkKeys.includes(c.page_key));
    if (!items.length) return;
    const res = await api.post('/sections/seo-pages/bulk-generate/', { items });
    setMsg(`Created ${res.data?.created_count || 0} new SEO landing pages.`);
    setSelectedBulkKeys([]);
    loadAll();
    loadBulkCandidates();
  }

  const filteredPages = pages.filter((p) => {
    if (catFilter !== 'all' && (p.institution_type || p.page_key) !== catFilter) return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const txt = `${p.page_key} ${p.url_path} ${p.city} ${p.state} ${p.seo_title} ${p.h1}`.toLowerCase();
      if (!txt.includes(q)) return false;
    }
    return true;
  });

  const healthWarnings = pages.map((p) => {
    const issues: string[] = [];
    if (!p.seo_title) issues.push('Missing SEO Title');
    else if (p.seo_title.length > 65) issues.push('SEO Title > 65 chars');
    if (!p.seo_description) issues.push('Missing Meta Description');
    if (!p.h1) issues.push('Missing H1 Heading');
    if (!p.intro_paragraph) issues.push('Missing Intro Paragraph');
    return { ...p, issues };
  }).filter((p) => p.issues.length > 0);

  return (
    <div className="space-y-4 text-xs text-slate-800">
      {/* Hub Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">SEO Landing Pages, Bulk Wizard &amp; ScopeStats Hub</h2>
            <p className="text-xs text-slate-500">
              Manage City × Category × Board listing SEO pages, 6-step editorial editor, FAQ library, SEO-health scanner, custom ranking weights, and 1-click version rollback.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {msg && <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{msg}</span>}
            <button type="button" onClick={openNewWizard} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer">
              + New Landing Page (6-Step Wizard)
            </button>
          </div>
        </div>

        {/* Sub-Tabs matching GurukulGateway */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'pages', label: `Landing Pages (${singlePagesList.length})` },
            { id: 'below-content', label: `Below Content (Shared & Single · ${sharedPagesList.length} Shared)` },
            { id: 'bulk', label: 'Bulk-Create Wizard (≥5 Institutions)' },
            { id: 'faqs', label: `Shared FAQ Library (${sharedFaqs.length})` },
            { id: 'health', label: `SEO-Health Dashboard (${healthWarnings.length} warnings)` },
            { id: 'versions', label: `Version Rollback (${versions.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setHubTab(t.id as any);
                if (t.id === 'bulk') loadBulkCandidates();
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                hubTab === t.id ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* BELOW CONTENT (SHARED & SINGLE) */}
        {hubTab === 'below-content' && (
          <div className="space-y-4 pt-2">
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700 space-y-1">
              <div className="font-bold text-blue-900">Landing Page Below Content — Shared vs Single Resolution</div>
              <div>• <strong>Single Page Below Content</strong> customizes one specific listing or landing URL (e.g. <code>/top-engineering-colleges-in-hyderabad</code> or <code>engineering</code>).</div>
              <div>• <strong>Shared Below Content</strong> applies automatically across all matching listing &amp; landing pages whenever a single page leaves a section blank.</div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBelowMode('shared')}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer border ${
                  belowMode === 'shared' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                Shared Below Content (Global / Category)
              </button>
              <button
                type="button"
                onClick={() => {
                  setBelowMode('single');
                  if (!singlePageKey && singlePagesList.length > 0) {
                    selectSingleBelowPage(singlePagesList[0].page_key);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer border ${
                  belowMode === 'single' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                Single Landing Page Below Content ({singlePagesList.length} Pages)
              </button>
            </div>

            {belowMode === 'shared' && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">Shared Below Content Editor</h4>
                    <p className="text-slate-500">Inherited by every matching listing &amp; landing page that has not set a custom single-page block.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={sharedScopeKey}
                      onChange={(e) => setSharedScopeKey(e.target.value as any)}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                    >
                      <option value="shared_all">All Landing Pages (Global Shared Default)</option>
                      <option value="shared_engineering">Engineering Colleges (Shared)</option>
                      <option value="shared_management">Management Colleges (Shared)</option>
                      <option value="shared_boarding_school">Boarding Schools (Shared)</option>
                      <option value="shared_colleges">All Colleges Directory (Shared)</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleSaveSharedBelow}
                      disabled={savingShared}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-60"
                    >
                      {savingShared ? 'Saving...' : 'Save Shared Below Content'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shared Overview Text (Rich Text Editor)</label>
                  <RichTextEditor
                    value={sharedDraft.overview_text}
                    onChange={(val) => setSharedDraft((prev) => ({ ...prev, overview_text: val }))}
                    placeholder="Shared overview shown below listings..."
                    minHeight="110px"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Shared Why Popular Text</label>
                    <textarea rows={3} value={sharedDraft.why_popular_text} onChange={(e) => setSharedDraft((prev) => ({ ...prev, why_popular_text: e.target.value }))} placeholder="Why institutions in this category are popular..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Shared Admission Process Text</label>
                    <textarea rows={3} value={sharedDraft.admission_process_text} onChange={(e) => setSharedDraft((prev) => ({ ...prev, admission_process_text: e.target.value }))} placeholder="Admission process steps..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Shared How to Choose Text</label>
                    <textarea rows={3} value={sharedDraft.how_to_choose_text} onChange={(e) => setSharedDraft((prev) => ({ ...prev, how_to_choose_text: e.target.value }))} placeholder="Student/parent choosing guide..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Shared Methodology Text</label>
                    <textarea rows={3} value={sharedDraft.methodology_text} onChange={(e) => setSharedDraft((prev) => ({ ...prev, methodology_text: e.target.value }))} placeholder="Ranking & verification methodology..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shared Key Takeaways / Bottom Text</label>
                  <textarea rows={2} value={sharedDraft.bottom_text} onChange={(e) => setSharedDraft((prev) => ({ ...prev, bottom_text: e.target.value }))} placeholder="Shared closing summary below listing..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                  <input value={sharedDraft.author_name} onChange={(e) => setSharedDraft((prev) => ({ ...prev, author_name: e.target.value }))} placeholder="Shared Author Name" className="px-3 py-2 border border-slate-300 rounded-lg" />
                  <input value={sharedDraft.author_role} onChange={(e) => setSharedDraft((prev) => ({ ...prev, author_role: e.target.value }))} placeholder="Shared Author Role" className="px-3 py-2 border border-slate-300 rounded-lg" />
                  <input value={sharedDraft.author_bio} onChange={(e) => setSharedDraft((prev) => ({ ...prev, author_bio: e.target.value }))} placeholder="Shared Author Bio" className="px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
              </div>
            )}

            {belowMode === 'single' && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">Single Landing Page Below Content Editor</h4>
                    <p className="text-slate-500">Pick an existing page or create a new single landing page slug to customize its below-listing content.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(singleBelowDraft.url_path || singleBelowDraft.page_key) && (
                      <a
                        href={
                          singleBelowDraft.page_key === 'colleges' ? '/colleges'
                          : singleBelowDraft.page_key === 'engineering' ? '/colleges?section=engineering'
                          : singleBelowDraft.page_key === 'management' ? '/colleges?section=management'
                          : singleBelowDraft.page_key === 'boarding_school' ? '/boarding-schools'
                          : (singleBelowDraft.url_path || `/${singleBelowDraft.page_key}`)
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 font-bold"
                      >
                        Open Live Page ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveSingleBelow}
                      disabled={savingSingleBelow}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-60"
                    >
                      {savingSingleBelow ? 'Saving...' : 'Save Single Page Below Content'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <select value={singlePageKey} onChange={(e) => selectSingleBelowPage(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold">
                    <option value="">+ Create New Single Page…</option>
                    {singlePagesList.map((p) => (
                      <option key={p.id} value={p.page_key}>
                        {p.url_path || p.page_key} ({p.institution_type || p.page_key})
                      </option>
                    ))}
                  </select>
                  <input value={singleBelowDraft.page_key} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, page_key: e.target.value }))} placeholder="Page Key (e.g. top-engineering-in-pune)" className="px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                  <input value={singleBelowDraft.url_path} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, url_path: e.target.value }))} placeholder="URL Path (e.g. /top-engineering-in-pune)" className="px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                  <select value={singleBelowDraft.institution_type} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, institution_type: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    <option value="engineering">Engineering</option>
                    <option value="management">Management</option>
                    <option value="boarding_school">Boarding School</option>
                    <option value="colleges">All Colleges</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input value={singleBelowDraft.h1} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, h1: e.target.value }))} placeholder="Page H1 Heading" className="px-3 py-2 border border-slate-300 rounded-lg font-semibold" />
                  <input value={singleBelowDraft.intro_paragraph} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, intro_paragraph: e.target.value }))} placeholder="Intro Paragraph (Below H1)" className="px-3 py-2 border border-slate-300 rounded-lg" />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Overview Text (Rich Text Editor — Below Listing)</label>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${singleBelowDraft.overview_text.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                      {singleBelowDraft.overview_text.trim() ? 'Custom (Single Page)' : 'Inherits Shared Default'}
                    </span>
                  </div>
                  <RichTextEditor
                    value={singleBelowDraft.overview_text}
                    onChange={(val) => setSingleBelowDraft((prev) => ({ ...prev, overview_text: val }))}
                    placeholder="Leave blank to inherit Shared Below Content, or write custom single-page overview..."
                    minHeight="110px"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-slate-700">Why Popular Text</label>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${singleBelowDraft.why_popular_text.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                        {singleBelowDraft.why_popular_text.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                      </span>
                    </div>
                    <textarea rows={3} value={singleBelowDraft.why_popular_text} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, why_popular_text: e.target.value }))} placeholder="Custom Why Popular text..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-slate-700">Admission Process Text</label>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${singleBelowDraft.admission_process_text.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                        {singleBelowDraft.admission_process_text.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                      </span>
                    </div>
                    <textarea rows={3} value={singleBelowDraft.admission_process_text} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, admission_process_text: e.target.value }))} placeholder="Custom Admission Process text..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-slate-700">How to Choose Text</label>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${singleBelowDraft.how_to_choose_text.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                        {singleBelowDraft.how_to_choose_text.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                      </span>
                    </div>
                    <textarea rows={3} value={singleBelowDraft.how_to_choose_text} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, how_to_choose_text: e.target.value }))} placeholder="Custom How to Choose text..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-slate-700">Methodology Text</label>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${singleBelowDraft.methodology_text.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                        {singleBelowDraft.methodology_text.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                      </span>
                    </div>
                    <textarea rows={3} value={singleBelowDraft.methodology_text} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, methodology_text: e.target.value }))} placeholder="Custom Ranking Methodology text..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Key Takeaways / Bottom Text</label>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${singleBelowDraft.bottom_text.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                      {singleBelowDraft.bottom_text.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                    </span>
                  </div>
                  <textarea rows={2} value={singleBelowDraft.bottom_text} onChange={(e) => setSingleBelowDraft((prev) => ({ ...prev, bottom_text: e.target.value }))} placeholder="Custom Key Takeaways / Bottom summary..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* 1. LANDING PAGES TABLE */}
        {hubTab === 'pages' && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">Category Type:</span>
              {[
                ['all', `All Types (${pages.length})`],
                ['engineering', `Engineering (${pages.filter((p) => (p.institution_type || p.page_key) === 'engineering').length})`],
                ['management', `Management (${pages.filter((p) => (p.institution_type || p.page_key) === 'management').length})`],
                ['boarding_school', `Boarding Schools (${pages.filter((p) => (p.institution_type || p.page_key) === 'boarding_school').length})`],
              ].map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCatFilter(id as any)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                    catFilter === id ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by URL slug, city, state, or meta title..."
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Landing Page URL &amp; Meta Title</th>
                    <th className="px-3 py-2.5">Scope (City · Board · Type)</th>
                    <th className="px-3 py-2.5">Live ScopeStats</th>
                    <th className="px-3 py-2.5">Custom Ranking</th>
                    <th className="px-3 py-2.5">Status &amp; Updated</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPages.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 max-w-xs">
                        <div className="font-bold text-slate-900 truncate">{p.seo_title || p.h1 || p.page_key}</div>
                        <div className="text-[11px] text-blue-600 truncate">
                          {p.live_href || p.url_path || `/${p.page_key}`} · {(p.custom_faqs || []).length} FAQs
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {[p.city, p.state, p.board_or_stream, p.institution_type || p.page_key].filter(Boolean).join(' · ') || 'All India'}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-emerald-700">{p.institution_count || 0} institutions</div>
                        <div className="text-[10px] text-slate-500">
                          {p.avg_fee ? `Avg ₹${Number(p.avg_fee).toLocaleString('en-IN')}` : ''} {Number(p.avg_rating) > 0 ? `★ ${Number(p.avg_rating).toFixed(1)}` : 'No reviews yet'}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                          {p.ranking_mode === 'weighted'
                            ? `Weighted (${Math.round((p.rating_weight || 0.7) * 100)}% ★ / ${Math.round((p.fee_weight || 0.3) * 100)}% ₹)`
                            : p.ranking_mode || 'weighted'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          {p.status || 'published'}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5">{String(p.updated_at || '').slice(0, 10)}</div>
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                        <a
                          href={p.live_href || (p.institution_type === 'boarding_school' ? '/boarding-schools' : '/colleges')}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Open Live ↗
                        </a>
                        <button
                          type="button"
                          onClick={() => openEditWizard(p)}
                          className="px-2.5 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Edit (6 Steps)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const newCity = window.prompt('Duplicate page — enter new City (or leave blank to copy as-is):', p.city || '');
                            if (newCity === null) return;
                            openEditWizard({
                              ...p,
                              id: null,
                              city: newCity,
                              status: 'draft',
                              page_key: `${p.page_key || 'page'}-${(newCity || 'copy').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                              url_path: `${p.url_path || '/top-schools'}-${(newCity || 'copy').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                              h1: p.city && newCity ? String(p.h1 || '').replace(new RegExp(p.city, 'gi'), newCity) : `${p.h1 || p.page_key} (${newCity || 'Copy'})`,
                              seo_title: p.city && newCity ? String(p.seo_title || '').replace(new RegExp(p.city, 'gi'), newCity) : p.seo_title,
                            });
                            setSelectedId(null);
                            setMsg('Duplicated into editor! Review and click Publish / Save.');
                          }}
                          className="ml-1.5 px-2.5 py-1 rounded bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer hover:bg-slate-200"
                        >
                          Duplicate
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. BULK-CREATE WIZARD */}
        {hubTab === 'bulk' && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <div className="font-bold text-slate-900">City × Category Opportunities (≥5 Institutions)</div>
                <div className="text-[11px] text-slate-500">Select cities to auto-generate SEO landing pages with live ScopeStats &amp; meta tags.</div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setSelectedBulkKeys(bulkCandidates.map((c) => c.page_key))} className="px-3 py-1.5 rounded border border-slate-300 bg-white text-xs font-semibold cursor-pointer">
                  Select All ({bulkCandidates.length})
                </button>
                <button type="button" onClick={handleBulkGenerate} disabled={!selectedBulkKeys.length} className="px-4 py-1.5 rounded bg-blue-600 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer">
                  Bulk Create ({selectedBulkKeys.length})
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {bulkCandidates.map((c) => (
                <label key={c.page_key} className="border border-slate-200 rounded-xl p-3 flex items-start gap-2.5 cursor-pointer hover:border-blue-400">
                  <input
                    type="checkbox"
                    checked={selectedBulkKeys.includes(c.page_key)}
                    onChange={() =>
                      setSelectedBulkKeys((prev) =>
                        prev.includes(c.page_key) ? prev.filter((x) => x !== c.page_key) : [...prev, c.page_key]
                      )
                    }
                  />
                  <div>
                    <div className="font-bold text-slate-900">{c.city}, {c.state}</div>
                    <div className="text-[11px] text-blue-700 capitalize">{c.institution_type.replace('_', ' ')} · {c.count} institutions</div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{c.url_path}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* 3. SHARED FAQ LIBRARY */}
        {hubTab === 'faqs' && (
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <input value={newSharedFaq.question} onChange={(e) => setNewSharedFaq({ ...newSharedFaq, question: e.target.value })} placeholder="Shared FAQ Question..." className="px-3 py-1.5 rounded border border-slate-300 bg-white" />
              <input value={newSharedFaq.answer} onChange={(e) => setNewSharedFaq({ ...newSharedFaq, answer: e.target.value })} placeholder="Answer..." className="px-3 py-1.5 rounded border border-slate-300 bg-white" />
              <button
                type="button"
                onClick={async () => {
                  if (!newSharedFaq.question.trim()) return;
                  await api.post('/sections/faqs/', newSharedFaq);
                  setNewSharedFaq({ question: '', answer: '' });
                  loadAll();
                }}
                className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold cursor-pointer"
              >
                + Add to FAQ Library
              </button>
            </div>
            {sharedFaqs.map((f) => (
              <div key={f.id} className="border border-slate-200 rounded-lg p-3 flex justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{f.question}</div>
                  <div className="text-slate-600 mt-0.5">{f.answer}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api.delete(`/sections/faqs/${f.id}/`);
                    loadAll();
                  }}
                  className="text-rose-600 font-semibold cursor-pointer shrink-0"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 4. SEO-HEALTH DASHBOARD */}
        {hubTab === 'health' && (
          <div className="space-y-2.5 pt-2">
            {healthWarnings.length === 0 ? (
              <div className="p-6 text-center text-emerald-700 font-semibold bg-emerald-50 rounded-xl border border-emerald-200">
                0 SEO warnings! All landing pages have valid Titles, Meta Descriptions, H1s, and Intro Paragraphs.
              </div>
            ) : (
              healthWarnings.map((p) => (
                <div key={p.id} className="border border-amber-200 bg-amber-50/50 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{p.page_key} ({p.url_path || '/'})</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {p.issues.map((iss: string) => (
                        <span key={iss} className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">{iss}</span>
                      ))}
                    </div>
                  </div>
                  <button type="button" onClick={() => openEditWizard(p)} className="px-3 py-1.5 rounded bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                    Fix in 6-Step Editor
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* 5. VERSION ROLLBACK */}
        {hubTab === 'versions' && (
          <div className="space-y-2 pt-2">
            {versions.length === 0 ? (
              <div className="p-6 text-center text-slate-400">No version snapshots recorded yet.</div>
            ) : (
              versions.map((v) => (
                <div key={v.id} className="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">Page #{v.landing_page} · {v.note}</div>
                    <div className="text-[11px] text-slate-500">Saved by {v.saved_by} on {String(v.created_at || '').slice(0, 16)}</div>
                  </div>
                  <button type="button" onClick={() => handleRestoreVersion(v.id, v.landing_page)} className="px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                    Restore Snapshot
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 6-STEP EDITOR MODAL */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {selectedId ? `Edit Landing Page: ${form.page_key}` : 'New SEO Landing Page (6-Step Wizard)'}
                </h3>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[
                    [1, '1. URL & Scope'],
                    [2, '2. Meta & SEO'],
                    [3, '3. Editorial Content'],
                    [4, '4. ScopeStats & Ranking'],
                    [5, '5. FAQs & Author'],
                    [6, '6. Review & Publish'],
                  ].map(([n, lbl]) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setWizardStep(n as number)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        wizardStep === n ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={() => setWizardOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">
                Close
              </button>
            </div>

            <form onSubmit={handleSavePage} className="p-6 space-y-4">
              {wizardStep === 1 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input required placeholder="Page Key (e.g. top-engineering-colleges-in-hyderabad)" value={form.page_key} onChange={(e) => setForm({ ...form, page_key: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <input placeholder="URL Path (e.g. /top-engineering-colleges-in-hyderabad)" value={form.url_path} onChange={(e) => setForm({ ...form, url_path: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <input placeholder="Live Href (e.g. /colleges?section=engineering&city=Hyderabad)" value={form.live_href} onChange={(e) => setForm({ ...form, live_href: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <select value={form.institution_type} onChange={(e) => setForm({ ...form, institution_type: e.target.value })} className="px-3 py-2 border rounded-lg">
                      <option value="engineering">Engineering</option>
                      <option value="management">Management</option>
                      <option value="boarding_school">Boarding School</option>
                    </select>
                    <input placeholder="City (optional)" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <input placeholder="State (optional)" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <input placeholder="Board / Stream" value={form.board_or_stream} onChange={(e) => setForm({ ...form, board_or_stream: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="px-3 py-2 border rounded-lg">
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>

                  {/* Suggested SEO URLs */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs">
                    <div className="font-bold text-slate-700">Suggested SEO URLs (Click to Apply):</div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        `/top-${form.institution_type === 'boarding_school' ? 'boarding-schools' : `${form.institution_type}-colleges`}-in-${(form.city || 'india').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                        `/best-${form.institution_type === 'boarding_school' ? 'boarding-schools' : `${form.institution_type}-colleges`}-in-${(form.city || form.state || 'india').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                        `/${form.institution_type === 'boarding_school' ? 'boarding-schools' : `${form.institution_type}-colleges`}-${(form.city || 'india').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-2027-28`,
                      ].map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => setForm({ ...form, url_path: sug })}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-blue-500 text-blue-700 font-mono text-[11px] cursor-pointer"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Strict URL Change & 301 Redirect Box */}
                  {selectedId && originalUrlPath && form.url_path && originalUrlPath.trim() !== form.url_path.trim() && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2 text-xs">
                      <div className="font-bold text-amber-900">
                        ⚠ Strict URL Change Detected: <span className="line-through text-rose-700">{originalUrlPath}</span> → <span className="text-emerald-700">{form.url_path}</span>
                      </div>
                      <label className="flex items-center gap-2 text-amber-900 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={createRedirectOnUrlChange}
                          onChange={(e) => setCreateRedirectOnUrlChange(e.target.checked)}
                        />
                        <span>Automatically create 301 Redirect from old URL to new URL (prevents broken links &amp; preserves SEO)</span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-3">
                  <input placeholder="SEO Meta Title (≤ 60 chars)" value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <textarea rows={2} placeholder="SEO Meta Description (≤ 160 chars)" value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <input placeholder="H1 Heading" value={form.h1} onChange={(e) => setForm({ ...form, h1: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <input placeholder="Breadcrumb Label" value={form.breadcrumb_label} onChange={(e) => setForm({ ...form, breadcrumb_label: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                </div>
              )}

              {wizardStep === 3 && (
                <div className="space-y-3">
                  <textarea rows={2} placeholder="Intro Paragraph (Above Listing)" value={form.intro_paragraph} onChange={(e) => setForm({ ...form, intro_paragraph: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <textarea rows={2} placeholder="Overview Section (Below Listing)" value={form.overview_text} onChange={(e) => setForm({ ...form, overview_text: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <textarea rows={2} placeholder="Why Popular Section" value={form.why_popular_text} onChange={(e) => setForm({ ...form, why_popular_text: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <textarea rows={2} placeholder="Admission Process Section" value={form.admission_process_text} onChange={(e) => setForm({ ...form, admission_process_text: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <textarea rows={2} placeholder="How to Choose Guide" value={form.how_to_choose_text} onChange={(e) => setForm({ ...form, how_to_choose_text: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <textarea rows={2} placeholder="Ranking & Verification Methodology" value={form.methodology_text} onChange={(e) => setForm({ ...form, methodology_text: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  <textarea rows={2} placeholder="Key Takeaways / Bottom Text" value={form.bottom_text} onChange={(e) => setForm({ ...form, bottom_text: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                </div>
              )}

              {wizardStep === 4 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border">
                    <span className="font-bold">Live ScopeStats: {form.institution_count} institutions · Avg ₹{form.avg_fee} · ★ {form.avg_rating}</span>
                    {selectedId && (
                      <button type="button" onClick={() => handleRecalculate()} className="px-3 py-1 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                        Recalculate Live ScopeStats
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select value={form.ranking_mode} onChange={(e) => setForm({ ...form, ranking_mode: e.target.value })} className="px-3 py-2 border rounded-lg">
                      <option value="weighted">Weighted (Rating + Fee)</option>
                      <option value="rating_desc">Highest Rating First</option>
                      <option value="fee_asc">Lowest Fee First</option>
                    </select>
                    <input type="number" step="0.05" value={form.rating_weight} onChange={(e) => setForm({ ...form, rating_weight: Number(e.target.value) })} placeholder="Rating Weight (0.7)" className="px-3 py-2 border rounded-lg" />
                    <input type="number" step="0.05" value={form.fee_weight} onChange={(e) => setForm({ ...form, fee_weight: Number(e.target.value) })} placeholder="Fee Weight (0.3)" className="px-3 py-2 border rounded-lg" />
                    <input placeholder="Max Fee Filter (₹)" value={form.fee_to} onChange={(e) => setForm({ ...form, fee_to: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <select value={form.default_sort} onChange={(e) => setForm({ ...form, default_sort: e.target.value })} className="px-3 py-2 border rounded-lg">
                      <option value="featured">Default Sort: Featured</option>
                      <option value="rating">Highest Rating</option>
                      <option value="fee_asc">Lowest Fee</option>
                    </select>
                    <label className="flex items-center gap-2 px-3 py-2 border rounded-lg text-xs font-semibold cursor-pointer">
                      <input type="checkbox" checked={Boolean(form.low_fees)} onChange={(e) => setForm({ ...form, low_fees: e.target.checked })} />
                      <span>Low Fees Focus</span>
                    </label>
                  </div>
                  <LandingBuilderRulesPanel
                    config={rulesConfig}
                    onChange={(rc) => {
                      setRulesConfig(rc);
                      setForm({ ...form, default_sort: rc.multiSort?.[0] || form.default_sort });
                    }}
                    totalCatalogCount={catalogInsts.length}
                    selectedCount={selectedInstSlugs.length}
                  />

                  {/* Filter & Select Colleges / Schools for this Landing Page */}
                  <div className="border border-slate-200 rounded-xl p-3 space-y-2.5 bg-slate-50/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900">Select Specific Colleges / Schools ({selectedInstSlugs.length} Selected)</span>
                      {selectedInstSlugs.length > 0 && (
                        <button type="button" onClick={() => setSelectedInstSlugs([])} className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer">
                          Clear Selected
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input value={instFilterSearch} onChange={(e) => setInstFilterSearch(e.target.value)} placeholder="Search college/school..." className="px-2.5 py-1.5 border rounded-lg bg-white text-xs" />
                      <input value={instFilterCity} onChange={(e) => setInstFilterCity(e.target.value)} placeholder="Filter city..." className="px-2.5 py-1.5 border rounded-lg bg-white text-xs" />
                      <input value={instFilterState} onChange={(e) => setInstFilterState(e.target.value)} placeholder="Filter state..." className="px-2.5 py-1.5 border rounded-lg bg-white text-xs" />
                    </div>
                    <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-lg bg-white divide-y divide-slate-100">
                      {catalogInsts
                        .filter((inst) => {
                          if (instFilterSearch.trim() && !inst.name.toLowerCase().includes(instFilterSearch.trim().toLowerCase())) return false;
                          if (instFilterCity.trim() && !inst.city.toLowerCase().includes(instFilterCity.trim().toLowerCase())) return false;
                          if (instFilterState.trim() && !inst.state.toLowerCase().includes(instFilterState.trim().toLowerCase())) return false;
                          return true;
                        })
                        .slice(0, 60)
                        .map((inst) => {
                          const checked = selectedInstSlugs.includes(inst.slug);
                          return (
                            <label key={inst.slug} className="flex items-center justify-between px-3 py-1.5 text-xs hover:bg-blue-50/50 cursor-pointer">
                              <span className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedInstSlugs((prev) =>
                                      prev.includes(inst.slug) ? prev.filter((x) => x !== inst.slug) : [...prev, inst.slug]
                                    )
                                  }
                                />
                                <strong className="text-slate-800">{inst.name}</strong>
                                <span className="text-[10px] text-slate-500">{[inst.city, inst.state].filter(Boolean).join(', ')}</span>
                              </span>
                              <span className="text-[10px] font-semibold text-amber-600">{Number(inst.rating) > 0 ? `★ ${Number(inst.rating).toFixed(1)}` : 'No reviews yet'}</span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 5 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input placeholder="Author Name" value={form.author_name} onChange={(e) => setForm({ ...form, author_name: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <input placeholder="Author Role" value={form.author_role} onChange={(e) => setForm({ ...form, author_role: e.target.value })} className="px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input placeholder="FAQ Question" value={faqDraft.question} onChange={(e) => setFaqDraft({ ...faqDraft, question: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <input placeholder="FAQ Answer" value={faqDraft.answer} onChange={(e) => setFaqDraft({ ...faqDraft, answer: e.target.value })} className="px-3 py-2 border rounded-lg" />
                    <button
                      type="button"
                      onClick={() => {
                        if (!faqDraft.question.trim()) return;
                        setForm({ ...form, custom_faqs: [...form.custom_faqs, faqDraft] });
                        setFaqDraft({ question: '', answer: '' });
                      }}
                      className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer"
                    >
                      + Add FAQ
                    </button>
                  </div>
                  {form.custom_faqs.map((fq, idx) => (
                    <div key={idx} className="flex justify-between p-2 rounded bg-slate-50 border">
                      <span><b>Q:</b> {fq.question}</span>
                      <button type="button" onClick={() => setForm({ ...form, custom_faqs: form.custom_faqs.filter((_, i) => i !== idx) })} className="text-rose-600 font-semibold cursor-pointer">Remove</button>
                    </div>
                  ))}
                  <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/60 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900">Filter &amp; Apply FAQs by State / City / Topic ({sharedFaqs.length})</span>
                      <input
                        value={faqSearchFilter}
                        onChange={(e) => setFaqSearchFilter(e.target.value)}
                        placeholder={`Filter FAQs (e.g. ${form.city || form.state || 'fees, admission'})...`}
                        className="px-2.5 py-1 border rounded-lg bg-white text-xs w-60"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1.5">
                      {sharedFaqs
                        .filter((sf) => {
                          const q = faqSearchFilter.trim().toLowerCase();
                          if (!q) return true;
                          return `${sf.question} ${sf.answer}`.toLowerCase().includes(q);
                        })
                        .map((sf) => (
                          <div key={sf.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200 text-xs">
                            <span className="truncate"><b>{sf.question}</b></span>
                            <button
                              type="button"
                              onClick={() => {
                                if (!form.custom_faqs.some((x) => x.question === sf.question)) {
                                  setForm({ ...form, custom_faqs: [...form.custom_faqs, { question: sf.question, answer: sf.answer }] });
                                }
                              }}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                            >
                              + Apply FAQ
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 6 && (
                <div className="bg-slate-50 border rounded-xl p-4 space-y-2">
                  <div className="font-bold text-slate-900">Ready to Save &amp; Publish</div>
                  <div>Page Key: <b>{form.page_key}</b> · URL: <b>{form.live_href || form.url_path}</b></div>
                  <div>SEO Title: <b>{form.seo_title || '—'}</b></div>
                  <div>H1: <b>{form.h1 || '—'}</b> · FAQs: <b>{form.custom_faqs.length}</b></div>
                </div>
              )}

              <div className="flex justify-between pt-3 border-t">
                <button type="button" disabled={wizardStep <= 1} onClick={() => setWizardStep((s) => Math.max(1, s - 1))} className="px-4 py-2 rounded-lg border border-slate-300 disabled:opacity-40 cursor-pointer">
                  ← Previous Step
                </button>
                <div className="flex gap-2">
                  {wizardStep < 6 && (
                    <button type="button" onClick={() => setWizardStep((s) => Math.min(6, s + 1))} className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer">
                      Next Step →
                    </button>
                  )}
                  <button type="submit" className="px-5 py-2 rounded-lg bg-blue-600 text-white font-bold cursor-pointer">
                    Save &amp; Publish Landing Page
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
