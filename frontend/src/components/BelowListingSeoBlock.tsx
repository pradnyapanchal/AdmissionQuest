'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { BUNDLED_CORE_SEO, findBundledLocationSEO, findBundledSEOBySlug, sanitizeSeoRecord } from '@/lib/seo';
import {
  AQCategory,
  AQGuideSection,
  getAdmissionQuestFaqs,
  getAdmissionQuestGuideIntro,
  getAdmissionQuestGuideSections,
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
  const [tblQuery, setTblQuery] = useState('');
  const [tblState, setTblState] = useState('');
  const [tblSort, setTblSort] = useState<'rank' | 'rating' | 'name'>('rank');
  const [seoExpanded, setSeoExpanded] = useState(false);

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

  const helplinePhone =
    aqCategory === 'boarding'
      ? '+91 98100 22001'
      : aqCategory === 'engineering'
        ? '+91 98100 22002'
        : aqCategory === 'management'
          ? '+91 98100 22003'
          : '+91 98100 22000';

  const replaceLoc = (s?: string) =>
    String(s || '')
      .replace(/\{location\}/gi, locLabel)
      .replace(/\{place\}/gi, locLabel);

  const customCatSections = guideCfg?.categories?.[aqCategory]?.sections;
  const guideSections: AQGuideSection[] =
    Array.isArray(customCatSections) && customCatSections.length > 0
      ? customCatSections.map((cs: any) => ({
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
      : getAdmissionQuestGuideSections(aqCategory, locLabel, helplinePhone);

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

  const faqs =
    Array.isArray(seo?.resolved_faqs) && seo.resolved_faqs.length > 0
      ? seo.resolved_faqs
      : Array.isArray(seo?.custom_faqs) && seo.custom_faqs.length > 0
        ? seo.custom_faqs
        : getAdmissionQuestFaqs(aqCategory, locLabel, totalCount);

  return (
    <section className="w-full px-4 sm:px-6 lg:px-10 py-8 space-y-6 text-[#0f2344]">
      {/* Intro & Live Key Highlights Table (Full Width, Soft Ice-Blue Theme Matching Website) */}
      <div className="w-full bg-[#eaf1fb] border border-[#c2d6f0] rounded-2xl p-6 sm:p-8 space-y-5 shadow-md">
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0c1e3d]">
            {seo?.h1 || `${catTitle} — Complete Guide, Fees & Rankings`}
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[#2c4466]">
            {seo?.intro_paragraph || seo?.seo_description || defaultCategoryIntro}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            <span className="font-bold text-xs text-[#0b1e4d] mr-1">Affiliated Directories:</span>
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
                className="px-2.5 py-0.5 rounded-full bg-white border border-[#cbd5e1] text-[11px] font-semibold text-[#0b1e4d] hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition no-underline"
              >
                {af.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Key Highlights Summary Table */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#1d4ed8]">{catTitle}: Key Highlights</h3>
          <div className="overflow-x-auto border border-[#bdd2f0] border-l-[3px] border-l-[#2563eb] rounded-xl bg-[#eef5ff] shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-gradient-to-r from-[#0d2244] via-[#153466] to-[#0d2244] text-white uppercase text-[10.5px] tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">Category</th>
                  <th className="px-4 py-3 font-bold">Live Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#bdd2f0]">
                <tr className="bg-[#eef5ff]">
                  <td className="px-4 py-2.5 font-semibold text-[#0c1e3d] border-r border-[#bdd2f0]">Total Listed Institutions</td>
                  <td className="px-4 py-2.5 text-[#2c4466]">{totalCount.toLocaleString('en-IN')}+ verified institutions</td>
                </tr>
                {ownershipCounts.length > 0 && (
                  <tr className="bg-[#e5effd]">
                    <td className="px-4 py-2.5 font-semibold text-[#0c1e3d] border-r border-[#bdd2f0]">Ownership Breakdown</td>
                    <td className="px-4 py-2.5 text-[#2c4466]">
                      {ownershipCounts.map((o: any) => `${o.label}: ${o.count.toLocaleString('en-IN')}`).join(' · ')}
                    </td>
                  </tr>
                )}
                <tr className="bg-[#eef5ff]">
                  <td className="px-4 py-2.5 font-semibold text-[#0c1e3d] border-r border-[#bdd2f0]">Admission Process</td>
                  <td className="px-4 py-2.5 text-[#2c4466]">Registration → Entrance Exam / Assessment → Counselling → Document Verification</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Dynamic Top 10 Table */}
        {top10.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-bold text-[#1d4ed8]">Top {Math.min(10, top10.length)} {catTitle}</h3>
            <div className="overflow-x-auto border border-[#bdd2f0] border-l-[3px] border-l-[#2563eb] rounded-xl bg-[#eef5ff] shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-gradient-to-r from-[#0d2244] via-[#153466] to-[#0d2244] text-white uppercase text-[10.5px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">Rank</th>
                    <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">Institution Name</th>
                    <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">City, State</th>
                    <th className="px-4 py-3 font-bold border-r border-[#2a4f8a]/60">Package / Fee</th>
                    <th className="px-4 py-3 font-bold text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#bdd2f0]">
                  {top10.map((inst, idx) => (
                    <tr key={inst.slug} className={idx % 2 === 0 ? 'bg-[#eef5ff] hover:bg-[#e1ecfc]' : 'bg-[#e5effd] hover:bg-[#dce9fb]'}>
                      <td className="px-4 py-2.5 font-bold text-[#1d4ed8] border-r border-[#bdd2f0]">#{idx + 1}</td>
                      <td className="px-4 py-2.5 font-semibold border-r border-[#bdd2f0]">
                        <Link
                          href={pageKey === 'boarding_school' ? `/boarding-school/${inst.slug}` : `/college/${inst.slug}`}
                          className="text-[#0c1e3d] hover:text-[#1d4ed8] hover:underline"
                        >
                          {inst.name}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-[#3b5478] border-r border-[#bdd2f0]">{[inst.city, inst.state].filter(Boolean).join(', ')}</td>
                      <td className="px-4 py-2.5 font-medium text-[#0f766e] border-r border-[#bdd2f0]">{inst.fee}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#1d4ed8]">{Number(inst.rating || 0) > 0 ? `${Number(inst.rating).toFixed(1)} ★` : 'No reviews yet'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Interactive Filterable Table */}
        {top10.length > 0 && (() => {
          const stateOpts = Array.from(new Set(top10.map((x) => x.state).filter(Boolean))) as string[];
          const filteredRows = top10
            .filter((x) => {
              if (tblQuery.trim()) {
                const q = tblQuery.toLowerCase();
                if (!`${x.name || ''} ${x.city || ''} ${x.state || ''}`.toLowerCase().includes(q)) return false;
              }
              if (tblState && x.state !== tblState) return false;
              return true;
            })
            .sort((a, b) => {
              if (tblSort === 'rating') return Number(b.rating || 0) - Number(a.rating || 0);
              if (tblSort === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
              return 0;
            });

          return (
            <div className="space-y-3 pt-3 border-t border-[#c2d6f0]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#1d4ed8]">Filterable {catTitle} Table ({filteredRows.length})</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={tblQuery}
                  onChange={(e) => setTblQuery(e.target.value)}
                  placeholder="Filter by institution, city, or state..."
                  className="px-3 py-2 rounded-xl border border-[#bdd2f0] bg-white text-xs text-slate-800"
                />
                <select value={tblState} onChange={(e) => setTblState(e.target.value)} className="px-3 py-2 rounded-xl border border-[#bdd2f0] bg-white text-xs text-slate-800">
                  <option value="">All States</option>
                  {stateOpts.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
                <select value={tblSort} onChange={(e) => setTblSort(e.target.value as any)} className="px-3 py-2 rounded-xl border border-[#bdd2f0] bg-white text-xs text-slate-800">
                  <option value="rank">Sort: Default Rank</option>
                  <option value="rating">Sort: Highest Rating</option>
                  <option value="name">Sort: Name (A–Z)</option>
                </select>
              </div>
              <div className="overflow-x-auto border border-[#bdd2f0] border-l-[3px] border-l-[#2563eb] rounded-xl bg-[#eef5ff] shadow-xs">
                <table className="w-full min-w-[560px] text-left text-xs border-collapse">
                  <thead className="bg-gradient-to-r from-[#0d2244] via-[#153466] to-[#0d2244] text-white uppercase text-[10.5px] tracking-wider">
                    <tr>
                      <th className="px-4 py-2.5 font-bold border-r border-[#2a4f8a]/60">Institution</th>
                      <th className="px-4 py-2.5 font-bold border-r border-[#2a4f8a]/60">City, State</th>
                      <th className="px-4 py-2.5 font-bold border-r border-[#2a4f8a]/60">Fee / Package</th>
                      <th className="px-4 py-2.5 font-bold text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#bdd2f0]">
                    {filteredRows.length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-5 text-center text-[#3b5478]">No institutions match your table filter.</td></tr>
                    ) : filteredRows.map((inst, idx) => (
                      <tr key={inst.slug} className={idx % 2 === 0 ? 'bg-[#eef5ff] hover:bg-[#e1ecfc]' : 'bg-[#e5effd] hover:bg-[#dce9fb]'}>
                        <td className="px-4 py-2.5 font-semibold border-r border-[#bdd2f0]">
                          <Link href={pageKey === 'boarding_school' ? `/boarding-school/${inst.slug}` : `/college/${inst.slug}`} className="text-[#0c1e3d] hover:text-[#1d4ed8] hover:underline">
                            {inst.name}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 text-[#3b5478] border-r border-[#bdd2f0]">{[inst.city, inst.state].filter(Boolean).join(', ')}</td>
                        <td className="px-4 py-2.5 font-medium text-[#0f766e] border-r border-[#bdd2f0]">{inst.fee}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-[#1d4ed8]">{Number(inst.rating || 0) > 0 ? `${Number(inst.rating).toFixed(1)} ★` : 'No reviews yet'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* Editorial Guide Card (ProEduServ-inspired Full-Width Card in AdmissionQuest Navy/Royal-Blue Theme, Super-Admin Controlled) */}
        <div
          id="aq-listing-guide"
          className={`w-full rounded-2xl border shadow-[0_14px_38px_-16px_rgba(11,30,77,0.18)] overflow-hidden ${guideCardSurface}`}
        >
          {/* Card Top Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 sm:px-8 py-3.5 bg-gradient-to-r from-[#eff6ff] via-[#f8fbff] to-[#ecfeff] border-b border-[#dbeafe]">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#dbeafe]/80 border border-[#93c5fd] text-[11px] font-extrabold uppercase tracking-wider text-[#1d4ed8]">
              {aqCategory === 'boarding'
                ? 'BOARDING SCHOOLS GUIDE'
                : aqCategory === 'engineering'
                  ? 'ENGINEERING COLLEGES GUIDE'
                  : aqCategory === 'management'
                    ? 'MANAGEMENT COLLEGES GUIDE'
                    : 'INSTITUTIONS GUIDE'}{' '}
              • {locLabel.toUpperCase()}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${helplinePhone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#0f2b66] to-[#1d4ed8] text-white text-xs font-bold shadow-xs hover:brightness-110 transition no-underline"
              >
                <span>📞 Helpline: {helplinePhone}</span>
              </a>
              <button
                type="button"
                onClick={() => setSeoExpanded((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#cbd5e1] text-xs font-bold text-[#0b2249] hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition cursor-pointer"
              >
                {seoExpanded ? 'Show Less ⌃' : 'Read More ⌄'}
              </button>
            </div>
          </div>

          {/* Card Body */}
          <div className={`px-5 sm:px-8 py-6 ${guideAlign}`}>
            <div className={`relative transition-all ${guideSpace} ${seoExpanded ? '' : 'max-h-[210px] overflow-hidden'}`}>
              {sections.map((sec, sIdx) => (
                <div key={`${sec.title}-${sIdx}`} className="space-y-2">
                  {sIdx === 0 ? (
                    <h2
                      className="text-xl sm:text-2xl font-bold text-[#0b2249] m-0"
                      style={{ fontFamily: "'Fraunces', Georgia, serif" }}
                    >
                      {sec.title}
                    </h2>
                  ) : (
                    <h3 className="text-base sm:text-[17px] font-bold text-[#1d4ed8] m-0">
                      {sec.title}
                    </h3>
                  )}
                  {sec.intro && (
                    <p className="text-sm leading-relaxed text-[#2c4466] m-0">{sec.intro}</p>
                  )}
                  {sec.paragraphs?.map((p, idx) => (
                    <p key={idx} className="text-sm leading-relaxed text-[#2c4466] m-0">
                      {p}
                    </p>
                  ))}
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul
                      className={`m-0 space-y-1.5 text-sm leading-relaxed text-[#2c4466] ${
                        pointerStyle === 'disc'
                          ? 'list-disc pl-5'
                          : pointerStyle === 'number'
                            ? 'list-decimal pl-5'
                            : 'list-none pl-0'
                      }`}
                    >
                      {sec.bullets.map((b, idx) => (
                        <li key={idx} className={pointerStyle === 'arrow' || pointerStyle === 'check' ? 'flex items-start gap-2' : ''}>
                          {pointerStyle === 'arrow' && (
                            <span className="text-[#1d4ed8] font-bold shrink-0">→</span>
                          )}
                          {pointerStyle === 'check' && (
                            <span className="text-[#0d9488] font-bold shrink-0">✓</span>
                          )}
                          <span>
                            {b.label ? (
                              <>
                                <strong className="text-[#0c1e3d]">{b.label}:</strong> {b.text}
                              </>
                            ) : (
                              b.text
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {sec.body && (
                    /<[a-z][\s\S]*>/i.test(sec.body) ? (
                      <div className="text-sm leading-relaxed text-[#2c4466] prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: sec.body }} />
                    ) : (
                      <p className="text-sm leading-relaxed text-[#2c4466] whitespace-pre-line m-0">{sec.body}</p>
                    )
                  )}
                </div>
              ))}
              {!seoExpanded && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
              )}
            </div>
          </div>

          {/* Card Bottom Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-8 py-3 bg-[#f8fbff] border-t border-[#dbeafe] text-xs">
            <button
              type="button"
              onClick={() => setSeoExpanded((v) => !v)}
              className="inline-flex items-center gap-1 font-bold text-[#1d4ed8] hover:text-[#0b2249] transition cursor-pointer"
            >
              {seoExpanded ? 'Collapse Complete Guide ⌃' : 'Expand Complete Guide ⌄'}
            </button>
            <a
              href={`tel:${helplinePhone.replace(/\s+/g, '')}`}
              className="font-bold text-[#0b2249] hover:text-[#1d4ed8] no-underline"
            >
              📞 Admission Desk: {helplinePhone}
            </a>
          </div>
        </div>

        {/* FAQs */}
        <div className="space-y-2.5 border-t border-[#c2d6f0] pt-4">
          <h3 className="text-sm font-bold text-[#1d4ed8]">{catTitle} (FAQs)</h3>
          <div className="space-y-2">
            {faqs.map((faq: any, idx: number) => (
              <details key={idx} className="bg-[#f3f7fe] border border-[#c2d6f0] rounded-xl p-3">
                <summary className="text-xs font-semibold text-[#0c1e3d] cursor-pointer">{faq.question}</summary>
                <p className="text-xs text-[#3b5478] mt-2 leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>

        {/* Author Bio */}
        <div className="border-t border-[#c2d6f0] pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475e7e]">
          <div>
            Published by <strong className="text-[#0c1e3d]">{seo?.author_name || 'AdmissionQuest Editorial Desk'}</strong>
            {seo?.author_role ? ` · ${seo.author_role}` : ' · Verified Education Research Team'}
            {seo?.author_bio ? ` — ${seo.author_bio}` : ''}
          </div>
          <span>Live Database Synced · Editable in Super Admin → Listing &amp; Editorial SEO</span>
        </div>
      </div>
    </section>
  );
};
