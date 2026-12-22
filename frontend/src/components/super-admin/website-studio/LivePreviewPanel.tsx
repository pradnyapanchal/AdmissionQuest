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

  return (
    <aside className="aq-studio-preview-col overflow-hidden">
      <div
        className="px-4 py-3 flex items-center justify-between gap-2"
        style={{ borderBottom: '1px solid var(--studio-card-border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-extrabold" style={{ color: 'var(--studio-text)' }}>
          <Eye className="w-4 h-4 text-blue-500" />
          <span>Live Preview</span>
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

      <div className="p-3.5 space-y-3">
        {/* Mini Browser Frame */}
        <div
          className="rounded-xl overflow-hidden shadow-md"
          style={{ border: '1px solid var(--studio-border)' }}
        >
          {/* Browser Chrome */}
          <div className="px-3 py-1.5 bg-slate-900 flex items-center gap-1.5 border-b border-slate-700/80">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="ml-2 text-[9px] text-slate-400 truncate">admissionquest.com</span>
          </div>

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
          <div
            className="p-3 space-y-2 border-t border-slate-200/30"
            style={{ background: darkPreview ? '#09132b' : theme.pageBg }}
          >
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
                  className="p-2 rounded-lg border border-slate-300/30 min-w-0"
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
            <span className="truncate opacity-85">{siteConfig.support_email || 'admissions@admissionquest.in'}</span>
          </div>
        </div>

        <p className="aq-studio-helper text-center">
          Updates live as you type or pick colors. Save to publish to visitors.
        </p>
      </div>
    </aside>
  );
};
