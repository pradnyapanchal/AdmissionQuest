'use client';

import React, { useState } from 'react';
import { Eye, Moon, PanelRightClose, PanelRightOpen, Sun } from 'lucide-react';
import { AQ_DEFAULT_THEME, type AQThemeConfig } from '@/lib/site-studio-defaults';

export const LivePreviewPanel: React.FC<{
  cms: any;
  collapsed: boolean;
  onToggleCollapse: () => void;
}> = ({ cms, collapsed, onToggleCollapse }) => {
  const [darkPreview, setDarkPreview] = useState(false);

  const siteConfig = cms?.site_config || {};
  const theme: AQThemeConfig = { ...AQ_DEFAULT_THEME, ...(siteConfig.theme || {}) };
  const brandName = siteConfig.logo_name || 'AdmissionQuest';
  const logoUrl = siteConfig.logo_url || '/logo.png';

  if (collapsed) {
    return (
      <div className="xl:sticky xl:top-20 self-start">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
        >
          <PanelRightOpen className="w-4 h-4 text-blue-600" />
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

  return (
    <aside className="w-full xl:w-[330px] 2xl:w-[360px] shrink-0 xl:sticky xl:top-20 self-start rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/70">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
          <Eye className="w-3.5 h-3.5 text-blue-600" />
          <span>Live Preview</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDarkPreview((v) => !v)}
            title={darkPreview ? 'Switch to Light preview' : 'Switch to Dark preview'}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            {darkPreview ? <Sun className="w-3 h-3 text-amber-500" /> : <Moon className="w-3 h-3 text-indigo-600" />}
            <span>{darkPreview ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse Live Preview"
            className="p-1 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <PanelRightClose className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-3 space-y-2.5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
          {/* Navbar */}
          <div
            className="px-3 py-2 flex items-center justify-between gap-2"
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

          {/* Hero */}
          <div
            className="p-3.5 space-y-2 relative"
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
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              <span
                className="px-2.5 py-1 text-[9px] font-bold text-white"
                style={{ background: theme.primary, borderRadius: theme.btnRadius }}
              >
                Explore Colleges →
              </span>
              <span
                className="px-2.5 py-1 text-[9px] font-bold text-white"
                style={{ background: theme.accent, borderRadius: theme.btnRadius }}
              >
                Boarding Schools
              </span>
            </div>
          </div>

          {/* Choose your path mini-cards */}
          <div className="p-3 space-y-2 border-t border-slate-200 dark:border-slate-700" style={{ background: darkPreview ? '#09132b' : theme.pageBg }}>
            <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: theme.primary }}>
              {cms?.paths_eyebrow || 'Choose your path'}
            </div>
            <div className="text-[11px] font-bold" style={{ color: headingColor, fontFamily: theme.headingFont }}>
              {cms?.paths_heading || 'Three routes. One clear way to compare.'}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { title: cms?.mgmt_title || 'Management', sub: cms?.mgmt_eyebrow || 'MBA / PGDM' },
                { title: cms?.eng_title || 'Engineering', sub: cms?.eng_eyebrow || 'B.Tech / M.Tech' },
                { title: cms?.bs_title || 'Boarding', sub: cms?.bs_eyebrow || 'Residential' },
              ].map((p) => (
                <div
                  key={p.title}
                  className="p-2 rounded-lg border border-slate-200/80 dark:border-slate-700"
                  style={{ background: cardSurface }}
                >
                  <div className="text-[8px] font-bold truncate" style={{ color: theme.accent }}>
                    {p.sub}
                  </div>
                  <div className="text-[10px] font-bold truncate" style={{ color: headingColor }}>
                    {p.title}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div
            className="px-3 py-2 flex items-center justify-between gap-2 text-[9px]"
            style={{ background: theme.footerBg, color: theme.footerText }}
          >
            <span className="truncate">{siteConfig.footer_copyright || '© 2026 AdmissionQuest'}</span>
            <span className="truncate opacity-80">{siteConfig.support_email || 'admissions@admissionquest.in'}</span>
          </div>
        </div>

        <p className="text-[10px] text-slate-500 dark:text-slate-400 m-0 text-center">
          Updates live as you type or pick colors. Save to publish to visitors.
        </p>
      </div>
    </aside>
  );
};
