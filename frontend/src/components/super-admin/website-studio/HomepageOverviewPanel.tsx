'use client';

import React from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, LayoutGrid } from 'lucide-react';
import type { StudioGroupId } from './SettingsSidebar';

interface HomepageOverviewPanelProps {
  cms: any;
  onJump: (group: StudioGroupId, fieldId: string) => void;
}

interface OverviewItem {
  num: string;
  title: string;
  where: string;
  whatToFill: string;
  currentValue: string;
  enabled?: boolean;
  group: StudioGroupId;
  fieldId: string;
  accent: string;
}

export const HomepageOverviewPanel: React.FC<HomepageOverviewPanelProps> = ({ cms, onJump }) => {
  const sc = cms?.site_config || {};
  const headings = sc.section_headings || {};
  const flags = sc.section_flags || {};
  const ed = sc.editorial || {};
  const journey = Array.isArray(sc.journey_steps) ? sc.journey_steps : [];

  const isEnabled = (id: string) => flags[id]?.enabled !== false;

  const items: OverviewItem[] = [
    {
      num: '00',
      title: 'Navbar, Logo & Brand Identity',
      where: 'Top Header Bar & Browser Tab',
      whatToFill: 'Site Logo, Favicon, Brand Name, Brand Color, and Tagline.',
      currentValue: `${sc.logo_name || 'AdmissionQuest'} · ${cms?.footer_tagline || 'Verified fees, cutoffs & admissions across India'}`,
      group: 'brand',
      fieldId: 'field-brand-name',
      accent: '#2563eb',
    },
    {
      num: '01',
      title: 'Hero Banner & Main Headline',
      where: 'Top of Homepage (Above the Fold)',
      whatToFill: 'Hero Tag pill, Main Title, Highlighted Word, Subtitle, and Hero Background Image.',
      currentValue: `${cms?.hero_tag || 'Admissions open 2027–28'} — ${cms?.hero_title || 'Choose the campus that shapes your'} ${cms?.hero_title_em || 'future.'}`,
      group: 'text',
      fieldId: 'field-text-hero',
      accent: '#10b981',
    },
    {
      num: '02',
      title: 'Choose Your Path (3 Category Cards)',
      where: 'Homepage Section #2 (Management, Engineering, Boarding)',
      whatToFill: 'Paths Eyebrow, Heading, and the 3 card eyebrows, titles & descriptions.',
      currentValue: `${cms?.paths_heading || 'Three routes. One clear way to compare.'} (${cms?.mgmt_title || 'Management'}, ${cms?.eng_title || 'Engineering'}, ${cms?.bs_title || 'Boarding'})`,
      enabled: isEnabled('paths'),
      group: 'text',
      fieldId: 'field-text-paths',
      accent: '#10b981',
    },
    {
      num: '03',
      title: 'Browse Verified Institutions & Academic Stages',
      where: 'Homepage Section #3 ("Where are you starting from?")',
      whatToFill: 'Browse Eyebrow & Heading, plus stage/eligibility card titles & descriptions.',
      currentValue: `${sc.browse_eyebrow || 'Browse'} — ${sc.browse_heading || 'Explore verified institutions'}`,
      enabled: isEnabled('browse'),
      group: 'text',
      fieldId: 'field-text-counselling',
      accent: '#10b981',
    },
    {
      num: '04',
      title: 'Your Admission Journey (5 Steps)',
      where: 'Homepage Section #4 (Discover → Compare → Shortlist → Apply → Join)',
      whatToFill: 'Each of the 5 step titles, descriptions, and section heading.',
      currentValue:
        journey.length > 0
          ? journey.map((s: any, i: number) => s?.title || `Step ${i + 1}`).join(' → ')
          : 'Discover → Compare → Shortlist → Apply → Join',
      enabled: isEnabled('journey'),
      group: 'text',
      fieldId: 'field-text-headings',
      accent: '#10b981',
    },
    {
      num: '05',
      title: 'Featured, Recommended & Top Rankings / Packages',
      where: 'Homepage Sections #5, #6 & #7 (Spotlight Carousels & Highest Packages)',
      whatToFill: 'Eyebrow, Heading & Subtitle for Featured, Recommended, and Rankings sections.',
      currentValue: `Featured: "${headings.featured?.title || 'Explore into excellence with our featured campuses'}" · Rankings: "${headings.rankings?.title || 'Highest packages'}"`,
      enabled: isEnabled('featured'),
      group: 'text',
      fieldId: 'field-text-headings',
      accent: '#10b981',
    },
    {
      num: '06',
      title: 'Explore by Location & Popular Courses',
      where: 'Homepage Sections #8 & #9 (City/State & Course Grids)',
      whatToFill: 'Section headings AND custom thumbnail images for each city & course card.',
      currentValue: `${Object.keys(cms?.city_images || {}).length} custom city images · ${Object.keys(cms?.course_images || {}).length} custom course images`,
      enabled: isEnabled('locations'),
      group: 'cities_courses',
      fieldId: 'field-cities-images',
      accent: '#ec4899',
    },
    {
      num: '07',
      title: 'Why Parents & Students Trust Us (Live Stats)',
      where: 'Homepage Section #10 ("Clarity you can check.")',
      whatToFill: 'Section heading & optional stat label/count overrides (Listed, Cities, States, Engineering, Management, Boarding).',
      currentValue: headings.why_us?.title || 'Clarity you can check.',
      enabled: isEnabled('why_us'),
      group: 'text',
      fieldId: 'field-text-headings',
      accent: '#10b981',
    },
    {
      num: '08',
      title: 'Budget Search, Entrance Exams, Scholarships & Blogs',
      where: 'Homepage Sections #11–#14',
      whatToFill: 'Eyebrows, headings & descriptions for Budget, Exams, Scholarships (including college filter), and Guides/Blogs.',
      currentValue: `Exams: "${sc.exams_heading || 'Know what you are preparing for.'}" · Scholarships: "${sc.scholarships_heading || 'Colleges offering scholarships'}"`,
      enabled: isEnabled('exams'),
      group: 'text',
      fieldId: 'field-text-counselling',
      accent: '#10b981',
    },
    {
      num: '09',
      title: 'Free Counselling CTA & Photo',
      where: 'Homepage Section #15 ("Your next campus is one conversation away.")',
      whatToFill: 'Counselling Eyebrow, Heading, Description, 3 Checklist Bullets, and Counselling Photo.',
      currentValue: `${cms?.counselling_title || 'Your next campus is one conversation away.'} (${(sc.counselling_bullets || []).length || 3} bullets)`,
      enabled: isEnabled('counselling'),
      group: 'text',
      fieldId: 'field-text-counselling',
      accent: '#10b981',
    },
    {
      num: '10',
      title: 'About, FAQs & Editorial Story',
      where: 'Homepage Sections #16–#17 (Bottom Content & FAQ Accordion)',
      whatToFill: 'About title & description, FAQ heading & display limit, and Editorial story headings/paragraphs.',
      currentValue: `${cms?.about_title || 'Simplifying admissions in India'} · FAQ limit: ${sc.faq_limit ?? 4} · Editorial: ${ed.title || 'Welcome to AdmissionQuest.com'}`,
      enabled: isEnabled('faq'),
      group: 'text',
      fieldId: 'field-text-about',
      accent: '#10b981',
    },
    {
      num: '11',
      title: 'Section Order & Show/Hide Toggles',
      where: 'Controls order and visibility of all 16 homepage sections',
      whatToFill: 'Drag to reorder sections or toggle any section ON / OFF.',
      currentValue: `${(sc.section_order || []).length || 16} sections configured`,
      group: 'order',
      fieldId: 'field-order-list',
      accent: '#14b8a6',
    },
    {
      num: '12',
      title: 'Colors, Fonts & Theme Presets',
      where: 'Global Website Palette (Navbar, Primary, Accent, Page BG, Fonts)',
      whatToFill: 'Theme preset or custom hex colors, heading/body Google fonts, button radius.',
      currentValue: `Preset: ${sc.theme?.preset || 'royal-blue'} · Fonts: ${sc.theme?.headingFont || 'Fraunces'} / ${sc.theme?.bodyFont || 'Plus Jakarta Sans'}`,
      group: 'theme',
      fieldId: 'field-theme-colors',
      accent: '#9333ea',
    },
    {
      num: '13',
      title: 'Footer, Contact Info & Social Links',
      where: 'Bottom Footer Across Entire Website',
      whatToFill: 'Social URLs (FB, IG, LinkedIn, YouTube, X, WhatsApp), Support Email, Phone, Office Address & Copyright.',
      currentValue: `${sc.support_email || 'admissions@admissionquest.in'} · ${sc.support_phone || '+91 98100 00000'}`,
      group: 'social',
      fieldId: 'field-social-footer',
      accent: '#64748b',
    },
    {
      num: '14',
      title: 'Homepage SEO Title & Meta Description',
      where: 'Google Search & Social Share Previews',
      whatToFill: 'Default Homepage Meta Title and Meta Description.',
      currentValue: sc.seo_title || 'AdmissionQuest — Find Top Boarding Schools, Engineering & MBA Colleges in India',
      group: 'seo',
      fieldId: 'field-seo-meta',
      accent: '#ef4444',
    },
  ];

  return (
    <div className="aq-studio-card aq-studio-accent-blue">
      <div className="aq-studio-card-head">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--studio-accent-soft)', color: 'var(--studio-accent)' }}
          >
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold m-0" style={{ color: 'var(--studio-accent)' }}>
              All Homepage Sections — Complete Map
            </h3>
            <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--studio-muted)' }}>
              Every section of your homepage in top-to-bottom order. See what each section shows and click &ldquo;Edit Section&rdquo; to jump straight to its fields.
            </p>
          </div>
        </div>
      </div>

      <div className="aq-studio-card-body">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {items.map((item) => (
            <div
              key={item.num}
              className="aq-studio-subcard flex flex-col justify-between gap-3"
              style={{ padding: '16px' }}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0"
                      style={{ background: `${item.accent}20`, color: item.accent }}
                    >
                      #{item.num}
                    </span>
                    <span className="text-xs font-extrabold truncate" style={{ color: 'var(--studio-text)' }}>
                      {item.title}
                    </span>
                  </div>
                  {typeof item.enabled === 'boolean' && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        item.enabled ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/15 text-slate-400'
                      }`}
                    >
                      {item.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      {item.enabled ? 'Visible' : 'Hidden'}
                    </span>
                  )}
                </div>

                <div className="text-[11px] font-semibold" style={{ color: item.accent }}>
                  📍 {item.where}
                </div>
                <p className="text-[11.5px] m-0 leading-relaxed" style={{ color: 'var(--studio-muted)' }}>
                  <strong style={{ color: 'var(--studio-label)' }}>What to fill:</strong> {item.whatToFill}
                </p>
                <div
                  className="text-[11px] rounded-lg px-2.5 py-1.5 truncate"
                  style={{
                    background: 'var(--studio-input)',
                    border: '1px solid var(--studio-border)',
                    color: 'var(--studio-label)',
                  }}
                  title={item.currentValue}
                >
                  <CheckCircle2 className="w-3 h-3 inline mr-1.5 text-emerald-500" />
                  {item.currentValue}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onJump(item.group, item.fieldId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition"
                  style={{
                    background: `${item.accent}18`,
                    color: item.accent,
                    border: `1px solid ${item.accent}44`,
                  }}
                >
                  <span>Edit Section</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
