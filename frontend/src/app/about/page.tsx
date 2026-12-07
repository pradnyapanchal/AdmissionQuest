'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { api } from '@/lib/api';
import { Award, ShieldCheck, Users, Target, CheckCircle2, Sparkles, ArrowRight, BookOpen } from 'lucide-react';

interface EditorialItem {
  id: number;
  kind: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  media_url?: string;
  is_published: boolean;
}

export default function AboutPage() {
  const [cmsEntries, setCmsEntries] = useState<EditorialItem[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/sections/editorial-content/?kind=our_story').catch(() => ({ data: [] })),
      api.get('/sections/editorial-content/?kind=why_us').catch(() => ({ data: [] })),
    ]).then(([storyRes, whyRes]) => {
      const a = Array.isArray(storyRes.data) ? storyRes.data : storyRes.data?.results || [];
      const b = Array.isArray(whyRes.data) ? whyRes.data : whyRes.data?.results || [];
      setCmsEntries([...a, ...b].filter((x: EditorialItem) => x.is_published !== false));
    });
  }, []);

  return (
    <PublicPageShell
      title="About AdmissionQuest"
      subtitle="India's trusted discovery and admissions platform exclusively built for Engineering Colleges, Management B-Schools, and Residential Boarding Schools."
      badge="Our Mission"
    >
      <div className="space-y-12">
        {/* Core Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg">
            <Target className="w-7 h-7 text-[#7db4ff] mb-3" />
            <h2 className="text-lg font-bold text-white">Verified Discovery</h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Every college and boarding school profile is structured with transparent fees, intake capacity, cutoffs, hostel facilities, and placement records.
            </p>
          </div>
          <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg">
            <Award className="w-7 h-7 text-cyan-300 mb-3" />
            <h2 className="text-lg font-bold text-white">Data-Backed Rankings</h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              We combine NIRF &amp; national accreditation benchmarks with verified outcomes, faculty ratios, and campus infrastructure metrics.
            </p>
          </div>
          <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg">
            <ShieldCheck className="w-7 h-7 text-teal-300 mb-3" />
            <h2 className="text-lg font-bold text-white">1-to-1 Counselling</h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Dedicated admissions counsellors guide students and parents from shortlisting and campus visits to final seat confirmation.
            </p>
          </div>
        </section>

        {/* Ranking Methodology */}
        <section id="rankings" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-7 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">
            <Award className="w-4 h-4" /> Ranking Methodology
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-4">How AdmissionQuest Ranks Institutions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { weight: '30%', title: 'Academic & Faculty Quality', desc: 'Curriculum rigor, faculty qualifications, student-teacher ratio, and research/board results.' },
              { weight: '25%', title: 'Placements & Outcomes', desc: 'Median & highest packages, recruiter diversity, alumni progression, and university admits.' },
              { weight: '25%', title: 'Campus & Residential Life', desc: 'Labs, libraries, boarding dorms, sports complexes, safety protocols, and pastoral care.' },
              { weight: '20%', title: 'Affordability & Transparency', desc: 'Clarity of fee structure, scholarship availability, and verified student/parent reviews.' },
            ].map((item) => (
              <div key={item.title} className="rounded-xl bg-[#051028] border border-blue-400/20 p-4">
                <div className="text-xl font-black text-[#7db4ff]">{item.weight}</div>
                <h3 className="font-bold text-white text-sm mt-1">{item.title}</h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Verification & Trust */}
        <section id="verification" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-7 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-300 mb-2">
            <ShieldCheck className="w-4 h-4" /> Verification &amp; Trust Standards
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-4">Multi-Step Data &amp; Ownership Verification</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-300">
            {[
              'Official domain & Brevo OTP verification for every institution owner claiming a profile.',
              'Super Admin review of all profile edits, fee updates, and campus photo uploads before publishing.',
              'Watermarked and moderated campus gallery to ensure authentic, up-to-date visual representation.',
              'Zero fake reviews policy — student & parent feedback is moderated for authenticity.',
            ].map((point) => (
              <div key={point} className="flex items-start gap-2.5 bg-[#051028] border border-blue-400/15 rounded-xl p-4">
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Editorial Team */}
        <section id="team" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-7 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7db4ff] mb-2">
            <Users className="w-4 h-4" /> Editorial &amp; Advisory Team
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-3">Built by Education Researchers &amp; Admissions Specialists</h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
            Our editorial and data curation team tracks AICTE, UGC, NIRF, CBSE, ICSE, IB, and Cambridge updates year-round so families and aspirants always make informed decisions.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/colleges" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold">
              Explore Colleges <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/boarding-schools" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-blue-400/35 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold">
              Explore Boarding Schools <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/institution/register" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-teal-400/35 bg-teal-500/10 hover:bg-teal-500/20 text-teal-200 text-xs font-semibold">
              Claim / Register Your Institution <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* Dynamic CMS Entries from Super Admin About Us & Guides CRUD */}
        {cmsEntries.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
              <Sparkles className="w-4 h-4" /> Featured Stories &amp; Updates
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {cmsEntries.map((entry) => (
                <article key={entry.id} className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7db4ff]">
                    <BookOpen className="w-3.5 h-3.5" /> {entry.kind.replace('_', ' ')}
                  </div>
                  <h3 className="text-lg font-bold text-white">{entry.title}</h3>
                  {entry.summary && <p className="text-sm text-slate-300 leading-relaxed">{entry.summary}</p>}
                  {entry.body && (
                    <div className="text-xs text-slate-400 leading-relaxed whitespace-pre-line pt-2 border-t border-blue-400/15">
                      {entry.body}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicPageShell>
  );
}
