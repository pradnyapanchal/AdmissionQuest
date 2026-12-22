'use client';

import React, { useState } from 'react';
import {
  AQ_DEFAULT_THEME,
  AQ_SECTION_META,
  AQ_THEME_PRESETS,
  getContrastRatio,
  type AQThemeConfig,
} from '@/lib/site-studio-defaults';

interface StudioProps {
  cms: any;
  setCms: (next: any) => void;
  mode: 'theme' | 'sections' | 'headings';
  onSaveNow?: () => void;
  saving?: boolean;
}

export const SiteThemeSectionsStudio: React.FC<StudioProps> = ({ cms, setCms, mode, onSaveNow, saving }) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const siteConfig = cms?.site_config || {};
  const theme: AQThemeConfig = { ...AQ_DEFAULT_THEME, ...(siteConfig.theme || {}) };
  const sectionOrder: string[] =
    Array.isArray(siteConfig.section_order) && siteConfig.section_order.length
      ? siteConfig.section_order
      : AQ_SECTION_META.map((s) => s.id);
  const sectionFlags: Record<string, { enabled?: boolean; title?: string; subtitle?: string }> =
    siteConfig.section_flags || {};
  const sectionHeadings: Record<string, { eyebrow?: string; title?: string; subtitle?: string }> =
    siteConfig.section_headings || {};

  const updateHeading = (id: string, patch: { eyebrow?: string; title?: string; subtitle?: string }) => {
    setCms({
      ...cms,
      site_config: {
        ...siteConfig,
        section_headings: {
          ...sectionHeadings,
          [id]: { ...(sectionHeadings[id] || {}), ...patch },
        },
      },
    });
  };

  const updateTheme = (patch: Partial<AQThemeConfig>) => {
    setCms({
      ...cms,
      site_config: {
        ...siteConfig,
        theme: { ...theme, ...patch },
      },
    });
  };

  const updateSection = (id: string, patch: { enabled?: boolean; title?: string; subtitle?: string }) => {
    setCms({
      ...cms,
      site_config: {
        ...siteConfig,
        section_flags: {
          ...sectionFlags,
          [id]: { enabled: true, ...(sectionFlags[id] || {}), ...patch },
        },
      },
    });
  };

  const moveSection = (from: number, to: number) => {
    if (to < 0 || to >= sectionOrder.length) return;
    const next = [...sectionOrder];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setCms({
      ...cms,
      site_config: {
        ...siteConfig,
        section_order: next,
      },
    });
  };

  const contrastChecks = [
    { label: 'Navbar Text / Navbar Background', fg: theme.headerText, bg: theme.headerBg },
    { label: 'Primary Button (#fff) / Primary Color', fg: '#ffffff', bg: theme.primary },
    { label: 'Accent Pill (#fff) / Accent Color', fg: '#ffffff', bg: theme.accent },
    { label: 'Heading Text / Hero Background', fg: theme.headingText, bg: theme.heroBg },
    { label: 'Body Text / Card Background', fg: theme.bodyText, bg: theme.cardBg },
    { label: 'Footer Text / Footer Background', fg: theme.footerText, bg: theme.footerBg },
  ];

  if (mode === 'theme') {
    const brandName = siteConfig.logo_name || 'AdmissionQuest';
    const logoUrl = siteConfig.logo_url || '/logo.png';
    return (
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Theme Colors, Live Website Preview, Fonts &amp; Contrast Checker
            </h3>
            <p className="text-[11px] text-slate-500">
              Matches your live light-blue &amp; royal-navy AdmissionQuest design. Changes preview instantly below and apply live on Save.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateTheme(AQ_DEFAULT_THEME)}
              className="text-xs text-rose-600 hover:underline cursor-pointer"
            >
              Reset to Current Design
            </button>
            {onSaveNow && (
              <button
                type="button"
                disabled={saving}
                onClick={onSaveNow}
                className="px-3 py-1.5 rounded-lg bg-[#1d4ed8] hover:bg-[#0b1e4d] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Applying...' : 'Save & Apply Live Now'}
              </button>
            )}
          </div>
        </div>

        {/* Live Matching Website Design Preview */}
        <div className="rounded-2xl border border-slate-300 overflow-hidden shadow-sm bg-white">
          {/* Navbar Preview */}
          <div
            className="px-4 py-2.5 flex items-center justify-between gap-3"
            style={{ background: theme.headerBg, color: theme.headerText }}
          >
            <div className="flex items-center gap-2">
              <img src={logoUrl} alt={brandName} className="h-6 w-auto object-contain" />
              <span className="text-xs font-bold" style={{ color: siteConfig.logo_name_color || theme.headerText }}>
                {brandName}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-3 text-[10px] opacity-90">
              <span>Home</span>
              <span>About Us</span>
              <span>Top Schools</span>
              <span>Compare</span>
              <span>Blogs</span>
            </div>
            <span
              className="px-2.5 py-1 text-[10px] font-bold bg-white"
              style={{ color: theme.primary, borderRadius: theme.btnRadius }}
            >
              Get Started →
            </span>
          </div>

          {/* Hero + Card Preview */}
          <div
            className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
            style={{ background: `linear-gradient(180deg, ${theme.heroBg} 0%, ${theme.pageBg} 100%)` }}
          >
            <div className="md:col-span-7 space-y-2">
              <span
                className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white border"
                style={{ color: theme.primary, borderColor: `${theme.primary}44` }}
              >
                {cms?.hero_tag || 'Admissions open 2027–28'}
              </span>
              <div
                className="text-base sm:text-lg font-bold leading-snug"
                style={{ color: theme.headingText, fontFamily: theme.headingFont }}
              >
                {cms?.hero_title || 'Choose the campus that shapes your'}{' '}
                <span style={{ color: theme.primary }}>{cms?.hero_title_em || 'future.'}</span>
              </div>
              <p className="text-[11px] leading-relaxed m-0" style={{ color: theme.bodyText, fontFamily: theme.bodyFont }}>
                {cms?.hero_subtitle || 'Compare verified fees, admission dates and rankings across Management, Engineering & Boarding Schools.'}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span
                  className="px-3 py-1 text-[10px] font-bold text-white"
                  style={{ background: theme.primary, borderRadius: theme.btnRadius }}
                >
                  Explore Colleges →
                </span>
                <span
                  className="px-3 py-1 text-[10px] font-bold text-white"
                  style={{ background: theme.accent, borderRadius: theme.btnRadius }}
                >
                  Boarding Schools
                </span>
              </div>
            </div>
            <div
              className="md:col-span-5 rounded-xl p-3 border border-slate-200 shadow-xs space-y-1.5"
              style={{ background: theme.cardBg }}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: theme.accent }}>
                Sample Institution Card
              </div>
              <div className="text-xs font-bold" style={{ color: theme.headingText, fontFamily: theme.headingFont }}>
                Indian Institute of Technology
              </div>
              <div className="text-[10px]" style={{ color: theme.bodyText }}>
                Verified Fees · ★ 4.8 · Highest Package
              </div>
            </div>
          </div>

          {/* Footer Preview */}
          <div
            className="px-4 py-2 flex items-center justify-between text-[10px]"
            style={{ background: theme.footerBg, color: theme.footerText }}
          >
            <span>{siteConfig.footer_copyright || '© 2026 AdmissionQuest. All rights reserved.'}</span>
            <span>{siteConfig.support_email || 'admissions@admissionquest.in'}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(AQ_THEME_PRESETS).map(([k, p]) => (
            <button
              key={k}
              type="button"
              onClick={() => updateTheme(p.theme)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                theme.preset === k ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-300 bg-white'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-full border border-white shadow-xs" style={{ backgroundColor: p.theme.primary }} />
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {[
            ['headerBg', 'Navbar Background'],
            ['headerText', 'Navbar Text'],
            ['heroBg', 'Hero Background'],
            ['pageBg', 'Page Background'],
            ['primary', 'Primary Button & Links'],
            ['accent', 'Accent / Teal Highlight'],
            ['cardBg', 'Card Background'],
            ['headingText', 'Heading Text'],
            ['bodyText', 'Body Text'],
            ['footerBg', 'Footer Background'],
            ['footerText', 'Footer Text'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white text-[11px]">
              <span className="font-medium text-slate-700">{label}</span>
              <input
                type="color"
                value={(theme as unknown as Record<string, string>)[key] || '#000000'}
                onChange={(e) => updateTheme({ [key]: e.target.value } as Partial<AQThemeConfig>)}
                className="w-7 h-5 border-0 bg-transparent cursor-pointer"
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Heading Font</label>
            <select value={theme.headingFont} onChange={(e) => updateTheme({ headingFont: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
              <option value="Fraunces">Fraunces (Current)</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="Inter">Inter</option>
              <option value="Source Serif 4">Source Serif 4</option>
              <option value="Poppins">Poppins</option>
              <option value="Merriweather">Merriweather</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Body Font</label>
            <select value={theme.bodyFont} onChange={(e) => updateTheme({ bodyFont: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
              <option value="Inter">Inter</option>
              <option value="Fraunces">Fraunces (Current)</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="Poppins">Poppins</option>
              <option value="System UI">System UI</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Button Roundness</label>
            <select value={theme.btnRadius} onChange={(e) => updateTheme({ btnRadius: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
              <option value="4px">Sharp (4px)</option>
              <option value="10px">Rounded (10px)</option>
              <option value="9999px">Pill (Full)</option>
            </select>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
          <div className="text-[11px] font-bold text-slate-800">WCAG Contrast Checker (Target ≥ 4.5:1)</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {contrastChecks.map((c) => {
              const ratio = getContrastRatio(c.fg, c.bg);
              const ok = ratio >= 4.5;
              return (
                <div key={c.label} className="flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200 text-[11px]">
                  <span className="text-slate-700">{c.label}</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                    {ratio}:1 {ok ? 'PASS' : 'LOW CONTRAST'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'headings') {
    const updateSiteKey = (key: string, val: any) => {
      setCms({
        ...cms,
        site_config: {
          ...siteConfig,
          [key]: val,
        },
      });
    };
    const ed = siteConfig.editorial || {};
    const updateEditorial = (patch: Record<string, any>) => {
      updateSiteKey('editorial', { ...ed, ...patch });
    };
    const eligCards = siteConfig.eligibility_cards || {};
    const eligResults = siteConfig.eligibility_results || {};

    return (
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              All Section Headings, Eyebrows &amp; Subtitles
            </h3>
            <p className="text-[11px] text-slate-500">
              Customize every homepage section heading, stage card, stat label, CTA button, and editorial story, then click &ldquo;Save All Homepage Settings&rdquo;.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setCms({
                ...cms,
                site_config: {
                  ...siteConfig,
                  section_headings: {},
                },
              })
            }
            className="text-xs text-rose-600 hover:underline cursor-pointer"
          >
            Reset All Headings
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {AQ_SECTION_META.map((meta) => {
            const h = sectionHeadings[meta.id] || {};
            return (
              <div key={meta.id} className="p-3 rounded-lg bg-white border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">{meta.label}</span>
                  <button
                    type="button"
                    onClick={() => updateHeading(meta.id, { eyebrow: '', title: '', subtitle: '' })}
                    className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Eyebrow</span>
                    <span>{(h.eyebrow || '').length}/45</span>
                  </div>
                  <input
                    maxLength={45}
                    value={h.eyebrow || ''}
                    onChange={(e) => updateHeading(meta.id, { eyebrow: e.target.value })}
                    placeholder="Eyebrow label (leave blank for default)"
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Heading</span>
                    <span>{(h.title || '').length}/75</span>
                  </div>
                  <input
                    maxLength={75}
                    value={h.title || ''}
                    onChange={(e) => updateHeading(meta.id, { title: e.target.value })}
                    placeholder="Section Heading (leave blank for default)"
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Description / Subtitle</span>
                    <span>{(h.subtitle || '').length}/160</span>
                  </div>
                  <input
                    maxLength={160}
                    value={h.subtitle || ''}
                    onChange={(e) => updateHeading(meta.id, { subtitle: e.target.value })}
                    placeholder="Section Subtitle (leave blank for default)"
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Admission Journey 5 Steps */}
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Your Admission Journey — 5 Steps (Discover · Compare · Shortlist · Apply · Join)
              </h4>
              <p className="text-[11px] text-slate-500">
                Edit the section eyebrow/heading/subtitle and all 5 step labels, titles, and descriptions.
              </p>
            </div>
            {onSaveNow && (
              <button
                type="button"
                disabled={saving}
                onClick={onSaveNow}
                className="px-3 py-1.5 rounded-lg bg-[#1d4ed8] hover:bg-[#0b1e4d] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Applying...' : 'Save & Apply Live Now'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              value={siteConfig.journey_eyebrow || ''}
              onChange={(e) => updateSiteKey('journey_eyebrow', e.target.value)}
              placeholder="Eyebrow (Your admission journey)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={siteConfig.journey_heading || ''}
              onChange={(e) => updateSiteKey('journey_heading', e.target.value)}
              placeholder="Heading (From first search to first day.)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={siteConfig.journey_desc || ''}
              onChange={(e) => updateSiteKey('journey_desc', e.target.value)}
              placeholder="Subtitle (Five clear steps from exploring...)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
            {[
              { step: 'Step 1', title: 'Discover', desc: 'Choose a category, then a state and city. Read verified overviews, facilities and photos.' },
              { step: 'Step 2', title: 'Compare', desc: 'Place institutions side by side on fees, location, accreditation and entrance exams.' },
              { step: 'Step 3', title: 'Shortlist', desc: 'Narrow down to a few that suit your budget and goals. Save favourites with a click.' },
              { step: 'Step 4', title: 'Apply', desc: 'Send enquiries from one place. Keep documents ready for counselling and admission rounds.' },
              { step: 'Step 5', title: 'Join', desc: 'Confirm the fee structure and key dates directly with the institution and begin term.' },
            ].map((def, idx) => {
              const curArr = Array.isArray(siteConfig.journey_steps) ? [...siteConfig.journey_steps] : [{}, {}, {}, {}, {}];
              const cur = curArr[idx] || {};
              const updateStep = (patch: Record<string, string>) => {
                const next = [0, 1, 2, 3, 4].map((i) => ({ ...(curArr[i] || {}) }));
                next[idx] = { ...cur, ...patch };
                updateSiteKey('journey_steps', next);
              };
              return (
                <div key={def.step} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <input
                    value={cur.step || ''}
                    onChange={(e) => updateStep({ step: e.target.value })}
                    placeholder={def.step}
                    className="w-full border border-slate-300 rounded px-2 py-1 text-[11px] font-bold bg-white"
                  />
                  <input
                    value={cur.title || ''}
                    onChange={(e) => updateStep({ title: e.target.value })}
                    placeholder={def.title}
                    className="w-full border border-slate-300 rounded px-2 py-1 text-xs font-semibold bg-white"
                  />
                  <textarea
                    rows={3}
                    value={cur.desc || ''}
                    onChange={(e) => updateStep({ desc: e.target.value })}
                    placeholder={def.desc}
                    className="w-full border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Stat Labels & CTA Buttons */}
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Live Database Stat Labels &amp; Action Button Texts
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
            {[
              ['stat_label_listed', 'Stat 1 Label (Listed)'],
              ['stat_label_cities', 'Stat 2 Label (Cities)'],
              ['stat_label_states', 'Stat 3 Label (States)'],
              ['stat_label_engineering', 'Stat 4 Label (Engineering)'],
              ['stat_label_management', 'Stat 5 Label (Management)'],
              ['stat_label_boarding', 'Stat 6 Label (Boarding Schools)'],
              ['floating_cta_label', 'Floating CTA (Desktop)'],
              ['floating_cta_short_label', 'Floating CTA (Mobile)'],
              ['counselling_cta_label', 'Counselling Submit Button'],
              ['courses_cta_label', 'Courses CTA Button'],
              ['about_cta_label', 'About CTA Button'],
              ['eligibility_cta_label', 'Eligibility CTA Button'],
            ].map(([k, lbl]) => (
              <div key={k}>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">{lbl}</label>
                <input
                  value={siteConfig[k] || ''}
                  onChange={(e) => updateSiteKey(k, e.target.value)}
                  placeholder="Default"
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Eligibility / Where Are You Starting From */}
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Academic Stage Section (&ldquo;Where are you starting from?&rdquo;)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              value={siteConfig.eligibility_eyebrow || ''}
              onChange={(e) => updateSiteKey('eligibility_eyebrow', e.target.value)}
              placeholder="Eyebrow (Find your path)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={siteConfig.eligibility_heading || ''}
              onChange={(e) => updateSiteKey('eligibility_heading', e.target.value)}
              placeholder="Heading (Where are you starting from?)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={siteConfig.eligibility_desc || ''}
              onChange={(e) => updateSiteKey('eligibility_desc', e.target.value)}
              placeholder="Subtitle (Choose your current academic stage...)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { id: '10', label: 'Stage 1: Class 10 & Foundation', defResBadge: 'Foundation & Boarding', defResTitle: 'Senior Secondary & Boarding Schools' },
              { id: '12', label: 'Stage 2: Class 12 & Diploma', defResBadge: 'Undergraduate Admissions', defResTitle: 'B.Tech, B.E. & BBA Programmes' },
              { id: 'grad', label: 'Stage 3: MBA & PGDM', defResBadge: 'Postgraduate Management', defResTitle: 'MBA & PGDM B-Schools' },
              { id: 'bs', label: 'Stage 4: Boarding Schools', defResBadge: 'Residential Schools', defResTitle: 'All-India Boarding Campuses' },
            ].map((st) => {
              const card = eligCards[st.id] || {};
              const res = eligResults[st.id] || {};
              return (
                <div key={st.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-800">{st.label}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      value={card.badge || ''}
                      onChange={(e) => updateSiteKey('eligibility_cards', { ...eligCards, [st.id]: { ...card, badge: e.target.value } })}
                      placeholder="Card Pill Badge"
                      className="border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                    />
                    <input
                      value={card.title || ''}
                      onChange={(e) => updateSiteKey('eligibility_cards', { ...eligCards, [st.id]: { ...card, title: e.target.value } })}
                      placeholder="Card Title"
                      className="border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                    />
                  </div>
                  <input
                    value={card.desc || ''}
                    onChange={(e) => updateSiteKey('eligibility_cards', { ...eligCards, [st.id]: { ...card, desc: e.target.value } })}
                    placeholder="Card Description"
                    className="w-full border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      value={res.badge || ''}
                      onChange={(e) => updateSiteKey('eligibility_results', { ...eligResults, [st.id]: { ...res, badge: e.target.value } })}
                      placeholder={`Result Badge (${st.defResBadge})`}
                      className="border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                    />
                    <input
                      value={res.title || ''}
                      onChange={(e) => updateSiteKey('eligibility_results', { ...eligResults, [st.id]: { ...res, title: e.target.value } })}
                      placeholder={`Result Title (${st.defResTitle})`}
                      className="border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                    />
                  </div>
                  <input
                    value={res.desc || ''}
                    onChange={(e) => updateSiteKey('eligibility_results', { ...eligResults, [st.id]: { ...res, desc: e.target.value } })}
                    placeholder="Result Summary Description"
                    className="w-full border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Homepage Editorial Story */}
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Homepage Editorial Story (&ldquo;Welcome to AdmissionQuest.com — Where Education Choices Get Clear&rdquo;)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <input
              value={ed.badge || ''}
              onChange={(e) => updateEditorial({ badge: e.target.value })}
              placeholder="Badge (AdmissionQuest.com)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ed.welcome_heading || ''}
              onChange={(e) => updateEditorial({ welcome_heading: e.target.value })}
              placeholder="Welcome Heading"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={ed.welcome_p1 || ''}
              onChange={(e) => updateEditorial({ welcome_p1: e.target.value })}
              placeholder="Welcome Paragraph 1"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={ed.welcome_p2 || ''}
              onChange={(e) => updateEditorial({ welcome_p2: e.target.value })}
              placeholder="Welcome Paragraph 2"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ed.trust_heading || ''}
              onChange={(e) => updateEditorial({ trust_heading: e.target.value })}
              placeholder="Trust Heading (Why Parents and Students Trust AdmissionQuest)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ed.trust_sub || ''}
              onChange={(e) => updateEditorial({ trust_sub: e.target.value })}
              placeholder="Trust Subtitle"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ed.how_heading || ''}
              onChange={(e) => updateEditorial({ how_heading: e.target.value })}
              placeholder="How It Works Heading"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ed.gain_heading || ''}
              onChange={(e) => updateEditorial({ gain_heading: e.target.value })}
              placeholder="What You Gain Heading"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ed.closing_heading || ''}
              onChange={(e) => updateEditorial({ closing_heading: e.target.value })}
              placeholder="Closing Heading (Education Decisions Should Feel Empowering)"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ed.closing_p1 || ''}
              onChange={(e) => updateEditorial({ closing_p1: e.target.value })}
              placeholder="Closing Paragraph"
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Homepage Sections — Toggle Visibility &amp; Drag to Reorder
          </h3>
          <p className="text-[11px] text-slate-500">
            Jump-to bar, Search box, Button labels/links, and Institution Card data remain locked for consistency.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setCms({
              ...cms,
              site_config: {
                ...siteConfig,
                section_order: AQ_SECTION_META.map((s) => s.id),
                section_flags: {},
              },
            })
          }
          className="text-xs text-rose-600 hover:underline cursor-pointer"
        >
          Reset Section Order &amp; Visibility
        </button>
      </div>
      <div className="space-y-2">
        {sectionOrder.map((secId, idx) => {
          const meta = AQ_SECTION_META.find((m) => m.id === secId);
          if (!meta) return null;
          const flag = sectionFlags[secId] || { enabled: true };
          return (
            <div
              key={secId}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) moveSection(dragIdx, idx);
                setDragIdx(null);
              }}
              className="p-3 rounded-lg bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <span className="cursor-grab text-slate-400 font-bold">⠿</span>
                <span className="text-xs font-bold text-slate-800">{idx + 1}. {meta.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => moveSection(idx, idx - 1)} className="px-2 py-0.5 rounded border text-xs cursor-pointer">↑</button>
                <button type="button" onClick={() => moveSection(idx, idx + 1)} className="px-2 py-0.5 rounded border text-xs cursor-pointer">↓</button>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flag.enabled !== false}
                    onChange={(e) => updateSection(secId, { enabled: e.target.checked })}
                  />
                  {flag.enabled !== false ? 'Visible' : 'Hidden'}
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
