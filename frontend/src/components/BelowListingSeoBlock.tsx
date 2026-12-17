'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { BUNDLED_CORE_SEO, findBundledLocationSEO, findBundledSEOBySlug, sanitizeSeoRecord } from '@/lib/seo';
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

  const defaultCategoryIntro =
    pageKey === 'boarding_school'
      ? `Explore ${totalCount.toLocaleString('en-IN')} verified ${catTitle.toLowerCase()} with complete annual tuition and boarding fee structures, academic curriculum details (${board || 'CBSE, ICSE, IB & IGCSE'}), hostel and pastoral care standards, sports infrastructure, and admission timelines.`
      : pageKey === 'management'
        ? `Explore ${totalCount.toLocaleString('en-IN')} verified ${catTitle.toLowerCase()} with complete MBA, PGDM and BBA fee breakdowns, CAT/XAT/CMAT/MAT cutoffs, specialization options (Finance, Marketing, HR, Business Analytics), placement reports, and verified alumni & student reviews.`
        : pageKey === 'engineering'
          ? `Explore ${totalCount.toLocaleString('en-IN')} verified ${catTitle.toLowerCase()} with complete B.Tech, B.E. and M.Tech fee structures, JEE Main and state CET cutoffs, branch-wise seat intake, NBA/NAAC accreditations, laboratory facilities, and highest/average placement packages.`
          : `Explore ${totalCount.toLocaleString('en-IN')} verified ${catTitle.toLowerCase()} with complete fee breakdowns, accepted entrance exams, cutoffs, placement packages, and verified student reviews.`;

  const sections = [
    {
      title: `Why ${catTitle} Stand Out`,
      body:
        seo?.why_popular_text ||
        (pageKey === 'boarding_school'
          ? `Families choose ${catTitle} for structured residential discipline, balanced academics and co-curricular development, supervised hostel life, sports and leadership programs, and transparent annual fee disclosures.`
          : pageKey === 'management'
            ? `Aspiring managers and entrepreneurs evaluate ${catTitle} for ROI-driven curriculum design, corporate mentorship, case-based learning, industry exposure, and verified recruiter participation across Finance, Consulting, Marketing, and Operations.`
            : `Students and parents across India trust ${catTitle} for structured academic pathways, industry-aligned curricula, experienced faculty, campus placements, and verified accreditation standards.`),
    },
    {
      title: 'Admission Process & Eligibility',
      body:
        seo?.admission_process_text ||
        `Admissions typically follow a transparent multi-step process: Online Application → National / State Entrance Exam (JEE Main, GATE, CAT, XAT, or School Aptitude Test) → Counselling / Interview → Document Verification & Fee Payment.`,
    },
    {
      title: `How to Choose the Right Institution`,
      body:
        seo?.how_to_choose_text ||
        `Compare institutions across verified accreditation (NAAC/NBA/CBSE/IB), complete 4-year or annual fee transparency, placement packages & recruiter records, campus infrastructure, and student/parent reviews.`,
    },
    {
      title: 'Our Ranking & Verification Methodology',
      body:
        seo?.methodology_text ||
        `AdmissionQuest compiles verified data from official institution portals, AICTE/NIRF disclosures, board records, and authentic student feedback. We do not accept paid rank manipulation.`,
    },
    ...(seo?.overview_text ? [{ title: 'Overview', body: seo.overview_text }] : []),
    ...(seo?.bottom_text ? [{ title: 'Key Takeaways', body: seo.bottom_text }] : []),
  ].filter((s) => (s.body || '').trim().length > 0);

  const faqs =
    Array.isArray(seo?.resolved_faqs) && seo.resolved_faqs.length > 0
      ? seo.resolved_faqs
      : Array.isArray(seo?.custom_faqs) && seo.custom_faqs.length > 0
        ? seo.custom_faqs
      : [
          {
            question: `How many ${catTitle.toLowerCase()} are listed on AdmissionQuest?`,
            answer: `There are ${totalCount.toLocaleString('en-IN')} verified ${catTitle.toLowerCase()} listed with transparent fee structures, courses, and admission timelines.`,
          },
          {
            question: `How can I compare fees and placements across ${catTitle.toLowerCase()}?`,
            answer: `Use the Compare button on any institution card or filter by State, City, Fee Range, and Entrance Exam on the left panel.`,
          },
          {
            question: `Does AdmissionQuest offer free counselling for admissions?`,
            answer: `Yes! Click "Get Free Counselling" on any profile or listing page to connect with our admissions team at zero cost.`,
          },
        ];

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
          {(seo?.seo_title || seo?.seo_description || seo?.focus_keyword || seo?.full_meta_keywords) && (
            <div className="mt-3 rounded-xl bg-white/90 border border-[#bfdbfe] p-3.5 space-y-2.5 text-xs">
              {seo?.seo_title && (
                <div>
                  <span className="font-bold text-[#0b1e4d]">SEO Title: </span>
                  <span className="text-[#1e3a8a]">{seo.seo_title}</span>
                </div>
              )}
              {seo?.seo_description && (
                <div>
                  <span className="font-bold text-[#0b1e4d]">SEO Description: </span>
                  <span className="text-[#334e7b]">{seo.seo_description}</span>
                </div>
              )}
              {seo?.canonical_url && (
                <div>
                  <span className="font-bold text-[#0b1e4d]">Canonical URL: </span>
                  <span className="text-[#1d4ed8] break-all">{seo.canonical_url}</span>
                </div>
              )}
              {(seo?.full_meta_keywords || seo?.focus_keyword) && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="font-bold text-[#0b1e4d] mr-1">Keywords:</span>
                  {String(seo.full_meta_keywords || seo.focus_keyword)
                    .split(',')
                    .map((kw) => kw.trim())
                    .filter(Boolean)
                    .map((kw) => (
                      <span
                        key={kw}
                        className="px-2.5 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[11px] font-semibold text-[#1d4ed8]"
                      >
                        {kw}
                      </span>
                    ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#e2ecfb]">
                <span className="font-bold text-[#0b1e4d] mr-1">Affiliated Directories:</span>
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
          )}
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

        {/* Editorial Guide Sections (Collapsed to ~5 lines visually with Read more, full text stays in HTML for SEO) */}
        <div className="space-y-2 border-t border-[#c2d6f0] pt-4">
          <div className={`relative space-y-4 transition-all ${seoExpanded ? '' : 'max-h-[115px] overflow-hidden'}`}>
            {sections.map((sec) => (
              <div key={sec.title} className="space-y-1.5">
                <h3 className="text-sm font-bold text-[#1d4ed8]">{sec.title}</h3>
                {/<[a-z][\s\S]*>/i.test(sec.body) ? (
                  <div className="text-xs leading-relaxed text-[#2c4466] prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: sec.body }} />
                ) : (
                  <p className="text-xs leading-relaxed text-[#2c4466] whitespace-pre-line">{sec.body}</p>
                )}
              </div>
            ))}
            {!seoExpanded && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#f8fbff] to-transparent" />
            )}
          </div>
          <button
            type="button"
            onClick={() => setSeoExpanded((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8] hover:underline cursor-pointer"
          >
            {seoExpanded ? 'Read less ↑' : 'Read more ↓'}
          </button>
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
