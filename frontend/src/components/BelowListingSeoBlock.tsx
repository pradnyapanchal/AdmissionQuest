'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { BUNDLED_CORE_SEO, findBundledLocationSEO, findBundledSEOBySlug, sanitizeSeoRecord } from '@/lib/seo';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import {
  AQCategory,
  AQGuideSection,
  getAdmissionQuestBottomGuide,
  getAdmissionQuestFaqs,
  getAdmissionQuestGuideIntro,
  getAdmissionQuestGuideSections,
  getSharedUniversalFaqs,
} from '@/lib/admissionquestTemplates';
import { LandingSectionsRenderer } from './LandingSectionsRenderer';

export const BelowListingSeoBlock: React.FC<{
  pageKey: string;
  state?: string;
  city?: string;
  course?: string;
  board?: string;
  exam?: string;
  landingSlug?: string;
  initialSeo?: any;
}> = ({
  pageKey,
  state = '',
  city = '',
  course = '',
  board = '',
  exam = '',
  landingSlug = '',
  initialSeo = null,
}) => {
  const [seo, setSeo] = useState<any>(initialSeo);
  const [liveStats, setLiveStats] = useState<any>(null);
  const [guideCfg, setGuideCfg] = useState<any>(null);
  const [seoExpanded, setSeoExpanded] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    const cat =
      pageKey === 'boarding_school'
        ? 'boarding_school'
        : pageKey === 'management'
          ? 'management'
          : pageKey === 'engineering'
            ? 'engineering'
            : 'colleges';

    const bundledFallback = sanitizeSeoRecord(
      initialSeo ||
        (landingSlug ? findBundledSEOBySlug(landingSlug) : null) ||
        findBundledLocationSEO({
          mode: pageKey === 'boarding_school' ? 'boarding_school' : 'colleges',
          section: pageKey === 'boarding_school' || pageKey === 'colleges' ? '' : pageKey,
          state,
          city,
        }) ||
        BUNDLED_CORE_SEO[pageKey] ||
        null
    );
    if (bundledFallback) {
      setSeo(bundledFallback);
    }

    api
      .get('/sections/seo-pages/resolve/', {
        params: {
          page_key: pageKey,
          ...(landingSlug ? { slug: landingSlug } : {}),
          ...(state ? { state } : {}),
          ...(city ? { city } : {}),
          _t: Date.now(),
        },
      })
      .then((res) => {
        if (res.data?.page) {
          const clean = sanitizeSeoRecord(res.data.page);
          setSeo({
            ...(bundledFallback || {}),
            ...clean,
            seo_title: clean.seo_title || bundledFallback?.seo_title,
            seo_description: clean.seo_description || bundledFallback?.seo_description,
            focus_keyword: clean.focus_keyword || bundledFallback?.focus_keyword,
          });
        } else if (bundledFallback) {
          setSeo(bundledFallback);
        }
      })
      .catch(() => {
        if (bundledFallback) setSeo(bundledFallback);
      });

    api
      .get('/sections/listing-guide-config/', { params: { _t: Date.now() } })
      .then((res) => {
        if (res.data && typeof res.data === 'object') {
          setGuideCfg(res.data);
          if (typeof res.data.default_expanded === 'boolean') {
            setSeoExpanded(res.data.default_expanded);
          }
        }
      })
      .catch(() => {});

    api
      .get('/sections/listing-stats/', {
        params: {
          category: cat,
          ...(state ? { state } : {}),
          ...(city ? { city } : {}),
          _t: Date.now(),
        },
      })
      .then((res) => setLiveStats(res.data))
      .catch(() => setLiveStats(null));
  }, [pageKey, state, city, landingSlug, initialSeo]);

  const baseName =
    pageKey === 'boarding_school'
      ? `${board ? `${board} ` : ''}Boarding Schools`
      : pageKey === 'management'
        ? `${course ? `${course} ` : ''}Management & MBA Colleges`
        : pageKey === 'engineering'
          ? `${course ? `${course} ` : ''}Engineering Colleges`
          : `${course ? `${course} ` : ''}Colleges & Universities`;
  const locLabel = [city, state].filter(Boolean).join(', ') || 'India';
  const catTitle = `${baseName}${exam ? ` Accepting ${exam}` : ''} in ${locLabel}`;

  const totalCount = liveStats?.total ?? seo?.institution_count ?? 0;
  const top10: any[] = liveStats?.top_10 || [];
  const ownershipCounts: any[] = liveStats?.ownership_counts || [];

  if (!seo && !liveStats) return null;

  if (Array.isArray(seo?.resolvedSections) && seo.resolvedSections.length > 0) {
    const cmsFaqs =
      Array.isArray(seo?.resolvedFaqs) && seo.resolvedFaqs.length > 0
        ? seo.resolvedFaqs
        : Array.isArray(seo?.resolved_faqs)
          ? seo.resolved_faqs
          : [];
    return (
      <section className="mx-auto mt-10 max-w-7xl px-4 pb-12 sm:px-6">
        <LandingSectionsRenderer sections={seo.resolvedSections} faqs={cmsFaqs} />
      </section>
    );
  }

  const aqCategory: AQCategory =
    pageKey === 'boarding_school'
      ? 'boarding'
      : pageKey === 'management'
        ? 'management'
        : pageKey === 'engineering'
          ? 'engineering'
          : 'all';

  const defaultCategoryIntro = getAdmissionQuestGuideIntro(aqCategory, locLabel);

  const activeCatCfg = guideCfg?.categories?.[aqCategory] || {};
  const helplinePhone =
    activeCatCfg?.contact_phone ||
    guideCfg?.contact_phone ||
    (aqCategory === 'boarding'
      ? '+91 98100 22001'
      : aqCategory === 'engineering'
        ? '+91 98100 22002'
        : aqCategory === 'management'
          ? '+91 98100 22003'
          : '+91 98100 22000');

  const ownershipSummary =
    ownershipCounts.length > 0
      ? ownershipCounts.map((o: any) => `${o.label}: ${o.count.toLocaleString('en-IN')}`).join(' · ')
      : 'Private & Government Verified Campuses';

  const replaceLoc = (s?: string) =>
    String(s || '')
      .replace(/\{location\}/gi, locLabel)
      .replace(/\{place\}/gi, locLabel)
      .replace(/\{city\}/gi, city || locLabel)
      .replace(/\{state\}/gi, state || locLabel)
      .replace(/\{count\}/gi, totalCount.toLocaleString('en-IN'))
      .replace(/\{ownership\}/gi, ownershipSummary)
      .replace(/\{phone\}/gi, helplinePhone);

  const customBottomSections = guideCfg?.categories?.[aqCategory]?.bottom_sections;
  const guideSections: AQGuideSection[] =
    Array.isArray(customBottomSections) && customBottomSections.length > 0
      ? customBottomSections.map((cs: any) => ({
          title: replaceLoc(cs.title),
          intro: cs.intro ? replaceLoc(cs.intro) : undefined,
          paragraphs: Array.isArray(cs.paragraphs) ? cs.paragraphs.map((p: string) => replaceLoc(p)).filter(Boolean) : undefined,
          bullets: Array.isArray(cs.bullets)
            ? cs.bullets.map((b: any) => ({
                label: b.label ? replaceLoc(b.label) : undefined,
                text: replaceLoc(b.text),
              }))
            : undefined,
        }))
      : (getAdmissionQuestBottomGuide(aqCategory, locLabel, helplinePhone)?.sections || getAdmissionQuestGuideSections(aqCategory, locLabel, helplinePhone));

  const guideAlign =
    guideCfg?.alignment === 'center'
      ? 'text-center'
      : guideCfg?.alignment === 'justify'
        ? 'text-justify'
        : 'text-left';
  const guideSpace =
    guideCfg?.spacing === 'compact'
      ? 'space-y-3'
      : guideCfg?.spacing === 'relaxed'
        ? 'space-y-7'
        : 'space-y-5';
  const pointerStyle: 'disc' | 'arrow' | 'check' | 'number' | 'none' =
    guideCfg?.pointer_style || 'disc';
  const guideCardSurface =
    guideCfg?.card_theme === 'white'
      ? 'bg-white border-[#cbd5e1]'
      : guideCfg?.card_theme === 'navy'
        ? 'bg-gradient-to-br from-[#eef4ff] via-[#f8fbff] to-[#e6f0ff] border-[#93c5fd]'
        : 'bg-white/95 border-[#bfdbfe]';

  const sections = [
    ...guideSections.map((g) => ({
      title: g.title,
      intro: g.intro,
      paragraphs: g.paragraphs,
      bullets: g.bullets,
      body: '',
    })),
    ...(seo?.overview_text ? [{ title: 'Overview', body: seo.overview_text, intro: undefined, paragraphs: undefined, bullets: undefined }] : []),
    ...(seo?.bottom_text ? [{ title: 'Key Takeaways', body: seo.bottom_text, intro: undefined, paragraphs: undefined, bullets: undefined }] : []),
  ];

  const rawCategoryFaqs =
    guideCfg?.faq_mode === 'shared' && Array.isArray(guideCfg?.shared_faqs) && guideCfg.shared_faqs.length > 0
      ? guideCfg.shared_faqs
      : Array.isArray(activeCatCfg?.faqs) && activeCatCfg.faqs.length > 0
        ? activeCatCfg.faqs
        : Array.isArray(seo?.resolved_faqs) && seo.resolved_faqs.length > 0
          ? seo.resolved_faqs
          : Array.isArray(seo?.custom_faqs) && seo.custom_faqs.length > 0
            ? seo.custom_faqs
            : getAdmissionQuestFaqs(aqCategory, locLabel, totalCount, helplinePhone);

  const includeShared = guideCfg?.include_shared_faqs !== false;
  const rawSharedFaqs = includeShared
    ? Array.isArray(guideCfg?.global_shared_faqs) && guideCfg.global_shared_faqs.length > 0
      ? guideCfg.global_shared_faqs
      : getSharedUniversalFaqs(locLabel, totalCount, helplinePhone)
    : [];

  const faqs = [...rawCategoryFaqs, ...rawSharedFaqs].map((f: any) => ({
    question: replaceLoc(f.question),
    answer: replaceLoc(f.answer),
  }));

  const customHighlights: { label: string; value: string }[] = Array.isArray(activeCatCfg?.key_highlights)
    ? activeCatCfg.key_highlights.map((h: any) => ({
        label: replaceLoc(h.label),
        value: replaceLoc(h.value),
      }))
    : [];

  const highlightCards =
    customHighlights.length > 0
      ? customHighlights
      : [
          {
            label: `Total Listed in ${locLabel}`,
            value: `${totalCount.toLocaleString('en-IN')}+ verified institutions`,
          },
          ...(ownershipCounts.length > 0
            ? [{ label: 'Ownership Breakdown', value: ownershipSummary }]
            : []),
          {
            label: 'Admissions Process',
            value: 'Registration → Assessment / Exam → Counselling → Verification',
          },
          {
            label: 'Admissions Helpline',
            value: `${helplinePhone} (Free Counselling)`,
          },
        ];

  const topLimit = Math.min(15, Math.max(1, Number(activeCatCfg?.top_limit || 10)));
  const topRows = top10.slice(0, topLimit);
  const highlightsHeading = activeCatCfg?.key_highlights_title
    ? replaceLoc(activeCatCfg.key_highlights_title)
    : `${catTitle}: Key Highlights`;
  const topHeading = activeCatCfg?.top_institutions_title
    ? replaceLoc(activeCatCfg.top_institutions_title)
    : `Top ${Math.min(topLimit, topRows.length)} ${catTitle}`;
  const faqHeading = activeCatCfg?.faq_section_title
    ? replaceLoc(activeCatCfg.faq_section_title)
    : `${catTitle} — Frequently Asked Questions (FAQs)`;

  return (
    <section className="w-full px-3 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-6 text-[#0f2344]">
      <div className="w-full bg-gradient-to-br from-[#eef4fd] via-[#f6faff] to-[#eaf2ff] border border-[#c2d6f0] rounded-2xl p-4 sm:p-7 lg:p-8 space-y-6 shadow-md">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#bfdbfe] text-xs font-extrabold uppercase tracking-wider text-[#1d4ed8]">
              2027-28 Verified Directory Insights
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#0b1e4d] text-white text-xs font-bold">
              Helpline: {helplinePhone}
            </span>
          </div>
          <h2
            className="text-xl sm:text-2xl lg:text-[28px] font-extrabold text-[#0c1e3d] leading-snug"
            style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
          >
            {seo?.h1 || `${catTitle} — Complete Guide, Fees & Rankings`}
          </h2>
          <p className="text-[14.5px] sm:text-[16px] leading-relaxed text-[#2c4466] m-0">
            {seo?.intro_paragraph || seo?.seo_description || defaultCategoryIntro}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="font-bold text-xs sm:text-[13px] text-[#0b1e4d] mr-1">Affiliated Directories:</span>
            {[
              { label: 'CBSE State', href: '/affiliated/cbse/state' },
              { label: 'CBSE City', href: '/affiliated/cbse/city' },
              { label: 'ICSE State', href: '/affiliated/icse/state' },
              { label: 'ICSE City', href: '/affiliated/icse/city' },
              { label: 'IB State', href: '/affiliated/ib/state' },
              { label: 'IB City', href: '/affiliated/ib/city' },
              { label: 'IGCSE State', href: '/affiliated/igcse/state' },
              { label: 'IGCSE City', href: '/affiliated/igcse/city' },
              { label: 'State Board (State)', href: '/affiliated/state-board/state' },
              { label: 'State Board (City)', href: '/affiliated/state-board/city' },
            ].map((af) => (
              <Link
                key={af.href}
                href={af.href}
                className="px-2.5 py-1 rounded-full bg-white border border-[#cbd5e1] text-[11.5px] sm:text-xs font-semibold text-[#0b1e4d] hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition no-underline"
              >
                {af.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Attractive Responsive Key Highlights Cards */}
        <div className="space-y-3">
          <h3 className="text-base sm:text-lg font-extrabold text-[#0b1e4d]">{highlightsHeading}</h3>
          <div
            className={`grid gap-3.5 ${
              highlightCards.length === 1
                ? 'grid-cols-1'
                : highlightCards.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : highlightCards.length === 3
                    ? 'grid-cols-1 md:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {highlightCards.map((hl, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white border border-[#c7daf6] border-l-4 border-l-[#1d4ed8] p-3.5 sm:p-4 shadow-xs flex flex-col justify-between gap-1.5"
              >
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1d4ed8]">
                  {hl.label}
                </span>
                <p className="text-[14px] sm:text-[15px] font-semibold text-[#0c1e3d] m-0 leading-snug">
                  {hl.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Top Filtered Institutions (Desktop Table + Mobile Cards) */}
        {topRows.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="text-base sm:text-lg font-extrabold text-[#0b1e4d]">{topHeading}</h3>

            {/* Mobile Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:hidden">
              {topRows.map((inst, idx) => (
                <Link
                  key={inst.slug}
                  href={getInstitutionProfilePath({ kind: pageKey === 'boarding_school' ? 'boarding_school' : 'college', sections: (inst as any).sections, slug: inst.slug }, pageKey === 'management' ? 'management' : pageKey === 'engineering' ? 'engineering' : undefined)}
                  className="rounded-xl bg-white border border-[#c7daf6] p-3.5 flex flex-col gap-1.5 no-underline hover:border-[#1d4ed8] transition shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1d4ed8]">#{idx + 1}</span>
                    <span className="text-xs font-bold text-[#0f766e]">{inst.fee}</span>
                  </div>
                  <h4 className="text-[15px] font-bold text-[#0c1e3d] m-0 leading-snug">{inst.name}</h4>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#3b5478]">
                    <span>{[inst.city, inst.state].filter(Boolean).join(', ')}</span>
                    <span className="font-semibold text-[#1d4ed8]">
                      {Number(inst.rating || 0) > 0 ? `${Number(inst.rating).toFixed(1)} ★` : 'Verified'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto border border-[#bdd2f0] border-l-[4px] border-l-[#1d4ed8] rounded-xl bg-white shadow-xs">
              <table className="w-full text-left text-[13.5px] border-collapse">
                <thead className="bg-gradient-to-r from-[#0d2244] via-[#153466] to-[#0d2244] text-white uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">Rank</th>
                    <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">Institution Name</th>
                    <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">City, State</th>
                    <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">Package / Fee</th>
                    <th className="px-4 py-3 font-bold text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbeafe]">
                  {topRows.map((inst, idx) => (
                    <tr key={inst.slug} className={idx % 2 === 0 ? 'bg-white hover:bg-[#f4f8ff]' : 'bg-[#f8fbff] hover:bg-[#eef4ff]'}>
                      <td className="px-4 py-3 font-extrabold text-[#1d4ed8] border-r border-[#e2ecfb]">#{idx + 1}</td>
                      <td className="px-4 py-3 font-bold border-r border-[#e2ecfb]">
                        <Link
                          href={getInstitutionProfilePath({ kind: pageKey === 'boarding_school' ? 'boarding_school' : 'college', sections: (inst as any).sections, slug: inst.slug }, pageKey === 'management' ? 'management' : pageKey === 'engineering' ? 'engineering' : undefined)}
                          className="text-[#0c1e3d] hover:text-[#1d4ed8] hover:underline"
                        >
                          {inst.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-[#3b5478] border-r border-[#e2ecfb]">{[inst.city, inst.state].filter(Boolean).join(', ')}</td>
                      <td className="px-4 py-3 font-semibold text-[#0f766e] border-r border-[#e2ecfb]">{inst.fee}</td>
                      <td className="px-4 py-3 text-right font-bold text-[#1d4ed8]">{Number(inst.rating || 0) > 0 ? `${Number(inst.rating).toFixed(1)} ★` : 'Verified'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Attractive Responsive FAQs */}
        <div className="space-y-3 border-t border-[#c2d6f0] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-extrabold text-[#0b1e4d] m-0">{faqHeading}</h3>
            <span className="text-xs font-semibold text-[#1d4ed8]">
              {faqs.length} Answered Questions
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
            {faqs.map((faq: any, idx: number) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className={`bg-white border rounded-xl p-4 shadow-xs transition ${
                    isOpen ? 'border-[#1d4ed8]' : 'border-[#c7daf6]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx((prev) => (prev === idx ? null : idx))}
                    className="w-full text-left text-[14.5px] sm:text-[15.5px] font-bold text-[#0c1e3d] cursor-pointer flex items-start justify-between gap-3 bg-transparent border-0 p-0"
                  >
                    <span>{faq.question}</span>
                    <span
                      className={`shrink-0 w-6 h-6 rounded-full bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center text-xs font-extrabold transition-transform ${
                        isOpen ? 'rotate-45' : ''
                      }`}
                    >
                      +
                    </span>
                  </button>
                  {isOpen && (
                    <p className="text-[14px] sm:text-[15px] text-[#334155] mt-2.5 pt-2.5 border-t border-[#eff6ff] leading-relaxed mb-0">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Author Bio */}
        <div className="border-t border-[#c2d6f0] pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475e7e]">
          <div>
            Published by <strong className="text-[#0c1e3d]">{seo?.author_name || 'AdmissionQuest Editorial Desk'}</strong>
            {seo?.author_role ? ` · ${seo.author_role}` : ' · Verified Education Research Team'}
            {seo?.author_bio ? ` — ${seo.author_bio}` : ''}
          </div>
          <span>Live Database Synced · Editable in Super Admin → Listing Guide Studio</span>
        </div>
      </div>
    </section>
  );
};
