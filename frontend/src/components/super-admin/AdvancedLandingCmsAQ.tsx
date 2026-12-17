'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { RichTextEditor } from '../RichTextEditor';
import { ImageUploadField } from '../ImageUploadField';
import {
  LandingSectionsRenderer,
  type AQCustomFaqItem,
  type AQLandingSection,
} from '../LandingSectionsRenderer';
import {
  FilterBuilderModalAQ,
  type AQFilterConfigPayload,
  type AQFilterOptionsCatalog,
  type AQSavedGroup,
} from './FilterBuilderModalAQ';
import { AQ_SECTION_TYPE_LABELS, SectionEditorPanelAQ } from './SectionEditorPanelAQ';

interface AQSeoConfig {
  seoTitle: string;
  metaDescription: string;
  h1: string;
  focusKeyword: string;
  secondaryKeywords: string[];
  canonicalUrl: string;
  noIndex: boolean;
  noFollow: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  schemaTypes: string[];
  includeInSitemap: boolean;
}

interface AQLandingPageItem {
  id: string;
  pageKey: string;
  pageName: string;
  urlPath: string;
  liveHref: string;
  status: 'published' | 'draft';
  city: string;
  state: string;
  type: string;
  board: string;
  schoolCount: number;
  seoStatus: string;
  seoConfig: AQSeoConfig;
  draftSeoConfig?: AQSeoConfig | null;
  sections: AQLandingSection[];
  draftSections?: AQLandingSection[] | null;
  hasDraftChanges?: boolean;
  customFaqs: AQCustomFaqItem[];
  updatedAt: string;
}

const EMPTY_SEO: AQSeoConfig = {
  seoTitle: '',
  metaDescription: '',
  h1: '',
  focusKeyword: '',
  secondaryKeywords: [],
  canonicalUrl: '',
  noIndex: false,
  noFollow: false,
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  schemaTypes: ['BreadcrumbList', 'ItemList', 'FAQPage'],
  includeInSitemap: true,
};

const SHARED_SCOPES = [
  { value: 'shared_all', label: 'All Landing Pages (Global Fallback)' },
  { value: 'shared_boarding_school', label: 'Boarding Schools' },
  { value: 'shared_engineering', label: 'Engineering Colleges' },
  { value: 'shared_management', label: 'Management / MBA Colleges' },
  { value: 'shared_colleges', label: 'All Colleges' },
];

function makeNewSectionAQ(type: string, order: number, defaultScope = 'boarding_school'): AQLandingSection {
  const base: AQLandingSection = {
    id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    heading: AQ_SECTION_TYPE_LABELS[type] || 'New Content Section',
    intro: '',
    note: '',
    bodyHtml: '',
    visible: true,
    order,
    source: 'individual',
    tables: [],
    links: [],
  };
  if (['top_schools_table', 'school_category_table', 'top_popularity', 'custom_table'].includes(type)) {
    base.tables = [
      {
        id: `tbl-${Date.now()}`,
        heading: base.heading,
        visible: true,
        mode: type === 'custom_table' ? 'manual' : 'dynamic',
        selectionMode: 'all_matching',
        filters: { combinator: 'AND', institutionScope: defaultScope },
        sortBy: type === 'top_popularity' ? 'most_viewed' : 'highest_rated',
        limit: type === 'top_popularity' ? 5 : 10,
        missingValueLabel: 'Not Available',
        columns: [
          { id: 'c1', label: 'Institution Name', field: 'name' },
          { id: 'c2', label: 'Board / Stream', field: 'boardsOrStreams' },
          { id: 'c3', label: 'Approx. Annual Fees', field: 'feeLabel' },
          { id: 'c4', label: 'Year Est.', field: 'founded' },
        ],
        rows: type === 'custom_table' ? [{ id: `r-${Date.now()}`, cells: [{ text: '' }, { text: '' }, { text: '' }, { text: '' }] }] : [],
      },
    ];
  } else if (type === 'key_highlights') {
    base.highlightsRows = [
      { id: 'h1', category: 'Total Verified Institutions', details: '{{total_institutions}}' },
      { id: 'h2', category: 'Boards / Streams', details: '{{board_distribution}}' },
      { id: 'h3', category: 'Fee Range Breakdown', details: '{{fee_breakdown}}' },
      { id: 'h4', category: 'Ownership Breakdown', details: '{{ownership_breakdown}}' },
      { id: 'h5', category: 'Top Institutions', details: '{{top_institutions}}' },
    ];
  } else if (type === 'quick_facts') {
    base.quickFacts = [{ id: 'f1', label: 'Admission Window', value: 'September – March', note: 'Verify by campus' }];
  } else if (type === 'admission_process') {
    base.admissionSteps = [
      { id: 's1', stepNumber: 1, title: 'Enquiry & Application', description: 'Compare campuses and submit enquiry.', timeline: 'Oct – Jan' },
      { id: 's2', stepNumber: 2, title: 'Assessment & Verification', description: 'Attend interaction/counselling and verify documents.', timeline: 'Jan – Mar' },
    ];
    base.documentsRequired = ['Academic Transcripts', 'ID Proof', 'Transfer / Migration Certificate'];
  } else if (type === 'editorial_desk') {
    base.editorialAuthor = {
      name: 'AdmissionQuest Editorial & Research Desk',
      role: 'Institution Verification Team',
      badge: 'Verified Research Desk',
      updatedDate: new Date().toISOString().slice(0, 10),
      bio: 'Compiled from verified institution records and approved reviews.',
    };
  } else if (type === 'interactive_comparison') {
    base.comparisonConfig = {
      selectionMode: 'all_matching',
      filters: { combinator: 'AND', institutionScope: defaultScope },
      sortBy: 'highest_rated',
      limit: 30,
      enableSearch: true,
      enableBoardFilter: true,
      enableFeeFilter: true,
      enableSort: true,
    };
  } else if (type === 'verified_reviews') {
    base.maxReviews = 6;
  } else if (type === 'faqs') {
    base.enableFaqSchema = true;
  }
  return base;
}

export function AdvancedLandingCmsAQ() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const showToast = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 4500);
  }, []);

  const [hubTab, setHubTab] = useState<'pages' | 'templates' | 'groups' | 'shared'>('pages');
  const [pages, setPages] = useState<AQLandingPageItem[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [schoolGroups, setSchoolGroups] = useState<AQSavedGroup[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [sharedBelowMap, setSharedBelowMap] = useState<Record<string, any>>({});
  const [filterOptions, setFilterOptions] = useState<AQFilterOptionsCatalog>({
    states: [],
    cities: [],
    boards: [],
    categories: [],
    genders: [],
  });
  const [dbFieldOptions, setDbFieldOptions] = useState<Record<string, string>>({});
  const [sortOptions, setSortOptions] = useState<{ value: string; label: string }[]>([]);
  const [blogsCatalog, setBlogsCatalog] = useState<any[]>([]);

  // Hub filters
  const [searchQ, setSearchQ] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [filterState, setFilterState] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const [pageMetaModal, setPageMetaModal] = useState<any>(null);

  // Page workspace
  const [activePage, setActivePage] = useState<AQLandingPageItem | null>(null);
  const [pageTab, setPageTab] = useState<'sections' | 'editor' | 'faqs' | 'seo' | 'preview' | 'history'>('sections');
  const [workingSections, setWorkingSections] = useState<AQLandingSection[]>([]);
  const [workingSeo, setWorkingSeo] = useState<AQSeoConfig>(EMPTY_SEO);
  const [workingFaqs, setWorkingFaqs] = useState<AQCustomFaqItem[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [addSectionType, setAddSectionType] = useState('top_schools_table');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewSections, setPreviewSections] = useState<AQLandingSection[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Templates & Groups modals
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [tplFilterOpen, setTplFilterOpen] = useState(false);
  const [applyModal, setApplyModal] = useState<any>(null);
  const [editingGroup, setEditingGroup] = useState<AQSavedGroup | null>(null);
  const [grpFilterOpen, setGrpFilterOpen] = useState(false);

  // Shared content
  const [sharedScope, setSharedScope] = useState('shared_all');
  const [editingSharedSecId, setEditingSharedSecId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mainRes, blogsRes] = await Promise.all([
        api.get('/sections/landing-cms/pages/'),
        api.get('/sections/landing-cms/blogs-picker/').catch(() => null),
      ]);
      const d = mainRes.data || {};
      setPages(Array.isArray(d.pages) ? d.pages : []);
      setTemplates(Array.isArray(d.templates) ? d.templates : []);
      setSchoolGroups(Array.isArray(d.schoolGroups) ? d.schoolGroups : []);
      setVersions(Array.isArray(d.versions) ? d.versions : []);
      setSharedBelowMap(d.sharedBelow || {});
      if (d.filterOptions) setFilterOptions(d.filterOptions);
      if (d.dbFieldOptions) setDbFieldOptions(d.dbFieldOptions);
      if (d.sortOptions) setSortOptions(d.sortOptions);
      if (blogsRes?.data?.blogs) setBlogsCatalog(blogsRes.data.blogs);
    } catch (e: any) {
      showToast('err', e?.response?.data?.error || 'Failed to load Landing Page CMS.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openPageEditor = async (pg: AQLandingPageItem) => {
    try {
      const res = await api.get(`/sections/landing-cms/pages/${encodeURIComponent(pg.pageKey)}/`, {
        params: { draft: 1 },
      });
      const full: AQLandingPageItem = res.data?.page || pg;
      setActivePage(full);
      const secs = full.draftSections?.length ? full.draftSections : full.sections || [];
      setWorkingSections(secs);
      setWorkingSeo(full.draftSeoConfig || full.seoConfig || EMPTY_SEO);
      setWorkingFaqs(full.customFaqs || []);
      setPreviewSections(res.data?.resolvedSections || secs);
      setSelectedSectionId(secs[0]?.id || null);
      setPageTab('sections');
    } catch (e: any) {
      showToast('err', e?.response?.data?.error || 'Failed to open page editor.');
    }
  };

  const refreshPreview = async (pageKey: string) => {
    setPreviewLoading(true);
    try {
      const res = await api.get(`/sections/landing-cms/pages/${encodeURIComponent(pageKey)}/`, {
        params: { draft: 1 },
      });
      if (res.data?.resolvedSections) setPreviewSections(res.data.resolvedSections);
    } catch {
      // fallback
    } finally {
      setPreviewLoading(false);
    }
  };

  const persistActivePage = async (cmsAction: 'save_draft' | 'publish' | 'discard_draft') => {
    if (!activePage) return;
    setSaving(true);
    try {
      const res = await api.post('/sections/landing-cms/pages/', {
        ...activePage,
        cmsAction,
        sections: workingSections.map((s, i) => ({ ...s, order: i + 1 })),
        seoConfig: workingSeo,
        customFaqs: workingFaqs.map((f, i) => ({ ...f, order: i + 1 })),
        status: cmsAction === 'publish' ? 'published' : activePage.status,
      });
      if (res.data?.pages) setPages(res.data.pages);
      if (res.data?.page) {
        const p: AQLandingPageItem = res.data.page;
        setActivePage(p);
        if (cmsAction === 'discard_draft') {
          setWorkingSections(p.sections || []);
          setWorkingSeo(p.seoConfig || EMPTY_SEO);
        }
        await refreshPreview(p.pageKey);
      }
      showToast(
        'ok',
        cmsAction === 'publish'
          ? 'Published live! All sections, tables, FAQs, and SEO settings updated.'
          : cmsAction === 'discard_draft'
            ? 'Draft discarded.'
            : 'Draft saved safely (live site unchanged until Publish).',
      );
    } catch (e: any) {
      showToast('err', e?.response?.data?.error || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const savePageMetaModal = async () => {
    if (!pageMetaModal?.urlPath?.trim()) {
      showToast('err', 'URL slug is required.');
      return;
    }
    setSaving(true);
    try {
      if (pageMetaModal.mode === 'rename' && pageMetaModal.pageKey) {
        const res = await api.patch(`/sections/landing-cms/pages/${encodeURIComponent(pageMetaModal.pageKey)}/`, pageMetaModal);
        if (res.data?.pages) setPages(res.data.pages);
        showToast('ok', 'Landing page updated.');
      } else {
        const scope = pageMetaModal.type || 'boarding_school';
        const res = await api.post('/sections/landing-cms/pages/', {
          cmsAction: 'publish',
          pageKey: pageMetaModal.urlPath,
          pageName: pageMetaModal.pageName,
          urlPath: pageMetaModal.urlPath,
          liveHref: pageMetaModal.liveHref || `/${pageMetaModal.urlPath}`,
          city: pageMetaModal.city,
          state: pageMetaModal.state,
          type: scope,
          board: pageMetaModal.board,
          status: pageMetaModal.status || 'draft',
          seoConfig: { ...EMPTY_SEO, h1: pageMetaModal.pageName, seoTitle: `${pageMetaModal.pageName} | Fees & Admissions` },
          sections: [
            makeNewSectionAQ('top_schools_table', 1, scope),
            makeNewSectionAQ('key_highlights', 2, scope),
            makeNewSectionAQ('faqs', 3, scope),
          ],
        });
        if (res.data?.pages) setPages(res.data.pages);
        showToast('ok', 'New landing page created!');
      }
      setPageMetaModal(null);
    } catch (e: any) {
      showToast('err', e?.response?.data?.error || 'Failed to save page.');
    } finally {
      setSaving(false);
    }
  };

  const duplicatePage = async (pg: AQLandingPageItem) => {
    try {
      const res = await api.post('/sections/landing-cms/pages/', { cmsAction: 'duplicate', sourceId: pg.pageKey });
      if (res.data?.pages) setPages(res.data.pages);
      showToast('ok', `Duplicated "${pg.pageName}" as draft.`);
    } catch {
      showToast('err', 'Duplicate failed.');
    }
  };

  const toggleStatus = async (pg: AQLandingPageItem) => {
    const next = pg.status === 'published' ? 'draft' : 'published';
    try {
      const res = await api.patch(`/sections/landing-cms/pages/${encodeURIComponent(pg.pageKey)}/`, { status: next });
      if (res.data?.pages) setPages(res.data.pages);
      showToast('ok', next === 'published' ? 'Published.' : 'Unpublished (Draft).');
    } catch {
      showToast('err', 'Status update failed.');
    }
  };

  const deletePage = async (pageKey: string) => {
    try {
      const res = await api.delete(`/sections/landing-cms/pages/${encodeURIComponent(pageKey)}/`);
      if (res.data?.pages) setPages(res.data.pages);
      setConfirmDeleteKey(null);
      showToast('ok', 'Landing page deleted.');
    } catch {
      showToast('err', 'Delete failed.');
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const t = idx + dir;
    if (t < 0 || t >= workingSections.length) return;
    setWorkingSections((prev) => {
      const next = [...prev];
      const [it] = next.splice(idx, 1);
      next.splice(t, 0, it);
      return next.map((s, i) => ({ ...s, order: i + 1 }));
    });
  };

  const handleDropSection = (targetId: string) => {
    if (!draggedSectionId || draggedSectionId === targetId) return;
    setWorkingSections((prev) => {
      const from = prev.findIndex((s) => s.id === draggedSectionId);
      const to = prev.findIndex((s) => s.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it);
      return next.map((s, i) => ({ ...s, order: i + 1 }));
    });
    setDraggedSectionId(null);
  };

  const saveAsTemplateFromBuilder = async (cfg: AQFilterConfigPayload, heading: string, sectionType: string) => {
    try {
      const res = await api.post('/sections/landing-cms/templates/', {
        name: `${heading} Template`,
        description: 'Saved from Filter Builder',
        sectionType,
        heading,
        tableMode: 'dynamic',
        ...cfg,
      });
      if (res.data?.templates) setTemplates(res.data.templates);
      showToast('ok', 'Saved as Reusable Template!');
    } catch {
      showToast('err', 'Failed to save template.');
    }
  };

  const saveAsGroupFromBuilder = async (cfg: AQFilterConfigPayload, name: string) => {
    try {
      const res = await api.post('/sections/landing-cms/groups/', {
        name,
        description: 'Saved from Filter Builder',
        selectionMode: cfg.selectionMode === 'manual' ? 'manual' : 'all_matching',
        filters: cfg.filters,
        selectedSchoolIds: cfg.selectedSchoolIds,
      });
      if (res.data?.schoolGroups) setSchoolGroups(res.data.schoolGroups);
      showToast('ok', 'Saved as Reusable Institution Group!');
    } catch {
      showToast('err', 'Failed to save group.');
    }
  };

  const runBulkApply = async (dryRun: boolean) => {
    if (!applyModal) return;
    try {
      const res = await api.post('/sections/landing-cms/templates/apply/', {
        templateId: applyModal.template.id,
        targetMode: applyModal.targetMode,
        pageIds: applyModal.pageIds,
        pageFilter: { city: applyModal.city, state: applyModal.state, type: applyModal.type, board: applyModal.board },
        mode: applyModal.mode,
        preserveCustom: applyModal.preserveCustom,
        dryRun,
      });
      if (dryRun) {
        setApplyModal((m: any) => ({ ...m, dryRunResult: res.data }));
      } else {
        if (res.data?.pages) setPages(res.data.pages);
        showToast('ok', `Template applied to ${res.data?.appliedCount ?? 0} page(s).`);
        setApplyModal(null);
      }
    } catch {
      showToast('err', 'Bulk apply failed.');
    }
  };

  const activeShared = sharedBelowMap[sharedScope] || { sharedSections: [] };
  const updateShared = (partial: Record<string, any>) =>
    setSharedBelowMap((prev) => ({ ...prev, [sharedScope]: { ...(prev[sharedScope] || {}), ...partial } }));

  const saveShared = async () => {
    setSaving(true);
    try {
      await api.post('/sections/landing-cms/shared/', { scope: sharedScope, ...activeShared });
      showToast('ok', `Saved Shared Content & Shared Sections for ${sharedScope}.`);
    } catch {
      showToast('err', 'Failed to save shared content.');
    } finally {
      setSaving(false);
    }
  };

  const restoreVersion = async (versionId: string) => {
    try {
      const res = await api.post('/sections/landing-cms/restore-version/', { versionId });
      if (res.data?.pages) setPages(res.data.pages);
      if (res.data?.page) await openPageEditor(res.data.page);
      showToast('ok', 'Version restored!');
    } catch {
      showToast('err', 'Restore failed.');
    }
  };

  const filteredPages = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return pages.filter((p) => {
      if (q && !`${p.pageName} ${p.urlPath} ${p.city} ${p.state} ${p.type} ${p.board}`.toLowerCase().includes(q)) return false;
      if (filterCity && p.city.toLowerCase() !== filterCity.toLowerCase()) return false;
      if (filterState && p.state.toLowerCase() !== filterState.toLowerCase()) return false;
      if (filterType && p.type.toLowerCase() !== filterType.toLowerCase()) return false;
      if (filterStatus && p.status !== filterStatus) return false;
      return true;
    });
  }, [pages, searchQ, filterCity, filterState, filterType, filterStatus]);

  const selectedSection = useMemo(
    () => workingSections.find((s) => s.id === selectedSectionId) || null,
    [workingSections, selectedSectionId],
  );

  const pageVersions = useMemo(
    () => (activePage ? versions.filter((v) => v.pageId === activePage.pageKey || v.urlPath === activePage.urlPath) : []),
    [versions, activePage],
  );

  return (
    <div className="space-y-5">
      {toast && (
        <div
          className={`fixed right-5 top-20 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 text-xs font-bold shadow-lg ${
            toast.kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">✕</button>
        </div>
      )}

      {activePage ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setActivePage(null)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold cursor-pointer">
                  ← All Landing Pages
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">{activePage.pageName}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${activePage.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {activePage.status}
                    </span>
                    {activePage.hasDraftChanges && (
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">Draft Pending</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 font-mono">{activePage.liveHref} · {workingSections.length} sections · {workingFaqs.length} FAQs</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {activePage.hasDraftChanges && (
                  <button type="button" disabled={saving} onClick={() => persistActivePage('discard_draft')} className="rounded-xl border border-rose-200 px-3 py-2 font-bold text-rose-700 cursor-pointer">
                    Discard Draft
                  </button>
                )}
                <button type="button" disabled={saving} onClick={() => persistActivePage('save_draft')} className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 font-bold text-indigo-800 cursor-pointer">
                  {saving ? 'Saving...' : 'Save Draft'}
                </button>
                <button type="button" disabled={saving} onClick={() => persistActivePage('publish')} className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white cursor-pointer">
                  {saving ? 'Publishing...' : '✓ Publish Live'}
                </button>
                <a href={activePage.liveHref} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 px-3 py-2 font-bold text-slate-700">
                  View Live ↗
                </a>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
              {[
                { id: 'sections', label: `Sections Manager (${workingSections.length})` },
                { id: 'editor', label: 'Section & Table Builder' },
                { id: 'faqs', label: `FAQs Manager (${workingFaqs.length})` },
                { id: 'seo', label: 'SEO Settings (13 Fields)' },
                { id: 'preview', label: 'Responsive Live Preview' },
                { id: 'history', label: `Revision History (${pageVersions.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setPageTab(t.id as any);
                    if (t.id === 'preview' && activePage) refreshPreview(activePage.pageKey);
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                    pageTab === t.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {pageTab === 'sections' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">All Content Sections (Drag rows or use ↑/↓)</h3>
                  <p className="text-xs text-slate-500">Add unlimited sections, custom manual or dynamic DB tables, and reorder freely.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select value={addSectionType} onChange={(e) => setAddSectionType(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold">
                    {Object.entries(AQ_SECTION_TYPE_LABELS).map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const sec = makeNewSectionAQ(addSectionType, workingSections.length + 1, activePage.type || 'boarding_school');
                      setWorkingSections((prev) => [...prev, sec]);
                      setSelectedSectionId(sec.id);
                      setPageTab('editor');
                    }}
                    className="rounded-xl bg-indigo-600 px-3.5 py-2 font-bold text-white cursor-pointer"
                  >
                    + Add New Section
                  </button>
                  {templates.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const tpl = templates.find((t) => t.id === e.target.value);
                        if (tpl) {
                          const sec: AQLandingSection = {
                            id: `sec-${Date.now()}`,
                            type: tpl.sectionType || 'school_category_table',
                            heading: tpl.heading || tpl.name,
                            intro: tpl.intro || '',
                            note: tpl.note || '',
                            visible: true,
                            order: workingSections.length + 1,
                            source: 'individual',
                            templateId: tpl.id,
                            tables: [{
                              id: `tbl-${Date.now()}`,
                              heading: tpl.heading || tpl.name,
                              visible: true,
                              mode: tpl.tableMode || 'dynamic',
                              selectionMode: tpl.selectionMode || 'all_matching',
                              groupId: tpl.groupId || '',
                              selectedSchoolIds: tpl.selectedSchoolIds || [],
                              filters: tpl.filters || {},
                              sortBy: tpl.sortBy || 'highest_rated',
                              limit: tpl.limit || 10,
                              missingValueLabel: tpl.missingValueLabel || 'Not Available',
                              columns: tpl.columns || [],
                            }],
                          };
                          setWorkingSections((prev) => [...prev, sec]);
                          showToast('ok', `Added section from "${tpl.name}".`);
                        }
                        e.currentTarget.value = '';
                      }}
                      className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 font-bold text-indigo-800"
                    >
                      <option value="">+ Apply Existing Template...</option>
                      {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                      <th className="px-3 py-2.5">Order</th>
                      <th className="px-3 py-2.5">Section Heading</th>
                      <th className="px-3 py-2.5">Type</th>
                      <th className="px-3 py-2.5 text-center">Tables</th>
                      <th className="px-3 py-2.5">Visibility</th>
                      <th className="px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {workingSections.map((sec, idx) => (
                      <tr
                        key={sec.id}
                        draggable
                        onDragStart={() => setDraggedSectionId(sec.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropSection(sec.id)}
                        className="hover:bg-slate-50"
                      >
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <span className="cursor-grab text-slate-400">⠿</span>
                            <span className="font-bold">{idx + 1}</span>
                            <button type="button" onClick={() => moveSection(idx, -1)} className="rounded border px-1 text-[10px] cursor-pointer">↑</button>
                            <button type="button" onClick={() => moveSection(idx, 1)} className="rounded border px-1 text-[10px] cursor-pointer">↓</button>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="text"
                            value={sec.heading}
                            onChange={(e) => setWorkingSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, heading: e.target.value } : s)))}
                            className="w-full min-w-[200px] rounded border border-transparent px-1.5 py-1 font-bold hover:border-slate-200 focus:border-indigo-400 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">{AQ_SECTION_TYPE_LABELS[sec.type] || sec.type}</span>
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-indigo-700">{sec.tables?.length || 0}</td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => setWorkingSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, visible: s.visible === false } : s)))}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${sec.visible !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                          >
                            {sec.visible !== false ? 'Visible' : 'Hidden'}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1">
                            <button type="button" onClick={() => { setSelectedSectionId(sec.id); setPageTab('editor'); }} className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 cursor-pointer">Edit</button>
                            <button
                              type="button"
                              onClick={() => {
                                const clone = { ...JSON.parse(JSON.stringify(sec)), id: `sec-${Date.now()}`, heading: `${sec.heading} (Copy)`, order: workingSections.length + 1 };
                                setWorkingSections((prev) => [...prev, clone]);
                              }}
                              className="rounded-lg border px-2 py-1 font-semibold cursor-pointer"
                            >
                              Copy
                            </button>
                            <button type="button" onClick={() => setWorkingSections((prev) => prev.filter((s) => s.id !== sec.id))} className="rounded-lg border border-rose-200 px-2 py-1 text-rose-600 cursor-pointer">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {pageTab === 'editor' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-3 space-y-1.5 self-start">
                <div className="px-2 pb-1 text-[11px] font-bold uppercase text-slate-500">Page Sections ({workingSections.length})</div>
                {workingSections.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSectionId(s.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs cursor-pointer ${
                      selectedSectionId === s.id ? 'bg-indigo-600 font-bold text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">{idx + 1}. {s.heading}</span>
                  </button>
                ))}
              </div>
              <div className="lg:col-span-9 rounded-2xl border border-slate-200 bg-white p-5">
                {selectedSection ? (
                  <SectionEditorPanelAQ
                    section={selectedSection}
                    filterOptions={filterOptions}
                    dbFieldOptions={dbFieldOptions}
                    sortOptions={sortOptions}
                    schoolGroups={schoolGroups}
                    blogsCatalog={blogsCatalog}
                    onChange={(u) => setWorkingSections((prev) => prev.map((s) => (s.id === u.id ? u : s)))}
                    onSaveAsTemplate={saveAsTemplateFromBuilder}
                    onSaveAsGroup={saveAsGroupFromBuilder}
                    onBack={() => setPageTab('sections')}
                  />
                ) : (
                  <div className="py-10 text-center text-xs text-slate-500">Select or add a section to edit.</div>
                )}
              </div>
            </div>
          )}

          {pageTab === 'faqs' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Dedicated FAQs Manager</h3>
                <button
                  type="button"
                  onClick={() => setWorkingFaqs((prev) => [...prev, { id: `faq-${Date.now()}`, question: '', answer: '', status: 'active', order: prev.length + 1 }])}
                  className="rounded-xl bg-indigo-600 px-3.5 py-2 font-bold text-white cursor-pointer"
                >
                  + Add New FAQ
                </button>
              </div>
              {workingFaqs.map((faq, idx) => (
                <div key={faq.id || idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-indigo-700">FAQ #{idx + 1}</span>
                    <button type="button" onClick={() => setWorkingFaqs((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-600 font-semibold cursor-pointer">Delete</button>
                  </div>
                  <input type="text" value={faq.question} onChange={(e) => setWorkingFaqs((prev) => prev.map((f, i) => (i === idx ? { ...f, question: e.target.value } : f)))} placeholder="Question" className="w-full rounded-lg border bg-white px-3 py-2 font-semibold" />
                  <textarea rows={2} value={faq.answer} onChange={(e) => setWorkingFaqs((prev) => prev.map((f, i) => (i === idx ? { ...f, answer: e.target.value } : f)))} placeholder="Answer" className="w-full rounded-lg border bg-white px-3 py-2" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" value={faq.linkLabel || ''} onChange={(e) => setWorkingFaqs((prev) => prev.map((f, i) => (i === idx ? { ...f, linkLabel: e.target.value } : f)))} placeholder="Optional link label" className="rounded-lg border bg-white px-2.5 py-1.5" />
                    <input type="text" value={faq.linkHref || ''} onChange={(e) => setWorkingFaqs((prev) => prev.map((f, i) => (i === idx ? { ...f, linkHref: e.target.value } : f)))} placeholder="Optional link URL" className="rounded-lg border bg-white px-2.5 py-1.5" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {pageTab === 'seo' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <h3 className="text-sm font-bold text-slate-900">Complete Page SEO Settings (13 Fields)</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="font-bold">SEO Title ({workingSeo.seoTitle.length}/60)</label>
                  <input type="text" value={workingSeo.seoTitle} onChange={(e) => setWorkingSeo((s) => ({ ...s, seoTitle: e.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="font-bold">H1 Heading</label>
                  <input type="text" value={workingSeo.h1} onChange={(e) => setWorkingSeo((s) => ({ ...s, h1: e.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div className="md:col-span-2">
                  <label className="font-bold">Meta Description ({workingSeo.metaDescription.length}/160)</label>
                  <textarea rows={2} value={workingSeo.metaDescription} onChange={(e) => setWorkingSeo((s) => ({ ...s, metaDescription: e.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="font-bold">Focus Keyword</label>
                  <input type="text" value={workingSeo.focusKeyword} onChange={(e) => setWorkingSeo((s) => ({ ...s, focusKeyword: e.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="font-bold">Secondary Keywords (comma-separated)</label>
                  <input type="text" value={(workingSeo.secondaryKeywords || []).join(', ')} onChange={(e) => setWorkingSeo((s) => ({ ...s, secondaryKeywords: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) }))} className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="font-bold">Canonical URL</label>
                  <input type="text" value={workingSeo.canonicalUrl} onChange={(e) => setWorkingSeo((s) => ({ ...s, canonicalUrl: e.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <ImageUploadField
                    label="OG Image (Upload or URL)"
                    value={workingSeo.ogImage}
                    onChange={(val) => setWorkingSeo((s) => ({ ...s, ogImage: val }))}
                    placeholder="https://... or upload OG image"
                  />
                </div>
                <div>
                  <label className="font-bold">OG Title</label>
                  <input type="text" value={workingSeo.ogTitle} onChange={(e) => setWorkingSeo((s) => ({ ...s, ogTitle: e.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
                <div>
                  <label className="font-bold">OG Description</label>
                  <input type="text" value={workingSeo.ogDescription} onChange={(e) => setWorkingSeo((s) => ({ ...s, ogDescription: e.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-2" />
                </div>
              </div>
              <div className="flex flex-wrap gap-5 rounded-xl border bg-slate-50 p-4">
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={!workingSeo.noIndex} onChange={(e) => setWorkingSeo((s) => ({ ...s, noIndex: !e.target.checked }))} /> Indexable
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={!workingSeo.noFollow} onChange={(e) => setWorkingSeo((s) => ({ ...s, noFollow: !e.target.checked }))} /> Follow Links
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={workingSeo.includeInSitemap !== false} onChange={(e) => setWorkingSeo((s) => ({ ...s, includeInSitemap: e.target.checked }))} /> Include in Sitemap
                </label>
              </div>
            </div>
          )}

          {pageTab === 'preview' && (
            <div className="rounded-2xl border border-slate-200 bg-slate-100 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold">Viewport:</span>
                  {(['desktop', 'tablet', 'mobile'] as const).map((d) => (
                    <button key={d} type="button" onClick={() => setPreviewDevice(d)} className={`rounded-lg px-3 py-1.5 font-bold capitalize cursor-pointer ${previewDevice === d ? 'bg-indigo-600 text-white' : 'bg-slate-100'}`}>
                      {d}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => persistActivePage('save_draft')} disabled={saving} className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700 cursor-pointer">
                  {previewLoading || saving ? 'Refreshing...' : '↻ Save Draft & Refresh Dynamic Data'}
                </button>
              </div>
              <div className="mx-auto rounded-2xl border border-slate-300 bg-slate-50 p-4" style={{ maxWidth: previewDevice === 'mobile' ? 390 : previewDevice === 'tablet' ? 768 : '100%' }}>
                <h1 className="mb-4 text-2xl font-extrabold text-slate-900">{workingSeo.h1 || activePage.pageName}</h1>
                <LandingSectionsRenderer sections={previewSections.length ? previewSections : workingSections} faqs={workingFaqs} compact={previewDevice === 'mobile'} />
              </div>
            </div>
          )}

          {pageTab === 'history' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
              <h3 className="text-sm font-bold">Revision History &amp; One-Click Restore</h3>
              {pageVersions.length === 0 ? (
                <div className="rounded-xl border border-dashed p-6 text-center text-slate-500">No revisions saved yet.</div>
              ) : (
                <div className="divide-y rounded-xl border">
                  {pageVersions.map((v) => (
                    <div key={v.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <div className="font-bold">{v.action}</div>
                        <div className="text-[11px] text-slate-500">{v.savedAt}</div>
                      </div>
                      <button type="button" onClick={() => restoreVersion(v.id)} className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700 cursor-pointer">
                        ↺ Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'pages', label: `All Landing Pages (${pages.length})` },
                { id: 'templates', label: `Content Templates (${templates.length})` },
                { id: 'groups', label: `Saved Institution Groups (${schoolGroups.length})` },
                { id: 'shared', label: 'Shared Below Content & Shared Sections' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHubTab(t.id as any)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${hubTab === t.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {hubTab === 'pages' && (
              <button
                type="button"
                onClick={() => setPageMetaModal({ mode: 'create', pageName: '', urlPath: '', liveHref: '', city: '', state: '', type: 'boarding_school', board: '', status: 'draft' })}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                + Create New Landing Page
              </button>
            )}
          </div>

          {hubTab === 'pages' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <input type="text" value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Search page name, URL, city..." className="lg:col-span-2 rounded-xl border bg-slate-50 px-3 py-2" />
                <input type="text" value={filterCity} onChange={(e) => setFilterCity(e.target.value)} placeholder="Filter City..." className="rounded-xl border bg-slate-50 px-3 py-2" />
                <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="rounded-xl border bg-slate-50 px-2.5 py-2">
                  <option value="">All Categories</option>
                  <option value="boarding_school">Boarding Schools</option>
                  <option value="engineering">Engineering</option>
                  <option value="management">Management / MBA</option>
                  <option value="colleges">Colleges</option>
                </select>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-xl border bg-slate-50 px-2.5 py-2">
                  <option value="">All Status</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              {loading ? (
                <div className="py-10 text-center text-slate-500">Loading landing pages...</div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                        <th className="px-3 py-2.5">Page Name</th>
                        <th className="px-3 py-2.5">Page URL</th>
                        <th className="px-3 py-2.5">City</th>
                        <th className="px-3 py-2.5">State</th>
                        <th className="px-3 py-2.5">Category</th>
                        <th className="px-3 py-2.5">Board / Stream</th>
                        <th className="px-3 py-2.5">SEO Status</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Updated</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPages.map((pg) => (
                        <tr key={pg.pageKey} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5 font-bold text-slate-900">
                            <div>{pg.pageName}</div>
                            {pg.sections?.length > 0 && <div className="text-[10px] font-semibold text-indigo-600">{pg.sections.length} CMS Sections</div>}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-indigo-700">
                            <a href={pg.liveHref} target="_blank" rel="noopener noreferrer" className="hover:underline">{pg.liveHref}</a>
                          </td>
                          <td className="px-3 py-2.5">{pg.city || '—'}</td>
                          <td className="px-3 py-2.5">{pg.state || '—'}</td>
                          <td className="px-3 py-2.5">{pg.type || 'All'}</td>
                          <td className="px-3 py-2.5">{pg.board || 'All'}</td>
                          <td className="px-3 py-2.5">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${pg.seoStatus === 'complete' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                              {pg.seoStatus}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${pg.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                              {pg.status}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-slate-500">{pg.updatedAt}</td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex gap-1">
                              <button type="button" onClick={() => openPageEditor(pg)} className="rounded-lg bg-indigo-600 px-2.5 py-1 font-bold text-white cursor-pointer">Manage Content</button>
                              <button type="button" onClick={() => setPageMetaModal({ mode: 'rename', ...pg })} className="rounded-lg border px-2 py-1 font-semibold cursor-pointer">Rename / Slug</button>
                              <button type="button" onClick={() => duplicatePage(pg)} className="rounded-lg border px-2 py-1 font-semibold cursor-pointer">Duplicate</button>
                              <button type="button" onClick={() => toggleStatus(pg)} className="rounded-lg border px-2 py-1 font-semibold cursor-pointer">{pg.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                              {confirmDeleteKey === pg.pageKey ? (
                                <>
                                  <button type="button" onClick={() => deletePage(pg.pageKey)} className="rounded-lg bg-rose-600 px-2 py-1 font-bold text-white cursor-pointer">Confirm</button>
                                  <button type="button" onClick={() => setConfirmDeleteKey(null)} className="rounded-lg border px-1.5 py-1 cursor-pointer">Cancel</button>
                                </>
                              ) : (
                                <button type="button" onClick={() => setConfirmDeleteKey(pg.pageKey)} className="rounded-lg border border-rose-200 px-2 py-1 text-rose-600 cursor-pointer">Delete</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {hubTab === 'templates' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">Reusable Content Templates</h3>
                  <p className="text-slate-500">Bulk apply to 1, selected, or all matching pages with Dry-Run preview and override protection.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTemplate({ id: '', name: '', description: '', sectionType: 'school_category_table', heading: '', tableMode: 'dynamic', selectionMode: 'all_matching', filters: { combinator: 'AND', institutionScope: 'boarding_school' }, sortBy: 'highest_rated', limit: 10, missingValueLabel: 'Not Available', columns: [{ id: 'c1', label: 'Institution Name', field: 'name' }, { id: 'c2', label: 'Annual Fees', field: 'feeLabel' }] })}
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white cursor-pointer"
                >
                  + Create Template
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {templates.map((tpl) => (
                  <div key={tpl.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                    <div className="font-bold text-slate-900">{tpl.name}</div>
                    <div className="text-[11px] text-slate-500">{tpl.description}</div>
                    <div className="flex gap-1.5 pt-1">
                      <button type="button" onClick={() => setApplyModal({ template: tpl, targetMode: 'selected', pageIds: [], city: '', state: '', type: '', board: '', mode: 'add', preserveCustom: true, dryRunResult: null })} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white cursor-pointer">Bulk Apply</button>
                      <button type="button" onClick={() => setEditingTemplate(tpl)} className="rounded-lg border bg-white px-2.5 py-1.5 font-semibold cursor-pointer">Edit</button>
                      <button type="button" onClick={async () => { const r = await api.delete(`/sections/landing-cms/templates/${encodeURIComponent(tpl.id)}/`); setTemplates(r.data.templates || []); }} className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-rose-600 cursor-pointer">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hubTab === 'groups' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Saved Dynamic Institution Groups</h3>
                <button
                  type="button"
                  onClick={() => setEditingGroup({ id: '', name: '', description: '', selectionMode: 'all_matching', filters: { combinator: 'AND', institutionScope: 'boarding_school' }, selectedSchoolIds: [] })}
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white cursor-pointer"
                >
                  + Create Group
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {schoolGroups.map((g) => (
                  <div key={g.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                    <div className="flex justify-between">
                      <div className="font-bold text-slate-900">{g.name}</div>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">{g.matchingCount ?? 0} Live Matches</span>
                    </div>
                    <div className="text-[11px] text-slate-500">{g.description}</div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setEditingGroup(g)} className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 font-bold text-indigo-700 cursor-pointer">Edit Filters</button>
                      <button type="button" onClick={async () => { const r = await api.delete(`/sections/landing-cms/groups/${encodeURIComponent(g.id)}/`); setSchoolGroups(r.data.schoolGroups || []); }} className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-rose-600 cursor-pointer">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hubTab === 'shared' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div>
                  <h3 className="text-sm font-bold">Shared Below Content &amp; Shared Sections</h3>
                  <p className="text-slate-500">Cascades to matching pages unless individually overridden.</p>
                </div>
                <div className="flex items-center gap-2">
                  <select value={sharedScope} onChange={(e) => { setSharedScope(e.target.value); setEditingSharedSecId(null); }} className="rounded-xl border bg-slate-50 px-3 py-2 font-bold">
                    {SHARED_SCOPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  <button type="button" disabled={saving} onClick={saveShared} className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white cursor-pointer">
                    {saving ? 'Saving...' : '✓ Save Shared Content'}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <div className="font-bold">Shared Modular Sections ({activeShared.sharedSections?.length || 0})</div>
                  <button
                    type="button"
                    onClick={() => {
                      const sec = makeNewSectionAQ('rich_text', (activeShared.sharedSections?.length || 0) + 1);
                      sec.source = sharedScope;
                      updateShared({ sharedSections: [...(activeShared.sharedSections || []), sec] });
                      setEditingSharedSecId(sec.id);
                    }}
                    className="rounded-xl bg-indigo-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    + Add Shared Section
                  </button>
                </div>
                {(activeShared.sharedSections || []).map((sec: AQLandingSection) => (
                  <div key={sec.id} className="rounded-xl border bg-white p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{sec.heading}</span>
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => setEditingSharedSecId(editingSharedSecId === sec.id ? null : sec.id)} className="rounded bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 cursor-pointer">
                          {editingSharedSecId === sec.id ? 'Collapse' : 'Edit'}
                        </button>
                        <button type="button" onClick={() => updateShared({ sharedSections: (activeShared.sharedSections || []).filter((s: any) => s.id !== sec.id) })} className="rounded border border-rose-200 px-2 py-1 text-rose-600 cursor-pointer">Delete</button>
                      </div>
                    </div>
                    {editingSharedSecId === sec.id && (
                      <div className="mt-3 border-t pt-3">
                        <SectionEditorPanelAQ
                          section={sec}
                          filterOptions={filterOptions}
                          dbFieldOptions={dbFieldOptions}
                          sortOptions={sortOptions}
                          schoolGroups={schoolGroups}
                          blogsCatalog={blogsCatalog}
                          onChange={(u) => updateShared({ sharedSections: (activeShared.sharedSections || []).map((s: any) => (s.id === u.id ? u : s)) })}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1 block font-bold">Shared Overview Rich Text</label>
                <RichTextEditor value={activeShared.overviewText || ''} onChange={(v) => updateShared({ overviewText: v })} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {pageMetaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="text-base font-bold">{pageMetaModal.mode === 'create' ? 'Create Landing Page' : 'Rename / Edit URL'}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="font-bold">Page Name *</label>
                <input type="text" value={pageMetaModal.pageName || ''} onChange={(e) => setPageMetaModal({ ...pageMetaModal, pageName: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2" />
              </div>
              <div>
                <label className="font-bold">URL Slug *</label>
                <input type="text" value={pageMetaModal.urlPath || ''} onChange={(e) => setPageMetaModal({ ...pageMetaModal, urlPath: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 font-mono" />
              </div>
              <div>
                <label className="font-bold">Live URL</label>
                <input type="text" value={pageMetaModal.liveHref || ''} onChange={(e) => setPageMetaModal({ ...pageMetaModal, liveHref: e.target.value })} placeholder="/boarding-schools?city=..." className="mt-1 w-full rounded-xl border px-3 py-2 font-mono" />
              </div>
              <div>
                <label className="font-bold">City</label>
                <input type="text" value={pageMetaModal.city || ''} onChange={(e) => setPageMetaModal({ ...pageMetaModal, city: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2" />
              </div>
              <div>
                <label className="font-bold">State</label>
                <input type="text" value={pageMetaModal.state || ''} onChange={(e) => setPageMetaModal({ ...pageMetaModal, state: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2" />
              </div>
              <div>
                <label className="font-bold">Category</label>
                <select value={pageMetaModal.type || 'boarding_school'} onChange={(e) => setPageMetaModal({ ...pageMetaModal, type: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2">
                  <option value="boarding_school">Boarding Schools</option>
                  <option value="engineering">Engineering Colleges</option>
                  <option value="management">Management / MBA</option>
                  <option value="colleges">All Colleges</option>
                </select>
              </div>
              <div>
                <label className="font-bold">Board / Stream</label>
                <input type="text" value={pageMetaModal.board || ''} onChange={(e) => setPageMetaModal({ ...pageMetaModal, board: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPageMetaModal(null)} className="rounded-xl border px-4 py-2 cursor-pointer">Cancel</button>
              <button type="button" onClick={savePageMetaModal} className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white cursor-pointer">Save</button>
            </div>
          </div>
        </div>
      )}

      {editingTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="text-base font-bold">Content Template</h3>
            <input type="text" placeholder="Template Name *" value={editingTemplate.name || ''} onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })} className="w-full rounded-xl border px-3 py-2" />
            <input type="text" placeholder="Default Section Heading" value={editingTemplate.heading || ''} onChange={(e) => setEditingTemplate({ ...editingTemplate, heading: e.target.value })} className="w-full rounded-xl border px-3 py-2" />
            <input type="text" placeholder="Description" value={editingTemplate.description || ''} onChange={(e) => setEditingTemplate({ ...editingTemplate, description: e.target.value })} className="w-full rounded-xl border px-3 py-2" />
            <button type="button" onClick={() => setTplFilterOpen(true)} className="w-full rounded-xl border border-indigo-200 bg-indigo-50 py-2 font-bold text-indigo-700 cursor-pointer">⚙ Configure Filters &amp; Columns</button>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingTemplate(null)} className="rounded-xl border px-4 py-2 cursor-pointer">Cancel</button>
              <button type="button" onClick={async () => { const r = await api.post('/sections/landing-cms/templates/', editingTemplate); setTemplates(r.data.templates || []); setEditingTemplate(null); showToast('ok', 'Template saved.'); }} className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white cursor-pointer">Save</button>
            </div>
          </div>
        </div>
      )}

      {applyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="text-base font-bold">Bulk Apply Template: {applyModal.template.name}</h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={applyModal.targetMode} onChange={(e) => setApplyModal({ ...applyModal, targetMode: e.target.value, dryRunResult: null })} className="rounded-xl border px-3 py-2">
                <option value="selected">Selected Pages</option>
                <option value="matching">Matching City/Category</option>
                <option value="all">All Pages</option>
              </select>
              <select value={applyModal.mode} onChange={(e) => setApplyModal({ ...applyModal, mode: e.target.value, dryRunResult: null })} className="rounded-xl border px-3 py-2">
                <option value="add">Add Section (Safe)</option>
                <option value="replace">Replace Matching Type</option>
              </select>
            </div>
            {applyModal.targetMode === 'selected' && (
              <div className="max-h-36 overflow-y-auto divide-y rounded-xl border">
                {pages.map((p) => {
                  const checked = applyModal.pageIds.includes(p.pageKey);
                  return (
                    <label key={p.pageKey} className="flex items-center gap-2 px-3 py-1.5 cursor-pointer">
                      <input type="checkbox" checked={checked} onChange={() => setApplyModal({ ...applyModal, pageIds: checked ? applyModal.pageIds.filter((x: string) => x !== p.pageKey) : [...applyModal.pageIds, p.pageKey], dryRunResult: null })} />
                      <span className="font-semibold">{p.pageName}</span>
                    </label>
                  );
                })}
              </div>
            )}
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input type="checkbox" checked={applyModal.preserveCustom} onChange={(e) => setApplyModal({ ...applyModal, preserveCustom: e.target.checked, dryRunResult: null })} />
              Preserve existing customized content
            </label>
            {applyModal.dryRunResult && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                <strong>Dry-Run:</strong> {applyModal.dryRunResult.matchedPages} page(s) will update · {applyModal.dryRunResult.wouldSkip} skipped.
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setApplyModal(null)} className="rounded-xl border px-4 py-2 cursor-pointer">Cancel</button>
              <button type="button" onClick={() => runBulkApply(true)} className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 font-bold text-indigo-700 cursor-pointer">▶ Dry-Run</button>
              <button type="button" onClick={() => runBulkApply(false)} className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white cursor-pointer">✓ Apply</button>
            </div>
          </div>
        </div>
      )}

      {editingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="text-base font-bold">Saved Institution Group</h3>
            <input type="text" placeholder="Group Name *" value={editingGroup.name} onChange={(e) => setEditingGroup({ ...editingGroup, name: e.target.value })} className="w-full rounded-xl border px-3 py-2" />
            <input type="text" placeholder="Description" value={editingGroup.description} onChange={(e) => setEditingGroup({ ...editingGroup, description: e.target.value })} className="w-full rounded-xl border px-3 py-2" />
            <button type="button" onClick={() => setGrpFilterOpen(true)} className="w-full rounded-xl border border-indigo-200 bg-indigo-50 py-2 font-bold text-indigo-700 cursor-pointer">⚙ Configure Group Filters &amp; Preview</button>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingGroup(null)} className="rounded-xl border px-4 py-2 cursor-pointer">Cancel</button>
              <button type="button" onClick={async () => { const r = await api.post('/sections/landing-cms/groups/', editingGroup); setSchoolGroups(r.data.schoolGroups || []); setEditingGroup(null); showToast('ok', 'Group saved.'); }} className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white cursor-pointer">Save</button>
            </div>
          </div>
        </div>
      )}

      {editingTemplate && (
        <FilterBuilderModalAQ
          open={tplFilterOpen}
          initialConfig={{
            selectionMode: editingTemplate.selectionMode || 'all_matching',
            filters: editingTemplate.filters || { combinator: 'AND', institutionScope: 'boarding_school' },
            selectedSchoolIds: editingTemplate.selectedSchoolIds || [],
            groupId: editingTemplate.groupId || '',
            sortBy: editingTemplate.sortBy || 'highest_rated',
            limit: editingTemplate.limit || 10,
            missingValueLabel: editingTemplate.missingValueLabel || 'Not Available',
            columns: editingTemplate.columns || [],
          }}
          filterOptions={filterOptions}
          dbFieldOptions={dbFieldOptions}
          sortOptions={sortOptions}
          schoolGroups={schoolGroups}
          onClose={() => setTplFilterOpen(false)}
          onApply={(cfg) => {
            setEditingTemplate((t: any) => ({ ...t, ...cfg }));
            setTplFilterOpen(false);
          }}
        />
      )}

      {editingGroup && (
        <FilterBuilderModalAQ
          open={grpFilterOpen}
          initialConfig={{
            selectionMode: editingGroup.selectionMode || 'all_matching',
            filters: editingGroup.filters || { combinator: 'AND', institutionScope: 'boarding_school' },
            selectedSchoolIds: editingGroup.selectedSchoolIds || [],
            groupId: '',
            sortBy: 'highest_rated',
            limit: 50,
            missingValueLabel: 'Not Available',
            columns: [],
          }}
          filterOptions={filterOptions}
          dbFieldOptions={dbFieldOptions}
          sortOptions={sortOptions}
          schoolGroups={schoolGroups}
          hideColumns
          onClose={() => setGrpFilterOpen(false)}
          onApply={(cfg) => {
            setEditingGroup((g) => (g ? { ...g, selectionMode: cfg.selectionMode === 'manual' ? 'manual' : 'all_matching', filters: cfg.filters, selectedSchoolIds: cfg.selectedSchoolIds } : null));
            setGrpFilterOpen(false);
          }}
        />
      )}
    </div>
  );
}
