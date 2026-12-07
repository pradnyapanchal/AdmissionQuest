'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export const BelowListingSeoBlock: React.FC<{ pageKey: string }> = ({ pageKey }) => {
  const [seo, setSeo] = useState<any>(null);
  const [liveStats, setLiveStats] = useState<any>(null);

  useEffect(() => {
    const cat = pageKey === 'boarding_school' ? 'boarding_school' : pageKey === 'management' ? 'management' : pageKey === 'engineering' ? 'engineering' : 'colleges';
    api
      .get('/sections/seo-pages/', { params: { page_key: pageKey } })
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        if (list.length > 0 && list[0].status !== 'draft') setSeo(list[0]);
        else setSeo(null);
      })
      .catch(() => setSeo(null));

    api
      .get('/sections/listing-stats/', { params: { category: cat } })
      .then((res) => setLiveStats(res.data))
      .catch(() => setLiveStats(null));
  }, [pageKey]);

  const catTitle =
    pageKey === 'boarding_school'
      ? 'Boarding Schools in India'
      : pageKey === 'management'
      ? 'Management & MBA Colleges in India'
      : pageKey === 'engineering'
      ? 'Engineering Colleges in India'
      : 'Colleges & Universities in India';

  const totalCount = seo?.institution_count || liveStats?.total || 0;
  const top10: any[] = liveStats?.top_10 || [];
  const ownershipCounts: any[] = liveStats?.ownership_counts || [];

  if (!seo && !liveStats) return null;

  const sections = [
    {
      title: `Why ${catTitle} Are Popular`,
      body:
        seo?.why_popular_text ||
        `Students and parents across India trust ${catTitle} for structured academic pathways, industry-aligned curricula, experienced faculty, campus placements, and verified accreditation standards.`,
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
    Array.isArray(seo?.custom_faqs) && seo.custom_faqs.length > 0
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
    <section className="max-w-7xl mx-auto px-4 py-10 space-y-6 text-slate-100">
      {/* Intro & Live Key Highlights Table */}
      <div className="bg-[#08193d]/90 border border-blue-400/25 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            {seo?.h1 || `${catTitle} — Complete Guide, Fees & Rankings`}
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
            {seo?.intro_paragraph ||
              `Explore ${totalCount.toLocaleString('en-IN')} verified ${catTitle.toLowerCase()} with complete fee breakdowns, accepted entrance exams, cutoffs, placement packages, and verified student reviews.`}
          </p>
        </div>

        {/* Key Highlights Summary Table */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-cyan-300">{catTitle}: Key Highlights</h3>
          <div className="overflow-x-auto border border-blue-400/25 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#04102b] text-slate-300 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-2.5 border-b border-blue-400/20">Category</th>
                  <th className="px-4 py-2.5 border-b border-blue-400/20">Live Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-400/15 bg-[#061533]/60">
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-white">Total Listed Institutions</td>
                  <td className="px-4 py-2.5 text-slate-200">{totalCount.toLocaleString('en-IN')}+ verified institutions</td>
                </tr>
                {ownershipCounts.length > 0 && (
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-white">Ownership Breakdown</td>
                    <td className="px-4 py-2.5 text-slate-200">
                      {ownershipCounts.map((o: any) => `${o.label}: ${o.count.toLocaleString('en-IN')}`).join(' · ')}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-white">Admission Process</td>
                  <td className="px-4 py-2.5 text-slate-200">Registration → Entrance Exam / Assessment → Counselling → Document Verification</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Dynamic Top 10 Table */}
        {top10.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-bold text-cyan-300">Top 10 {catTitle}</h3>
            <div className="overflow-x-auto border border-blue-400/25 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#04102b] text-slate-300 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-2.5 border-b border-blue-400/20">Rank</th>
                    <th className="px-4 py-2.5 border-b border-blue-400/20">Institution Name</th>
                    <th className="px-4 py-2.5 border-b border-blue-400/20">City, State</th>
                    <th className="px-4 py-2.5 border-b border-blue-400/20">Package / Fee</th>
                    <th className="px-4 py-2.5 border-b border-blue-400/20 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-400/15 bg-[#061533]/60">
                  {top10.map((inst, idx) => (
                    <tr key={inst.slug} className="hover:bg-blue-500/10">
                      <td className="px-4 py-2 font-bold text-cyan-300">#{idx + 1}</td>
                      <td className="px-4 py-2 font-semibold">
                        <Link
                          href={pageKey === 'boarding_school' ? `/boarding-school/${inst.slug}` : `/college/${inst.slug}`}
                          className="text-[#7db4ff] hover:underline"
                        >
                          {inst.name}
                        </Link>
                      </td>
                      <td className="px-4 py-2 text-slate-300">{[inst.city, inst.state].filter(Boolean).join(', ')}</td>
                      <td className="px-4 py-2 text-slate-200">{inst.fee}</td>
                      <td className="px-4 py-2 text-right font-semibold text-amber-300">{inst.rating} ★</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Editorial Guide Sections */}
        {sections.map((sec) => (
          <div key={sec.title} className="space-y-1.5 border-t border-blue-400/15 pt-4">
            <h3 className="text-sm font-bold text-cyan-300">{sec.title}</h3>
            <p className="text-xs leading-relaxed text-slate-300 whitespace-pre-line">{sec.body}</p>
          </div>
        ))}

        {/* FAQs */}
        <div className="space-y-2.5 border-t border-blue-400/15 pt-4">
          <h3 className="text-sm font-bold text-cyan-300">{catTitle} (FAQs)</h3>
          <div className="space-y-2">
            {faqs.map((faq: any, idx: number) => (
              <details key={idx} className="bg-[#04102b]/80 border border-blue-400/20 rounded-xl p-3">
                <summary className="text-xs font-semibold text-white cursor-pointer">{faq.question}</summary>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>

        {/* Author Bio */}
        <div className="border-t border-blue-400/15 pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div>
            Published by <strong className="text-slate-200">{seo?.author_name || 'AdmissionQuest Editorial Desk'}</strong>
            {seo?.author_role ? ` · ${seo.author_role}` : ' · Verified Education Research Team'}
            {seo?.author_bio ? ` — ${seo.author_bio}` : ''}
          </div>
          <span>Live Database Synced</span>
        </div>
      </div>
    </section>
  );
};
