'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Facebook,
  History,
  Image as ImageIcon,
  Instagram,
  Linkedin,
  ListOrdered,
  MapPin,
  MessageCircle,
  Palette,
  RotateCcw,
  Save,
  Search,
  SearchCode,
  Share2,
  Sparkles,
  Twitter,
  Type,
  Youtube,
} from 'lucide-react';
import {
  AQ_DEFAULT_THEME,
  AQ_SECTION_META,
  AQ_THEME_PRESETS,
  getContrastRatio,
  type AQThemeConfig,
} from '@/lib/site-studio-defaults';
import { ImageUploadField } from '@/components/ImageUploadField';
import { ColorPaletteButton } from '@/components/ColorPaletteButton';
import { SiteThemeSectionsStudio } from '../SiteThemeSectionsStudio';
import { ColorField } from './ColorField';
import { HomepageOverviewPanel } from './HomepageOverviewPanel';
import { LivePreviewPanel } from './LivePreviewPanel';
import { SectionCard } from './SectionCard';
import { SettingsSidebar, type StudioGroupId } from './SettingsSidebar';
import { SortableList } from './SortableList';
import './website-studio.css';

interface WebsiteStudioProps {
  cms: any;
  setCms: (next: any) => void;
  onSaveAll: (e: React.FormEvent) => Promise<void> | void;
  onSavePartial: (successMsg: string) => Promise<void> | void;
  onResetAllDefaults: () => Promise<void> | void;
  onOpenHistory: () => void;
  visible: boolean;
}

interface SearchEntry {
  key: string;
  label: string;
  group: StudioGroupId;
  fieldId: string;
}

const SEARCH_INDEX: SearchEntry[] = [
  { key: 'logo', label: 'Site Logo Image', group: 'brand', fieldId: 'field-brand-logo' },
  { key: 'favicon', label: 'Browser Favicon', group: 'brand', fieldId: 'field-brand-favicon' },
  { key: 'brand name', label: 'Brand / Logo Name & Color', group: 'brand', fieldId: 'field-brand-name' },
  { key: 'tagline', label: 'Brand / Footer Tagline', group: 'brand', fieldId: 'field-brand-tagline' },
  { key: 'hero tag', label: 'Hero Tag, Title, Highlight & Subtitle', group: 'text', fieldId: 'field-text-hero' },
  { key: 'choose your path', label: 'Choose Your Path Cards (Management, Engineering, Boarding)', group: 'text', fieldId: 'field-text-paths' },
  { key: 'counselling', label: 'Free Counselling Copy & Bullets', group: 'text', fieldId: 'field-text-counselling' },
  { key: 'about', label: 'About & FAQ Section Copy', group: 'text', fieldId: 'field-text-about' },
  { key: 'journey', label: 'Your Admission Journey (Discover, Compare, Shortlist, Apply, Join)', group: 'text', fieldId: 'field-text-headings' },
  { key: 'section headings', label: 'All Section Headings, Stats & Editorial Story', group: 'text', fieldId: 'field-text-headings' },
  { key: 'colors', label: 'Colors, Presets, Fonts & Contrast Checker', group: 'theme', fieldId: 'field-theme-colors' },
  { key: 'fonts', label: 'Heading & Body Fonts, Button Roundness', group: 'theme', fieldId: 'field-theme-fonts' },
  { key: 'hero banner', label: 'Hero Background Banner Image', group: 'banners', fieldId: 'field-banners-hero' },
  { key: 'counselling image', label: 'Counselling Section Photo', group: 'banners', fieldId: 'field-banners-counselling' },
  { key: 'section order', label: 'Reorder & Toggle Homepage Sections', group: 'order', fieldId: 'field-order-list' },
  { key: 'cities', label: 'Popular Cities — Card Images', group: 'cities_courses', fieldId: 'field-cities-images' },
  { key: 'courses', label: 'Popular Courses — Card Images', group: 'cities_courses', fieldId: 'field-courses-images' },
  { key: 'social', label: 'Social Media Links (Facebook, Instagram, LinkedIn, YouTube, X, WhatsApp)', group: 'social', fieldId: 'field-social-links' },
  { key: 'footer', label: 'Footer Contact, Address, Copyright & Headings', group: 'social', fieldId: 'field-social-footer' },
  { key: 'seo', label: 'Homepage SEO Meta Title & Description', group: 'seo', fieldId: 'field-seo-meta' },
];

function isValidUrlOrBlank(val: string) {
  const s = (val || '').trim();
  if (!s) return true;
  if (s.startsWith('/')) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function counterClass(len: number, max: number) {
  if (len >= max) return 'aq-studio-counter is-over';
  if (len >= Math.floor(max * 0.85)) return 'aq-studio-counter is-warn';
  return 'aq-studio-counter';
}

export const WebsiteStudio: React.FC<WebsiteStudioProps> = ({
  cms,
  setCms,
  onSaveAll,
  onSavePartial,
  onResetAllDefaults,
  onOpenHistory,
  visible,
}) => {
  const [activeGroup, setActiveGroup] = useState<StudioGroupId>('overview');
  const [previewCollapsed, setPreviewCollapsed] = useState(false);
  const [siteModalOpen, setSiteModalOpen] = useState(false);
  const [siteModalRoute, setSiteModalRoute] = useState('/');
  const [siteModalRefresh, setSiteModalRefresh] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedFieldId, setHighlightedFieldId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<string>('');
  const initializedRef = useRef(false);

  const siteConfig = cms?.site_config || {};
  const theme: AQThemeConfig = { ...AQ_DEFAULT_THEME, ...(siteConfig.theme || {}) };

  useEffect(() => {
    if (cms && !initializedRef.current) {
      initializedRef.current = true;
      setSavedSnapshot(JSON.stringify(cms));
    }
  }, [cms]);

  const currentSnapshot = useMemo(() => (cms ? JSON.stringify(cms) : ''), [cms]);
  const hasUnsaved = Boolean(savedSnapshot && currentSnapshot && savedSnapshot !== currentSnapshot);

  useEffect(() => {
    if (!hasUnsaved) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsaved]);

  const dirtyMap = useMemo<Partial<Record<StudioGroupId, boolean>>>(() => {
    if (!savedSnapshot || !cms) return {};
    try {
      const prev = JSON.parse(savedSnapshot);
      const pSc = prev?.site_config || {};
      return {
        brand:
          pSc.logo_url !== siteConfig.logo_url ||
          pSc.favicon_url !== siteConfig.favicon_url ||
          pSc.logo_name !== siteConfig.logo_name ||
          pSc.logo_name_color !== siteConfig.logo_name_color ||
          prev.footer_tagline !== cms.footer_tagline,
        text:
          prev.hero_tag !== cms.hero_tag ||
          prev.hero_title !== cms.hero_title ||
          prev.hero_title_em !== cms.hero_title_em ||
          prev.hero_subtitle !== cms.hero_subtitle ||
          prev.paths_eyebrow !== cms.paths_eyebrow ||
          prev.paths_heading !== cms.paths_heading ||
          prev.mgmt_title !== cms.mgmt_title ||
          prev.eng_title !== cms.eng_title ||
          prev.bs_title !== cms.bs_title ||
          prev.about_title !== cms.about_title ||
          JSON.stringify(pSc.section_headings || {}) !== JSON.stringify(siteConfig.section_headings || {}) ||
          JSON.stringify(pSc.journey_steps || []) !== JSON.stringify(siteConfig.journey_steps || []),
        theme: JSON.stringify(pSc.theme || {}) !== JSON.stringify(siteConfig.theme || {}),
        banners:
          pSc.hero_banner_url !== siteConfig.hero_banner_url ||
          pSc.counselling_image_url !== siteConfig.counselling_image_url ||
          pSc.office_address_icon_url !== siteConfig.office_address_icon_url,
        order:
          JSON.stringify(pSc.section_order || []) !== JSON.stringify(siteConfig.section_order || []) ||
          JSON.stringify(pSc.section_flags || {}) !== JSON.stringify(siteConfig.section_flags || {}),
        cities_courses:
          JSON.stringify(prev.city_images || {}) !== JSON.stringify(cms.city_images || {}) ||
          JSON.stringify(prev.course_images || {}) !== JSON.stringify(cms.course_images || {}) ||
          pSc.scholarships_filter_college !== siteConfig.scholarships_filter_college,
        social:
          pSc.social_facebook !== siteConfig.social_facebook ||
          pSc.social_instagram !== siteConfig.social_instagram ||
          pSc.social_linkedin !== siteConfig.social_linkedin ||
          pSc.social_youtube !== siteConfig.social_youtube ||
          pSc.social_twitter !== siteConfig.social_twitter ||
          pSc.social_whatsapp !== siteConfig.social_whatsapp ||
          pSc.support_email !== siteConfig.support_email ||
          pSc.support_phone !== siteConfig.support_phone ||
          pSc.footer_desc !== siteConfig.footer_desc ||
          pSc.footer_copyright !== siteConfig.footer_copyright,
        seo: pSc.seo_title !== siteConfig.seo_title || pSc.seo_description !== siteConfig.seo_description,
      };
    } catch {
      return {};
    }
  }, [savedSnapshot, cms, siteConfig]);

  const updateSiteConfig = (patch: Record<string, any>) => {
    setCms({
      ...cms,
      site_config: {
        ...siteConfig,
        ...patch,
      },
    });
  };

  const updateTheme = (patch: Partial<AQThemeConfig>) => {
    updateSiteConfig({ theme: { ...theme, ...patch } });
  };

  const saveSectionNow = async (label: string) => {
    setSaving(true);
    try {
      await onSavePartial(`${label} saved & synced live!`);
      setSavedSnapshot(JSON.stringify(cms));
    } finally {
      setSaving(false);
    }
  };

  const handleGlobalSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveAll(e);
      setSavedSnapshot(JSON.stringify(cms));
    } finally {
      setSaving(false);
    }
  };

  const jumpToSetting = (entry: SearchEntry) => {
    setActiveGroup(entry.group);
    setSearchQuery('');
    setHighlightedFieldId(entry.fieldId);
    setTimeout(() => {
      const el = document.getElementById(entry.fieldId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => setHighlightedFieldId(''), 2200);
    }, 60);
  };

  const matchingResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SEARCH_INDEX.filter((item) => item.key.includes(q) || item.label.toLowerCase().includes(q)).slice(0, 8);
  }, [searchQuery]);

  const sectionOrder: string[] =
    Array.isArray(siteConfig.section_order) && siteConfig.section_order.length
      ? siteConfig.section_order
      : AQ_SECTION_META.map((s) => s.id);
  const sectionFlags: Record<string, { enabled?: boolean; title?: string; subtitle?: string }> =
    siteConfig.section_flags || {};

  const contrastChecks = [
    { label: 'Navbar Text / Navbar Background', fg: theme.headerText, bg: theme.headerBg },
    { label: 'Primary Button (#fff) / Primary Color', fg: '#ffffff', bg: theme.primary },
    { label: 'Accent Pill (#fff) / Accent Color', fg: '#ffffff', bg: theme.accent },
    { label: 'Heading Text / Hero Background', fg: theme.headingText, bg: theme.heroBg },
    { label: 'Body Text / Card Background', fg: theme.bodyText, bg: theme.cardBg },
    { label: 'Footer Text / Footer Background', fg: theme.footerText, bg: theme.footerBg },
  ];

  const hl = (id: string) => (highlightedFieldId === id ? 'ring-2 ring-amber-400 rounded-xl p-2 transition' : '');

  if (!cms) return null;

  return (
    <form onSubmit={handleGlobalSave} className={visible ? 'aq-studio-root space-y-5' : 'hidden'}>
      {/* Header Card */}
      <div className="aq-studio-header space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold m-0" style={{ color: 'var(--studio-text)' }}>
              Site Settings, Brand, Socials &amp; Homepage CMS
            </h2>
            <p className="text-xs m-0 mt-1" style={{ color: 'var(--studio-muted)' }}>
              Organized into clear sections with live preview, per-section save, and instant site sync.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" onClick={onOpenHistory} className="aq-studio-btn-reset">
              <History className="w-3.5 h-3.5" />
              <span>History &amp; Revert</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSiteModalRefresh((n) => n + 1);
                setSiteModalOpen(true);
              }}
              className="aq-studio-btn-reset"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-500" />
              <span>Live Preview Site</span>
            </button>
            <button type="button" onClick={() => void onResetAllDefaults()} className="aq-studio-btn-reset">
              <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
              <span>Reset to Default</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="aq-studio-btn-save"
              style={{ background: '#1d4ed8' }}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save All Homepage Settings'}</span>
            </button>
          </div>
        </div>

        {/* Search a setting... */}
        <div className="relative max-w-md">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 absolute left-3 pointer-events-none" style={{ color: 'var(--studio-muted)' }} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search a setting... (e.g. logo, hero, colors, journey, footer, seo)"
              style={{ paddingLeft: '36px' }}
            />
          </div>
          {matchingResults.length > 0 && (
            <div
              className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl shadow-xl overflow-hidden divide-y"
              style={{
                background: 'var(--studio-card)',
                border: '1px solid var(--studio-border)',
              }}
            >
              {matchingResults.map((res) => (
                <button
                  key={res.fieldId}
                  type="button"
                  onClick={() => jumpToSetting(res)}
                  className="w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 cursor-pointer hover:opacity-85"
                  style={{ color: 'var(--studio-text)' }}
                >
                  <span className="font-semibold truncate">{res.label}</span>
                  <span className="text-[10px] uppercase tracking-wider text-blue-500 font-bold shrink-0">
                    {res.group}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sticky Unsaved Changes Bar */}
      {hasUnsaved && (
        <div className="sticky top-[62px] z-20 rounded-xl border border-amber-500/50 bg-amber-500/15 backdrop-blur-xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>You have unsaved changes in Website Studio.</span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save All Changes Now'}
          </button>
        </div>
      )}

      {/* Full-Site Iframe Modal */}
      {siteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-900 text-white">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span>Live Site Preview (Save settings first to see saved DB changes)</span>
                <select
                  value={siteModalRoute}
                  onChange={(e) => {
                    setSiteModalRoute(e.target.value);
                    setSiteModalRefresh((n) => n + 1);
                  }}
                  className="!w-auto !bg-slate-800 !border-slate-700 !text-white !py-1 !px-2.5 text-xs"
                >
                  <option value="/">Homepage (/)</option>
                  <option value="/boarding-schools">Boarding Schools (/boarding-schools)</option>
                  <option value="/engineering-colleges">Engineering Colleges (/engineering-colleges)</option>
                  <option value="/management-colleges">Management Colleges (/management-colleges)</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSiteModalRefresh((n) => n + 1)}
                  className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold cursor-pointer"
                >
                  Refresh
                </button>
                <a
                  href={siteModalRoute}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-white no-underline"
                >
                  Open Tab ↗
                </a>
                <button
                  type="button"
                  onClick={() => setSiteModalOpen(false)}
                  className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <iframe
              key={`${siteModalRoute}-${siteModalRefresh}`}
              src={siteModalRoute}
              title="Site Live Preview"
              className="w-full flex-1 border-0 bg-white"
            />
          </div>
        </div>
      )}

      {/* Top Horizontal Section Navigation */}
      <SettingsSidebar activeId={activeGroup} onSelect={setActiveGroup} dirtyMap={dirtyMap} />

      {/* 2-Column Studio Workspace Grid: Flexible Main | 380px Live Preview */}
      <div className={`aq-studio-grid ${previewCollapsed ? 'is-preview-collapsed' : ''}`}>

        <div className="min-w-0 w-full space-y-5">
          {/* OVERVIEW: ALL HOMEPAGE SECTIONS MAP */}
          {activeGroup === 'overview' && (
            <HomepageOverviewPanel
              cms={cms}
              onJump={(group, fieldId) => jumpToSetting({ key: '', label: '', group, fieldId })}
            />
          )}

          {/* A. BRAND IDENTITY */}
          {activeGroup === 'brand' && (
            <SectionCard
              accent="blue"
              icon={<Sparkles className="w-4 h-4" />}
              title="Brand Identity"
              description="Logo, browser favicon, site name, brand color, and tagline."
              dirty={dirtyMap.brand}
              saving={saving}
              onSaveSection={() => void saveSectionNow('Brand Identity')}
              onResetSection={() => {
                updateSiteConfig({ logo_url: '/logo.png', favicon_url: '/logo.png', logo_name: 'AdmissionQuest', logo_name_color: '#ffffff' });
                setCms((prev: any) => ({ ...prev, footer_tagline: '' }));
              }}
            >
              <div className="aq-studio-fields-grid">
                <div id="field-brand-logo" className={`aq-studio-subcard space-y-2 ${hl('field-brand-logo')}`}>
                  <ImageUploadField
                    label="Site Logo Image"
                    value={siteConfig.logo_url || ''}
                    onChange={(url) => updateSiteConfig({ logo_url: url })}
                    placeholder="/logo.png or upload custom logo"
                  />
                  <p className="aq-studio-helper">Recommended: 240×64px · PNG, SVG, or WebP (transparent background).</p>
                </div>
                <div id="field-brand-favicon" className={`aq-studio-subcard space-y-2 ${hl('field-brand-favicon')}`}>
                  <ImageUploadField
                    label="Browser Favicon"
                    value={siteConfig.favicon_url || ''}
                    onChange={(url) => updateSiteConfig({ favicon_url: url })}
                    placeholder="/logo.png or upload custom favicon"
                  />
                  <p className="aq-studio-helper">Recommended: 64×64px · PNG, ICO, or SVG.</p>
                </div>
              </div>

              <div id="field-brand-name" className={`aq-studio-fields-grid ${hl('field-brand-name')}`}>
                <div className="aq-studio-field-wrap">
                  <div className="aq-studio-label-row">
                    <label>Brand / Site Name</label>
                    <span className={counterClass((siteConfig.logo_name || '').length, 26)}>
                      {(siteConfig.logo_name || '').length}/26
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={26}
                    value={siteConfig.logo_name || ''}
                    onChange={(e) => updateSiteConfig({ logo_name: e.target.value })}
                    placeholder="AdmissionQuest"
                  />
                  <p className="aq-studio-helper">Shown next to the logo in the top navigation bar and footer.</p>
                </div>
                <div className="aq-studio-field-wrap">
                  <label>Brand Name Color</label>
                  <ColorPaletteButton
                    value={siteConfig.logo_name_color || ''}
                    onChange={(hex) => updateSiteConfig({ logo_name_color: hex })}
                    defaultColor="#ffffff"
                    label="Choose Color & Shades"
                  />
                </div>
              </div>

              <div id="field-brand-tagline" className={`aq-studio-field-wrap ${hl('field-brand-tagline')}`}>
                <div className="aq-studio-label-row">
                  <label>Brand Tagline</label>
                  <span className={counterClass((cms.footer_tagline || '').length, 90)}>
                    {(cms.footer_tagline || '').length}/90
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={90}
                  value={cms.footer_tagline || ''}
                  onChange={(e) => setCms({ ...cms, footer_tagline: e.target.value })}
                  placeholder="Verified fees, cutoffs & admissions across India"
                />
              </div>
            </SectionCard>
          )}

          {/* B. HOMEPAGE TEXT */}
          {activeGroup === 'text' && (
            <SectionCard
              accent="emerald"
              icon={<Type className="w-4 h-4" />}
              title="Homepage Text"
              description="Hero copy, Choose Your Path cards, Journey 5 steps, section headings, and editorial copy."
              dirty={dirtyMap.text}
              saving={saving}
              onSaveSection={() => void saveSectionNow('Homepage Text')}
              onResetSection={() => {
                setCms({
                  ...cms,
                  hero_tag: 'Admissions open 2027–28',
                  hero_title: 'Choose the campus that shapes your',
                  hero_title_em: 'future.',
                  hero_subtitle: 'Compare verified fees, admission dates and rankings across 6,000+ management and engineering colleges in 620 cities — then talk to a free counsellor.',
                  paths_eyebrow: 'Choose your path',
                  paths_heading: 'Three routes. One clear way to compare.',
                });
              }}
            >
              {/* Sub-card 1: Hero Text */}
              <div id="field-text-hero" className={`aq-studio-subcard space-y-4 ${hl('field-text-hero')}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--studio-accent)' }}>
                    Hero Text
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--studio-muted)' }}>
                    📍 Appears at: Top of Homepage (Hero Banner)
                  </span>
                </div>
                <div className="aq-studio-fields-grid-3">
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Hero Tag</label>
                      <span className={counterClass((cms.hero_tag || '').length, 45)}>{(cms.hero_tag || '').length}/45</span>
                    </div>
                    <input type="text" maxLength={45} value={cms.hero_tag || ''} onChange={(e) => setCms({ ...cms, hero_tag: e.target.value })} placeholder="Admissions open 2027–28" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Hero Title</label>
                      <span className={counterClass((cms.hero_title || '').length, 55)}>{(cms.hero_title || '').length}/55</span>
                    </div>
                    <input type="text" maxLength={55} value={cms.hero_title || ''} onChange={(e) => setCms({ ...cms, hero_title: e.target.value })} placeholder="Choose the campus that shapes your" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Highlight Word</label>
                      <span className={counterClass((cms.hero_title_em || '').length, 22)}>{(cms.hero_title_em || '').length}/22</span>
                    </div>
                    <input type="text" maxLength={22} value={cms.hero_title_em || ''} onChange={(e) => setCms({ ...cms, hero_title_em: e.target.value })} placeholder="future." />
                  </div>
                </div>
                <div className="aq-studio-field-wrap">
                  <div className="aq-studio-label-row">
                    <label>Hero Subtitle</label>
                    <span className={counterClass((cms.hero_subtitle || '').length, 180)}>{(cms.hero_subtitle || '').length}/180</span>
                  </div>
                  <textarea rows={2} maxLength={180} value={cms.hero_subtitle || ''} onChange={(e) => setCms({ ...cms, hero_subtitle: e.target.value })} placeholder="Hero Subtitle" />
                </div>
              </div>

              {/* Sub-card 2: Choose Your Path */}
              <div id="field-text-paths" className={`aq-studio-subcard space-y-4 ${hl('field-text-paths')}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--studio-accent)' }}>
                    &ldquo;Choose Your Path&rdquo; Text
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--studio-muted)' }}>
                    📍 Appears at: Section #2 (3 Category Cards)
                  </span>
                </div>
                <div className="aq-studio-fields-grid">
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Paths Eyebrow</label>
                      <span className={counterClass((cms.paths_eyebrow || '').length, 35)}>{(cms.paths_eyebrow || '').length}/35</span>
                    </div>
                    <input type="text" maxLength={35} value={cms.paths_eyebrow || ''} onChange={(e) => setCms({ ...cms, paths_eyebrow: e.target.value })} placeholder="Choose your path" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Paths Heading</label>
                      <span className={counterClass((cms.paths_heading || '').length, 70)}>{(cms.paths_heading || '').length}/70</span>
                    </div>
                    <input type="text" maxLength={70} value={cms.paths_heading || ''} onChange={(e) => setCms({ ...cms, paths_heading: e.target.value })} placeholder="Three routes. One clear way to compare." />
                  </div>
                </div>
                <div className="aq-studio-fields-grid-3">
                  {[
                    { title: 'Management Path', ebKey: 'mgmt_eyebrow', tKey: 'mgmt_title', dKey: 'mgmt_desc' },
                    { title: 'Engineering Path', ebKey: 'eng_eyebrow', tKey: 'eng_title', dKey: 'eng_desc' },
                    { title: 'Boarding Schools Path', ebKey: 'bs_eyebrow', tKey: 'bs_title', dKey: 'bs_desc' },
                  ].map((card) => (
                    <div
                      key={card.tKey}
                      className="p-3.5 rounded-xl space-y-2.5"
                      style={{ background: 'var(--studio-card)', border: '1px solid var(--studio-card-border)' }}
                    >
                      <div className="text-xs font-bold" style={{ color: 'var(--studio-accent)' }}>{card.title}</div>
                      <input type="text" maxLength={28} value={cms[card.ebKey] || ''} onChange={(e) => setCms({ ...cms, [card.ebKey]: e.target.value })} placeholder="Eyebrow (max 28)" />
                      <input type="text" maxLength={38} value={cms[card.tKey] || ''} onChange={(e) => setCms({ ...cms, [card.tKey]: e.target.value })} placeholder="Title (max 38)" />
                      <textarea rows={2} maxLength={120} value={cms[card.dKey] || ''} onChange={(e) => setCms({ ...cms, [card.dKey]: e.target.value })} placeholder="Description (max 120)" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Sub-card 3: Counselling, Browse, Exams, Scholarships, About & FAQ */}
              <div id="field-text-counselling" className={`aq-studio-subcard space-y-4 ${hl('field-text-counselling')}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--studio-accent)' }}>
                    Counselling, Browse, Exams, Scholarships, About &amp; FAQ Copy
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--studio-muted)' }}>
                    📍 Appears at: Mid &amp; Lower Homepage Sections
                  </span>
                </div>
                <div className="aq-studio-fields-grid">
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Counselling Eyebrow</label>
                      <span className={counterClass((cms.counselling_eyebrow || '').length, 35)}>{(cms.counselling_eyebrow || '').length}/35</span>
                    </div>
                    <input type="text" maxLength={35} value={cms.counselling_eyebrow || ''} onChange={(e) => setCms({ ...cms, counselling_eyebrow: e.target.value })} placeholder="Free counselling" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Counselling Heading</label>
                      <span className={counterClass((cms.counselling_title || '').length, 65)}>{(cms.counselling_title || '').length}/65</span>
                    </div>
                    <input type="text" maxLength={65} value={cms.counselling_title || ''} onChange={(e) => setCms({ ...cms, counselling_title: e.target.value })} placeholder="Your next campus is one conversation away." />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Counselling Description</label>
                      <span className={counterClass((cms.counselling_desc || '').length, 200)}>{(cms.counselling_desc || '').length}/200</span>
                    </div>
                    <textarea rows={2} maxLength={200} value={cms.counselling_desc || ''} onChange={(e) => setCms({ ...cms, counselling_desc: e.target.value })} placeholder="Counselling Description" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Counselling Bullets (one per line)</label>
                    <textarea rows={2} maxLength={260} value={(siteConfig.counselling_bullets || []).join('\n')} onChange={(e) => updateSiteConfig({ counselling_bullets: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} placeholder="One bullet per line" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Browse Eyebrow</label>
                    <input type="text" value={siteConfig.browse_eyebrow || ''} onChange={(e) => updateSiteConfig({ browse_eyebrow: e.target.value })} placeholder="Browse" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Browse Heading</label>
                    <input type="text" value={siteConfig.browse_heading || ''} onChange={(e) => updateSiteConfig({ browse_heading: e.target.value })} placeholder="Explore verified institutions" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Exams Eyebrow</label>
                    <input type="text" value={siteConfig.exams_eyebrow || ''} onChange={(e) => updateSiteConfig({ exams_eyebrow: e.target.value })} placeholder="Popular entrance exams" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Exams Heading</label>
                    <input type="text" value={siteConfig.exams_heading || ''} onChange={(e) => updateSiteConfig({ exams_heading: e.target.value })} placeholder="Know what you are preparing for." />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Scholarships Eyebrow</label>
                    <input type="text" value={siteConfig.scholarships_eyebrow || ''} onChange={(e) => updateSiteConfig({ scholarships_eyebrow: e.target.value })} placeholder="Scholarships" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Scholarships Heading</label>
                    <input type="text" value={siteConfig.scholarships_heading || ''} onChange={(e) => updateSiteConfig({ scholarships_heading: e.target.value })} placeholder="Colleges offering scholarships" />
                  </div>
                </div>
                <div className="aq-studio-field-wrap">
                  <label>Scholarships Subtitle</label>
                  <input type="text" value={siteConfig.scholarships_desc || ''} onChange={(e) => updateSiteConfig({ scholarships_desc: e.target.value })} placeholder="Eligibility and details as published by each institution." />
                </div>

                <div id="field-text-about" className={`space-y-4 pt-3 border-t ${hl('field-text-about')}`} style={{ borderColor: 'var(--studio-card-border)' }}>
                  <div className="aq-studio-fields-grid">
                    <div className="aq-studio-field-wrap">
                      <label>About Eyebrow</label>
                      <input type="text" value={cms.about_eyebrow || ''} onChange={(e) => setCms({ ...cms, about_eyebrow: e.target.value })} placeholder="About" />
                    </div>
                    <div className="aq-studio-field-wrap">
                      <label>About Title</label>
                      <input type="text" value={cms.about_title || ''} onChange={(e) => setCms({ ...cms, about_title: e.target.value })} placeholder="Simplifying admissions in India" />
                    </div>
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>About Description</label>
                    <textarea rows={2} value={cms.about_desc || ''} onChange={(e) => setCms({ ...cms, about_desc: e.target.value })} placeholder="About Description" />
                  </div>
                  <div className="aq-studio-fields-grid-3">
                    <div className="aq-studio-field-wrap">
                      <div className="aq-studio-label-row">
                        <label>FAQ Eyebrow</label>
                        <span className={counterClass((siteConfig.faq_eyebrow || '').length, 40)}>{(siteConfig.faq_eyebrow || '').length}/40</span>
                      </div>
                      <input type="text" maxLength={40} value={siteConfig.faq_eyebrow || ''} onChange={(e) => updateSiteConfig({ faq_eyebrow: e.target.value })} placeholder="FAQ" />
                    </div>
                    <div className="aq-studio-field-wrap">
                      <div className="aq-studio-label-row">
                        <label>FAQ Heading</label>
                        <span className={counterClass((siteConfig.faq_heading || '').length, 80)}>{(siteConfig.faq_heading || '').length}/80</span>
                      </div>
                      <input type="text" maxLength={80} value={siteConfig.faq_heading || ''} onChange={(e) => updateSiteConfig({ faq_heading: e.target.value })} placeholder="Frequently asked questions" />
                    </div>
                    <div className="aq-studio-field-wrap">
                      <label>FAQ Display Limit (1–20)</label>
                      <input type="number" min={1} max={20} value={siteConfig.faq_limit ?? 4} onChange={(e) => updateSiteConfig({ faq_limit: Math.max(1, Math.min(20, Number(e.target.value) || 4)) })} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sub-card 4: All Section Headings, Journey 5 Steps, Stats & Editorial */}
              <div id="field-text-headings" className={hl('field-text-headings')}>
                <SiteThemeSectionsStudio
                  cms={cms}
                  setCms={setCms}
                  mode="headings"
                  saving={saving}
                  onSaveNow={() => void saveSectionNow('Section Headings & Steps')}
                />
              </div>
            </SectionCard>
          )}

          {/* C. COLORS & THEME */}
          {activeGroup === 'theme' && (
            <SectionCard
              accent="purple"
              icon={<Palette className="w-4 h-4" />}
              title="Colors & Theme"
              description="Palette presets, hex color pickers, typography, button roundness & accessibility contrast."
              dirty={dirtyMap.theme}
              saving={saving}
              onSaveSection={() => void saveSectionNow('Colors & Theme')}
              onResetSection={() => updateTheme(AQ_DEFAULT_THEME)}
            >
              <div className="flex flex-wrap gap-2">
                {Object.entries(AQ_THEME_PRESETS).map(([k, p]) => {
                  const selected = theme.preset === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => updateTheme(p.theme)}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition"
                      style={{
                        background: selected ? 'var(--studio-accent-soft)' : 'var(--studio-subcard)',
                        border: `1px solid ${selected ? 'var(--studio-accent)' : 'var(--studio-border)'}`,
                        color: 'var(--studio-text)',
                      }}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-white shadow-xs" style={{ backgroundColor: p.theme.primary }} />
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div id="field-theme-colors" className={`aq-studio-fields-grid-3 ${hl('field-theme-colors')}`}>
                {[
                  ['headerBg', 'Navbar Background', AQ_DEFAULT_THEME.headerBg],
                  ['headerText', 'Navbar Text', AQ_DEFAULT_THEME.headerText],
                  ['heroBg', 'Hero Background', AQ_DEFAULT_THEME.heroBg],
                  ['pageBg', 'Page Background', AQ_DEFAULT_THEME.pageBg],
                  ['primary', 'Primary Button & Links', AQ_DEFAULT_THEME.primary],
                  ['accent', 'Accent / Teal Highlight', AQ_DEFAULT_THEME.accent],
                  ['cardBg', 'Card Background', AQ_DEFAULT_THEME.cardBg],
                  ['headingText', 'Heading Text', AQ_DEFAULT_THEME.headingText],
                  ['bodyText', 'Body Text', AQ_DEFAULT_THEME.bodyText],
                  ['footerBg', 'Footer Background', AQ_DEFAULT_THEME.footerBg],
                  ['footerText', 'Footer Text', AQ_DEFAULT_THEME.footerText],
                ].map(([key, label, defVal]) => (
                  <ColorField
                    key={key}
                    label={label}
                    value={(theme as unknown as Record<string, string>)[key] || ''}
                    defaultValue={defVal}
                    onChange={(hex) => updateTheme({ [key]: hex } as Partial<AQThemeConfig>)}
                  />
                ))}
              </div>

              <div id="field-theme-fonts" className={`aq-studio-fields-grid-3 ${hl('field-theme-fonts')}`}>
                <div className="aq-studio-field-wrap">
                  <label>Heading Font</label>
                  <select value={theme.headingFont} onChange={(e) => updateTheme({ headingFont: e.target.value })}>
                    <option value="Fraunces">Fraunces (Current)</option>
                    <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                    <option value="Inter">Inter</option>
                    <option value="Source Serif 4">Source Serif 4</option>
                    <option value="Poppins">Poppins</option>
                    <option value="Merriweather">Merriweather</option>
                  </select>
                </div>
                <div className="aq-studio-field-wrap">
                  <label>Body Font</label>
                  <select value={theme.bodyFont} onChange={(e) => updateTheme({ bodyFont: e.target.value })}>
                    <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                    <option value="Inter">Inter</option>
                    <option value="Poppins">Poppins</option>
                    <option value="System UI">System UI</option>
                  </select>
                </div>
                <div className="aq-studio-field-wrap">
                  <label>Button Roundness</label>
                  <select value={theme.btnRadius} onChange={(e) => updateTheme({ btnRadius: e.target.value })}>
                    <option value="4px">Sharp (4px)</option>
                    <option value="10px">Rounded (10px)</option>
                    <option value="9999px">Pill (Full)</option>
                  </select>
                </div>
              </div>

              <div className="aq-studio-subcard space-y-2.5">
                <div className="text-xs font-bold" style={{ color: 'var(--studio-text)' }}>
                  WCAG Contrast Checker (Target ≥ 4.5:1)
                </div>
                <div className="aq-studio-fields-grid">
                  {contrastChecks.map((c) => {
                    const ratio = getContrastRatio(c.fg, c.bg);
                    const ok = ratio >= 4.5;
                    return (
                      <div
                        key={c.label}
                        className="flex items-center justify-between px-3 py-2 rounded-lg text-xs"
                        style={{
                          background: 'var(--studio-input)',
                          border: '1px solid var(--studio-border)',
                          color: 'var(--studio-text)',
                        }}
                      >
                        <span className="truncate">{c.label}</span>
                        <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] shrink-0 ${ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                          {ratio}:1 {ok ? 'PASS' : 'LOW'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </SectionCard>
          )}

          {/* D. HERO BANNERS & IMAGES */}
          {activeGroup === 'banners' && (
            <SectionCard
              accent="orange"
              icon={<ImageIcon className="w-4 h-4" />}
              title="Hero Banners & Images"
              description="Upload hero background banners, counselling photos, and custom icons."
              dirty={dirtyMap.banners}
              saving={saving}
              onSaveSection={() => void saveSectionNow('Hero Banners & Images')}
              onResetSection={() => updateSiteConfig({ hero_banner_url: '', counselling_image_url: '', office_address_icon_url: '' })}
            >
              <div className="aq-studio-fields-grid">
                <div id="field-banners-hero" className={`aq-studio-subcard space-y-2 ${hl('field-banners-hero')}`}>
                  <ImageUploadField
                    label="Hero Background Banner Image (Optional)"
                    value={siteConfig.hero_banner_url || ''}
                    onChange={(url) => updateSiteConfig({ hero_banner_url: url })}
                    placeholder="Upload banner or paste URL (blank = 3D backdrop)"
                  />
                  <p className="aq-studio-helper">Recommended: 1920×800px · WebP or JPG. Leave blank to keep default light 3D backdrop.</p>
                </div>
                <div id="field-banners-counselling" className={`aq-studio-subcard space-y-2 ${hl('field-banners-counselling')}`}>
                  <ImageUploadField
                    label="Counselling Section Photo (Arched Image)"
                    value={siteConfig.counselling_image_url || ''}
                    onChange={(url) => updateSiteConfig({ counselling_image_url: url })}
                    placeholder="Upload counselling photo or paste URL"
                  />
                  <p className="aq-studio-helper">Recommended: 900×700px · WebP or JPG.</p>
                </div>
              </div>
              <div className="aq-studio-subcard space-y-2">
                <ImageUploadField
                  label="Office Address Pin / Logo Icon (Optional)"
                  value={siteConfig.office_address_icon_url || ''}
                  onChange={(url) => updateSiteConfig({ office_address_icon_url: url })}
                  placeholder="https://... or /pin.png or upload image"
                />
                <p className="aq-studio-helper">Recommended: 64×64px · PNG or SVG.</p>
              </div>
            </SectionCard>
          )}

          {/* E. HOMEPAGE SECTIONS & ORDER */}
          {activeGroup === 'order' && (
            <SectionCard
              accent="teal"
              icon={<ListOrdered className="w-4 h-4" />}
              title="Homepage Sections & Order"
              description="Drag and drop sections to reorder them or toggle visibility on the homepage."
              dirty={dirtyMap.order}
              saving={saving}
              onSaveSection={() => void saveSectionNow('Sections & Order')}
              onResetSection={() => updateSiteConfig({ section_order: AQ_SECTION_META.map((s) => s.id), section_flags: {} })}
            >
              <div id="field-order-list" className={hl('field-order-list')}>
                <SortableList
                  items={sectionOrder
                    .map((id) => {
                      const meta = AQ_SECTION_META.find((m) => m.id === id);
                      if (!meta) return null;
                      return { id, label: meta.label, enabled: sectionFlags[id]?.enabled !== false };
                    })
                    .filter(Boolean) as Array<{ id: string; label: string; enabled: boolean }>}
                  onMove={(from, to) => {
                    const next = [...sectionOrder];
                    const [moved] = next.splice(from, 1);
                    next.splice(to, 0, moved);
                    updateSiteConfig({ section_order: next });
                  }}
                  onToggle={(id, enabled) => {
                    updateSiteConfig({
                      section_flags: { ...sectionFlags, [id]: { ...(sectionFlags[id] || {}), enabled } },
                    });
                  }}
                />
              </div>
            </SectionCard>
          )}

          {/* F. CITIES & COURSES */}
          {activeGroup === 'cities_courses' && (
            <SectionCard
              accent="pink"
              icon={<MapPin className="w-4 h-4" />}
              title="Cities & Courses"
              description="Upload custom card images for Popular Cities, Popular Courses, and Scholarship filter."
              dirty={dirtyMap.cities_courses}
              saving={saving}
              onSaveSection={() => void saveSectionNow('Cities & Courses')}
              onResetSection={() => {
                setCms({ ...cms, city_images: {}, course_images: {} });
                updateSiteConfig({ scholarships_filter_college: '' });
              }}
            >
              <div className="aq-studio-subcard aq-studio-field-wrap">
                <label>Filter Scholarships by Institution Name (optional, blank = show all)</label>
                <input
                  type="text"
                  value={siteConfig.scholarships_filter_college || ''}
                  onChange={(e) => updateSiteConfig({ scholarships_filter_college: e.target.value })}
                  placeholder="Leave blank to show all colleges"
                />
              </div>

              <div id="field-cities-images" className={`space-y-3 ${hl('field-cities-images')}`}>
                <h4 className="text-xs font-extrabold uppercase tracking-wider m-0" style={{ color: 'var(--studio-accent)' }}>
                  Popular Cities — Card Images
                </h4>
                <div className="aq-studio-fields-grid">
                  {Array.from(
                    new Set([
                      'Bengaluru', 'Hyderabad', 'Indore', 'Bhopal', 'Lucknow',
                      'Greater Noida', 'Ghaziabad', 'Meerut', 'Mumbai', 'Delhi',
                      ...Object.keys(cms.city_images || {}),
                    ])
                  ).map((city) => (
                    <div key={city} className="aq-studio-subcard">
                      <ImageUploadField
                        label={city}
                        value={(cms.city_images || {})[city] || ''}
                        onChange={(url) => setCms({ ...cms, city_images: { ...(cms.city_images || {}), [city]: url } })}
                        placeholder={`/cities/${city.toLowerCase().replace(/\s+/g, '-')}.jpg or upload`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div id="field-courses-images" className={`space-y-3 pt-3 border-t ${hl('field-courses-images')}`} style={{ borderColor: 'var(--studio-card-border)' }}>
                <h4 className="text-xs font-extrabold uppercase tracking-wider m-0" style={{ color: 'var(--studio-accent)' }}>
                  Popular Courses — Card Images
                </h4>
                <div className="aq-studio-fields-grid">
                  {Array.from(
                    new Set([
                      'B.Tech', 'BBA', 'M.Tech', 'PGDM', 'MBA', 'B.E.', 'BCA', 'MCA', 'B.Com',
                      ...Object.keys(cms.course_images || {}).filter((k) => k !== '_site_config'),
                    ])
                  ).map((course) => (
                    <div key={course} className="aq-studio-subcard">
                      <ImageUploadField
                        label={course}
                        value={(cms.course_images || {})[course] || ''}
                        onChange={(url) => setCms({ ...cms, course_images: { ...(cms.course_images || {}), [course]: url } })}
                        placeholder="Upload image or paste URL (optional)"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </SectionCard>
          )}

          {/* G. SOCIALS & FOOTER */}
          {activeGroup === 'social' && (
            <SectionCard
              accent="slate"
              icon={<Share2 className="w-4 h-4" />}
              title="Socials & Footer"
              description="Social media URLs, helpline contact, office address, and footer headings/copy."
              dirty={dirtyMap.social}
              saving={saving}
              onSaveSection={() => void saveSectionNow('Socials & Footer')}
              onResetSection={() =>
                updateSiteConfig({
                  social_facebook: '',
                  social_instagram: '',
                  social_linkedin: '',
                  social_youtube: '',
                  social_twitter: '',
                  social_whatsapp: '',
                  footer_cities_sub: '',
                  footer_searches_heading: '',
                  footer_searches_sub: '',
                })
              }
            >
              <div id="field-social-links" className={`aq-studio-subcard space-y-3 ${hl('field-social-links')}`}>
                <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--studio-label)' }}>
                  Social Media Links
                </div>
                <div className="aq-studio-fields-grid">
                  {[
                    { key: 'social_facebook', label: 'Facebook Page URL', ph: 'https://facebook.com/...', icon: <Facebook className="w-4 h-4 text-blue-500 shrink-0" /> },
                    { key: 'social_instagram', label: 'Instagram Profile URL', ph: 'https://instagram.com/...', icon: <Instagram className="w-4 h-4 text-pink-500 shrink-0" /> },
                    { key: 'social_linkedin', label: 'LinkedIn Page URL', ph: 'https://linkedin.com/...', icon: <Linkedin className="w-4 h-4 text-sky-500 shrink-0" /> },
                    { key: 'social_youtube', label: 'YouTube Channel URL', ph: 'https://youtube.com/...', icon: <Youtube className="w-4 h-4 text-rose-500 shrink-0" /> },
                    { key: 'social_twitter', label: 'X / Twitter URL', ph: 'https://x.com/...', icon: <Twitter className="w-4 h-4 text-slate-400 shrink-0" /> },
                    { key: 'social_whatsapp', label: 'WhatsApp Chat Link', ph: 'https://wa.me/91...', icon: <MessageCircle className="w-4 h-4 text-emerald-500 shrink-0" /> },
                  ].map((s) => {
                    const val = siteConfig[s.key] || '';
                    const valid = isValidUrlOrBlank(val);
                    return (
                      <div key={s.key} className="aq-studio-field-wrap">
                        <label>{s.label}</label>
                        <div className="flex items-center gap-2">
                          {s.icon}
                          <input
                            type="url"
                            value={val}
                            onChange={(e) => updateSiteConfig({ [s.key]: e.target.value })}
                            placeholder={s.ph}
                            style={!valid ? { borderColor: '#ef4444' } : undefined}
                          />
                        </div>
                        {!valid && <p className="text-[11px] text-rose-400 m-0">Enter a valid http:// or https:// URL.</p>}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div id="field-social-footer" className={`aq-studio-subcard space-y-4 ${hl('field-social-footer')}`}>
                <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--studio-label)' }}>
                  Contact &amp; Footer Copy
                </div>
                <div className="aq-studio-fields-grid">
                  <div className="aq-studio-field-wrap">
                    <label>Support Email Address</label>
                    <input type="email" value={siteConfig.support_email || ''} onChange={(e) => updateSiteConfig({ support_email: e.target.value })} placeholder="admissions@admissionquest.in" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Support Helpline Phone</label>
                    <input type="text" value={siteConfig.support_phone || ''} onChange={(e) => updateSiteConfig({ support_phone: e.target.value })} placeholder="+91 98100 00000" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Office Address Line 1</label>
                    <input type="text" value={siteConfig.office_address_1 || ''} onChange={(e) => updateSiteConfig({ office_address_1: e.target.value })} placeholder="AdmissionQuest Education Advisory" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Office Address Line 2</label>
                    <input type="text" value={siteConfig.office_address_2 || ''} onChange={(e) => updateSiteConfig({ office_address_2: e.target.value })} placeholder="India — Pan-India Admissions Desk" />
                  </div>
                </div>
                <div className="aq-studio-field-wrap">
                  <div className="aq-studio-label-row">
                    <label>Footer Brand Description</label>
                    <span className={counterClass((siteConfig.footer_desc || '').length, 240)}>{(siteConfig.footer_desc || '').length}/240</span>
                  </div>
                  <textarea rows={2} maxLength={240} value={siteConfig.footer_desc || ''} onChange={(e) => updateSiteConfig({ footer_desc: e.target.value })} placeholder="Short paragraph shown in the website footer" />
                </div>
                <div className="aq-studio-fields-grid">
                  <div className="aq-studio-field-wrap">
                    <div className="aq-studio-label-row">
                      <label>Footer Copyright Text</label>
                      <span className={counterClass((siteConfig.footer_copyright || '').length, 100)}>{(siteConfig.footer_copyright || '').length}/100</span>
                    </div>
                    <input type="text" maxLength={100} value={siteConfig.footer_copyright || ''} onChange={(e) => updateSiteConfig({ footer_copyright: e.target.value })} placeholder="© 2026 AdmissionQuest. All rights reserved." />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Footer Popular Cities Subtitle</label>
                    <input type="text" value={siteConfig.footer_cities_sub || ''} onChange={(e) => updateSiteConfig({ footer_cities_sub: e.target.value })} placeholder="Explore verified MBA, PGDM & BBA colleges..." />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Footer Popular Searches Heading</label>
                    <input type="text" value={siteConfig.footer_searches_heading || ''} onChange={(e) => updateSiteConfig({ footer_searches_heading: e.target.value })} placeholder="Popular AdmissionQuest searches" />
                  </div>
                  <div className="aq-studio-field-wrap">
                    <label>Footer Popular Searches Subtitle</label>
                    <input type="text" value={siteConfig.footer_searches_sub || ''} onChange={(e) => updateSiteConfig({ footer_searches_sub: e.target.value })} placeholder="Quick links to verified colleges, courses..." />
                  </div>
                </div>
              </div>
            </SectionCard>
          )}

          {/* H. SEO & META */}
          {activeGroup === 'seo' && (
            <SectionCard
              accent="red"
              icon={<SearchCode className="w-4 h-4" />}
              title="SEO & Meta"
              description="Default homepage meta title and meta description for search engines."
              dirty={dirtyMap.seo}
              saving={saving}
              onSaveSection={() => void saveSectionNow('SEO & Meta')}
              onResetSection={() => updateSiteConfig({ seo_title: '', seo_description: '' })}
            >
              <div id="field-seo-meta" className={`aq-studio-subcard space-y-4 ${hl('field-seo-meta')}`}>
                <div className="aq-studio-field-wrap">
                  <div className="aq-studio-label-row">
                    <label>Homepage SEO Title</label>
                    <span className={counterClass((siteConfig.seo_title || '').length, 70)}>{(siteConfig.seo_title || '').length} chars</span>
                  </div>
                  <input
                    type="text"
                    value={siteConfig.seo_title || ''}
                    onChange={(e) => updateSiteConfig({ seo_title: e.target.value })}
                    placeholder="AdmissionQuest – Find the right school or college"
                  />
                  <p className="aq-studio-helper">Shown in Google Search results and browser tabs.</p>
                </div>
                <div className="aq-studio-field-wrap">
                  <div className="aq-studio-label-row">
                    <label>Homepage SEO Meta Description</label>
                    <span className={counterClass((siteConfig.seo_description || '').length, 160)}>{(siteConfig.seo_description || '').length} chars</span>
                  </div>
                  <textarea
                    rows={3}
                    value={siteConfig.seo_description || ''}
                    onChange={(e) => updateSiteConfig({ seo_description: e.target.value })}
                    placeholder="Compare verified fees, admission dates and rankings across management, engineering colleges and boarding schools in India."
                  />
                </div>
              </div>
            </SectionCard>
          )}
        </div>

        <LivePreviewPanel
          cms={cms}
          collapsed={previewCollapsed}
          onToggleCollapse={() => setPreviewCollapsed((v) => !v)}
        />
      </div>
    </form>
  );
};
