'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Eye, Moon, PanelRightClose, PanelRightOpen, Sun } from 'lucide-react';
import { AQ_DEFAULT_THEME, type AQThemeConfig } from '@/lib/site-studio-defaults';
import type { StudioGroupId } from './SettingsSidebar';

export const LivePreviewPanel: React.FC<{
  cms: any;
  activeGroup?: StudioGroupId;
  collapsed: boolean;
  onToggleCollapse: () => void;
}> = ({ cms, activeGroup, collapsed, onToggleCollapse }) => {
  const [darkPreview, setDarkPreview] = useState(false);
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);

  const siteConfig = cms?.site_config || {};
  const theme: AQThemeConfig = { ...AQ_DEFAULT_THEME, ...(siteConfig.theme || {}) };
  const brandName = siteConfig.logo_name || 'AdmissionQuest';
  const logoUrl = siteConfig.logo_url || '/logo.png';
  const secHeadings = siteConfig.section_headings || {};
  const secHead = (key: string, defEb: string, defTitle: string, defSub = '') => {
    const h = secHeadings[key] || {};
    return {
      eb: (h.eyebrow || '').trim() || defEb,
      title: (h.title || '').trim() || defTitle,
      sub: (h.subtitle || '').trim() || defSub,
    };
  };

  useEffect(() => {
    if (collapsed || !activeGroup) return;
    const targetMap: Partial<Record<StudioGroupId, string>> = {
      brand: 'preview-sec-brand',
      text: 'preview-sec-hero',
      banners: 'preview-sec-why',
      order: 'preview-sec-featured',
      cities_courses: 'preview-sec-cities',
      social: 'preview-sec-footer',
      seo: 'preview-sec-seo',
    };
    const id = targetMap[activeGroup];
    if (!id) return;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeGroup, collapsed]);

  if (collapsed) {
    return (
      <div className="xl:sticky xl:top-[96px] self-start">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="aq-studio-btn-reset"
        >
          <PanelRightOpen className="w-4 h-4 text-blue-500" />
          <span>Show Live Preview</span>
        </button>
      </div>
    );
  }

  const heroBgStyle = darkPreview
    ? 'linear-gradient(180deg, #0b1630 0%, #060e22 100%)'
    : `linear-gradient(180deg, ${theme.heroBg} 0%, ${theme.pageBg} 100%)`;
  const headingColor = darkPreview ? '#f8fafc' : theme.headingText;
  const bodyColor = darkPreview ? '#cbd5e1' : theme.bodyText;
  const cardSurface = darkPreview ? '#0f1f42' : theme.cardBg;
  const pageSurface = darkPreview ? '#09132b' : theme.pageBg;

  const ringIf = (groups: StudioGroupId[]) =>
    activeGroup && groups.includes(activeGroup) ? 'ring-2 ring-blue-500/80 ring-inset' : '';

  const journeySteps =
    Array.isArray(siteConfig.journey_steps) && siteConfig.journey_steps.length >= 5
      ? siteConfig.journey_steps
      : [
          { title: 'Discover', desc: 'Filter by stream, state, city, fees & board.' },
          { title: 'Compare', desc: 'Compare fees, placements, cutoffs & facilities.' },
          { title: 'Shortlist', desc: 'Save top campuses to your shortlist.' },
          { title: 'Apply', desc: 'Submit verified enquiries directly.' },
          { title: 'Join', desc: 'Confirm admission with 1-on-1 guidance.' },
        ];

  return (
    <aside className="aq-studio-preview-col overflow-hidden">
      <div
        className="px-4 py-3 flex items-center justify-between gap-2"
        style={{ borderBottom: '1px solid var(--studio-card-border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-extrabold" style={{ color: 'var(--studio-text)' }}>
          <Eye className="w-4 h-4 text-blue-500" />
          <span>Full Live Preview (Scrollable)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDarkPreview((v) => !v)}
            title={darkPreview ? 'Switch preview to Light mode' : 'Switch preview to Dark mode'}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
            style={{
              background: 'var(--studio-subcard)',
              border: '1px solid var(--studio-border)',
              color: 'var(--studio-text)',
            }}
          >
            {darkPreview ? <Sun className="w-3 h-3 text-amber-400" /> : <Moon className="w-3 h-3 text-indigo-400" />}
            <span>{darkPreview ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse Live Preview"
            className="p-1.5 rounded-lg cursor-pointer"
            style={{
              background: 'var(--studio-subcard)',
              border: '1px solid var(--studio-border)',
              color: 'var(--studio-muted)',
            }}
          >
            <PanelRightClose className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-3 space-y-2.5">
        {/* Mini Browser Frame */}
        <div
          className="rounded-xl overflow-hidden shadow-md flex flex-col"
          style={{ border: '1px solid var(--studio-border)' }}
        >
          {/* Browser Chrome */}
          <div className="px-3 py-1.5 bg-slate-900 flex items-center gap-1.5 border-b border-slate-700/80 shrink-0">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="ml-2 text-[9px] text-slate-400 truncate">admissionquest.com — All Sections</span>
          </div>

          {/* Scrollable All-Sections Canvas */}
          <div
            ref={scrollBoxRef}
            className="max-h-[540px] overflow-y-auto divide-y divide-slate-300/20"
            style={{ background: pageSurface }}
          >
            {/* 1. SEO Meta Snippet */}
            <div id="preview-sec-seo" className={`p-2.5 bg-slate-50/90 text-slate-800 ${ringIf(['seo'])}`}>
              <div className="text-[8px] font-bold uppercase tracking-wider text-rose-600">Google Search Snippet</div>
              <div className="text-[10px] font-bold text-blue-700 truncate">
                {siteConfig.seo_title || 'Find Top Boarding Schools & Colleges in India | AdmissionQuest'}
              </div>
              <div className="text-[9px] text-slate-600 line-clamp-2">
                {siteConfig.seo_description || 'Compare verified fees, admissions, placements & reviews across India.'}
              </div>
            </div>

            {/* 2. Navbar (Brand Identity) */}
            <div
              id="preview-sec-brand"
              className={`px-3 py-2 flex items-center justify-between gap-2 ${ringIf(['brand'])}`}
              style={{ background: theme.headerBg, color: theme.headerText }}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <img src={logoUrl} alt={brandName} className="h-5 w-auto object-contain shrink-0" />
                <span
                  className="text-[11px] font-bold truncate"
                  style={{ color: siteConfig.logo_name_color || theme.headerText }}
                >
                  {brandName}
                </span>
              </div>
              <span
                className="px-2 py-0.5 text-[9px] font-bold bg-white shrink-0"
                style={{ color: theme.primary, borderRadius: theme.btnRadius }}
              >
                Get Started →
              </span>
            </div>

            {/* 3. Hero Section */}
            <div
              id="preview-sec-hero"
              className={`p-3.5 space-y-2 relative ${ringIf(['text', 'banners'])}`}
              style={{
                background: siteConfig.hero_banner_url
                  ? `linear-gradient(180deg, rgba(11,30,77,0.72), rgba(11,30,77,0.84)), url(${siteConfig.hero_banner_url}) center/cover`
                  : heroBgStyle,
              }}
            >
              <span
                className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold bg-white border"
                style={{ color: theme.primary, borderColor: `${theme.primary}40` }}
              >
                {cms?.hero_tag || 'Admissions open 2027–28'}
              </span>
              <div
                className="text-sm font-bold leading-snug"
                style={{
                  color: siteConfig.hero_banner_url ? '#ffffff' : headingColor,
                  fontFamily: theme.headingFont,
                  overflowWrap: 'anywhere',
                }}
              >
                {cms?.hero_title || 'Choose the campus that shapes your'}{' '}
                <span style={{ color: siteConfig.hero_banner_url ? '#7dd3fc' : theme.primary }}>
                  {cms?.hero_title_em || 'future.'}
                </span>
              </div>
              <p
                className="text-[10px] leading-relaxed m-0 line-clamp-2"
                style={{
                  color: siteConfig.hero_banner_url ? '#e2e8f0' : bodyColor,
                  fontFamily: theme.bodyFont,
                }}
              >
                {cms?.hero_subtitle ||
                  'Compare verified fees, admission dates and rankings across Management, Engineering & Boarding Schools.'}
              </p>
            </div>

            {/* 4. Choose Your Path */}
            <div className={`p-3 space-y-1.5 ${ringIf(['text'])}`}>
              <div className="text-[8px] font-bold uppercase tracking-wider" style={{ color: theme.primary }}>
                {cms?.paths_eyebrow || 'Choose your path'}
              </div>
              <div className="text-[11px] font-bold" style={{ color: headingColor }}>
                {cms?.paths_heading || 'Three routes. One clear way to compare.'}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { title: cms?.mgmt_title || 'Management', sub: cms?.mgmt_eyebrow || 'MBA / PGDM' },
                  { title: cms?.eng_title || 'Engineering', sub: cms?.eng_eyebrow || 'B.Tech / M.Tech' },
                  { title: cms?.bs_title || 'Boarding', sub: cms?.bs_eyebrow || 'Residential' },
                ].map((p) => (
                  <div key={p.title} className="p-2 rounded-lg border border-slate-300/30 min-w-0" style={{ background: cardSurface }}>
                    <div className="text-[8px] font-bold truncate" style={{ color: theme.accent }}>{p.sub}</div>
                    <div className="text-[10px] font-bold truncate" style={{ color: headingColor }}>{p.title}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. Admission Journey */}
            <div className={`p-3 space-y-1.5 ${ringIf(['text'])}`}>
              <div className="text-[8px] font-bold uppercase tracking-wider" style={{ color: theme.primary }}>
                {secHead('journey', 'Your Admission Journey', 'From search to admission').eb}
              </div>
              <div className="text-[11px] font-bold" style={{ color: headingColor }}>
                {secHead('journey', 'Your Admission Journey', 'From search to admission').title}
              </div>
              <div className="grid grid-cols-5 gap-1">
                {journeySteps.slice(0, 5).map((st: any, idx: number) => (
                  <div key={idx} className="p-1.5 rounded border border-slate-300/30 text-center" style={{ background: cardSurface }}>
                    <div className="text-[8px] font-bold text-blue-600">{idx + 1}</div>
                    <div className="text-[9px] font-semibold truncate" style={{ color: headingColor }}>{st.title}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 6. Featured / Recommended / Rankings */}
            <div id="preview-sec-featured" className={`p-3 space-y-2 ${ringIf(['order', 'text'])}`}>
              {[
                { key: 'featured', eb: 'Featured', title: 'Featured Institutions' },
                { key: 'recommended', eb: 'Recommended', title: 'Recommended for you' },
                { key: 'rankings', eb: 'Best in India', title: 'Best Boarding Schools & Colleges in India' },
              ].map((sec) => {
                const h = secHead(sec.key, sec.eb, sec.title);
                return (
                  <div key={sec.key} className="p-2 rounded-lg border border-slate-300/30" style={{ background: cardSurface }}>
                    <div className="text-[8px] font-bold uppercase" style={{ color: theme.primary }}>{h.eb}</div>
                    <div className="text-[10px] font-bold truncate" style={{ color: headingColor }}>{h.title}</div>
                  </div>
                );
              })}
            </div>

            {/* 7. Popular Cities & Courses */}
            <div id="preview-sec-cities" className={`p-3 space-y-1.5 ${ringIf(['cities_courses', 'text'])}`}>
              <div className="text-[8px] font-bold uppercase" style={{ color: theme.primary }}>
                {secHead('locations', 'Locations', 'Explore Colleges by location').eb}
              </div>
              <div className="text-[10px] font-bold" style={{ color: headingColor }}>
                {secHead('locations', 'Locations', 'Explore Colleges by location').title}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {['Bengaluru', 'Pune', 'Dehradun'].map((ct) => (
                  <div key={ct} className="p-2 rounded-lg border border-slate-300/30 text-center" style={{ background: cardSurface }}>
                    <div className="text-[9px] font-bold" style={{ color: headingColor }}>{ct}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 8. Why Us (with Blue Overlay + Custom Background) */}
            <div
              id="preview-sec-why"
              className={`p-3 text-white space-y-1 relative ${ringIf(['banners', 'text'])}`}
              style={{
                background: siteConfig.why_us_bg_image
                  ? `linear-gradient(rgba(4,13,26,.65), rgba(14,34,68,.78)), url(${siteConfig.why_us_bg_image}) center/cover`
                  : 'linear-gradient(135deg, #0b1e4d, #16377a)',
              }}
            >
              <div className="text-[8px] font-bold uppercase text-teal-300">
                {secHead('why_us', 'Why parents & students trust us', 'Clarity you can check.').eb}
              </div>
              <div className="text-[11px] font-bold">
                {secHead('why_us', 'Why parents & students trust us', 'Clarity you can check.').title}
              </div>
              <div className="text-[9px] text-blue-100/90">
                {secHead('why_us', 'Why parents & students trust us', 'Clarity you can check.', 'Figures are counted live from verified listings.').sub}
              </div>
            </div>

            {/* 9. Free Counselling & Editorial Story */}
            <div className={`p-3 space-y-1.5 ${ringIf(['banners', 'text'])}`}>
              <div className="flex items-center gap-2 p-2 rounded-lg border border-slate-300/30" style={{ background: cardSurface }}>
                {siteConfig.counselling_image_url ? (
                  <img src={siteConfig.counselling_image_url} alt="Counselling" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-blue-100 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[8px] font-bold uppercase" style={{ color: theme.primary }}>
                    {secHead('counselling', 'Free counselling', 'Your next campus is one conversation away').eb}
                  </div>
                  <div className="text-[10px] font-bold truncate" style={{ color: headingColor }}>
                    {secHead('counselling', 'Free counselling', 'Your next campus is one conversation away').title}
                  </div>
                </div>
              </div>
              <div className="p-2 rounded-lg border border-slate-300/30" style={{ background: cardSurface }}>
                <div className="text-[8px] font-bold uppercase" style={{ color: theme.primary }}>About & Editorial Story</div>
                <div className="text-[10px] font-bold truncate" style={{ color: headingColor }}>
                  {cms?.about_title || 'Welcome to AdmissionQuest.com — Where Education Choices Get Clear'}
                </div>
              </div>
            </div>

            {/* 10. Footer */}
            <div
              id="preview-sec-footer"
              className={`px-3 py-2.5 space-y-1 text-[9px] ${ringIf(['social'])}`}
              style={{ background: theme.footerBg, color: theme.footerText }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{siteConfig.footer_copyright || '© 2026 AdmissionQuest'}</span>
                <span className="truncate opacity-85">{siteConfig.support_email || 'admissions@admissionquest.in'}</span>
              </div>
              <div className="text-[8px] opacity-75 truncate">
                {siteConfig.footer_desc || cms?.footer_tagline || 'Verified fees, cutoffs, placements & admissions.'}
              </div>
            </div>
          </div>
        </div>

        <p className="aq-studio-helper text-center">
          Scroll inside the preview to inspect all homepage sections. Save to publish live.
        </p>
      </div>
    </aside>
  );
};
