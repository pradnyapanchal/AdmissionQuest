'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { api } from '@/lib/api';
import { Calendar, CheckCircle2, Award, ArrowRight, FileCheck2, Sparkles, BookOpen } from 'lucide-react';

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

const DEFAULT_ADMISSIONS_CFG = {
  process_badge: 'Step-by-Step Admissions Process',
  process_heading: 'From Shortlisting to Confirmed Admission',
  steps: [
    { step: '01', title: 'Discover & Compare', desc: 'Filter institutions by exam cutoffs, fees, location, hostel life, and placement outcomes.' },
    { step: '02', title: 'Free Counselling', desc: 'Book a 1-on-1 call with an AdmissionQuest counsellor to shortlist best-fit campuses.' },
    { step: '03', title: 'Apply & Upload Docs', desc: 'Submit enquiries or Common Applications with academic transcripts and entrance scores.' },
    { step: '04', title: 'Interviews & Seat Lock', desc: 'Complete GD/PI or school interaction rounds, avail scholarships, and confirm admission.' },
  ],
  dates_badge: 'Important Dates & Deadlines (2027–28)',
  dates_heading: 'Admission Windows by Category',
  dates_cards: [
    {
      title: 'Engineering (B.Tech / M.Tech)',
      items: [
        'JEE Main Session 1 & 2: Jan – Apr',
        'State & Private Entrance Tests: Apr – Jun',
        'JoSAA / State Counselling: Jun – Jul',
        'Spot & Direct Merit Rounds: Jul – Aug',
      ],
    },
    {
      title: 'Management (MBA / PGDM)',
      items: [
        'CAT / XAT / SNAP / NMAT: Nov – Jan',
        'B-School Shortlist & WAT/PI: Feb – Apr',
        'Final Merit & Offer Acceptance: Apr – May',
        'Batch Commencement: Jun – Jul',
      ],
    },
    {
      title: 'Residential Boarding Schools',
      items: [
        'Registration Opens: Sep – Dec',
        'Campus Visits & Entrance Assessments: Nov – Feb',
        'Parent-Principal Interaction: Jan – Mar',
        'Academic Session Begins: Apr / Jul',
      ],
    },
  ],
  docs_title: 'Required Document Checklist',
  docs_items: [
    'Marksheets (Class 10, Class 12 / Graduation / Previous 2 Years Report Cards)',
    'Entrance Exam Scorecards (JEE, GATE, CAT, XAT, CMAT, MAT)',
    'Transfer Certificate (TC), Migration & Character Certificate',
    'Identity Proof (Aadhaar / Passport) & Passport-size Photographs',
  ],
  scholarships_title: 'Scholarships & Fee Waivers',
  scholarships_items: [
    'Merit-Cum-Means Scholarships for top entrance rankers & board toppers',
    'Partner Institution Tuition Waivers & Early-Bird Fee Concessions',
    'Sports, Cultural & Defence Personnel Quota Scholarships',
    'Education Loan & Zero-Cost EMI Guidance via Partner Banks',
  ],
};

export default function AdmissionsPage() {
  const [guides, setGuides] = useState<EditorialItem[]>([]);
  const [cfg, setCfg] = useState(DEFAULT_ADMISSIONS_CFG);

  useEffect(() => {
    api
      .get('/sections/editorial-content/', { params: { _t: Date.now() } })
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        const cfgRow = list.find((x: EditorialItem) => x.slug === 'admissions-guide-page-config');
        if (cfgRow?.body) {
          try {
            setCfg({ ...DEFAULT_ADMISSIONS_CFG, ...JSON.parse(cfgRow.body) });
          } catch {}
        }
        setGuides(
          list.filter(
            (x: EditorialItem) =>
              x.is_published !== false &&
              x.kind === 'guide' &&
              x.slug !== 'admissions-guide-page-config'
          )
        );
      })
      .catch(() => setGuides([]));
  }, []);

  return (
    <PublicPageShell
      title="Admissions Guide 2027–28"
      subtitle="Everything you need for Engineering, Management, and Boarding School admissions: timelines, step-by-step process, documents, and scholarships."
      badge="Admissions Hub"
    >
      <div className="space-y-8">
        {/* Step-by-Step Admissions Process */}
        <div id="admissions-process" className="bg-white rounded-2xl border border-[#bfdbfe] border-l-4 border-l-[#1d4ed8] p-6 sm:p-7 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0d9488] mb-1.5">
            <CheckCircle2 className="w-4 h-4" /> {cfg.process_badge}
          </div>
          <h2
            className="text-2xl font-bold text-[#0b1e4d] mb-5 m-0"
            style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
          >
            {cfg.process_heading}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {cfg.steps.map((s) => (
              <div key={s.step} className="rounded-xl bg-[#f8fbff] border border-[#c7daf6] p-4 hover:border-[#1d4ed8] transition">
                <div className="inline-block px-2.5 py-0.5 rounded-full bg-[#eff6ff] text-xs font-black text-[#1d4ed8] tracking-widest">
                  STEP {s.step}
                </div>
                <h3 className="font-bold text-[#0b1e4d] text-base mt-2">{s.title}</h3>
                <p className="text-sm text-[#334e7b] mt-1.5 leading-relaxed mb-0">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Important Dates & Timelines */}
        <div id="admissions-dates" className="bg-white rounded-2xl border border-[#bfdbfe] border-l-4 border-l-[#0d9488] p-6 sm:p-7 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1d4ed8] mb-1.5">
            <Calendar className="w-4 h-4" /> {cfg.dates_badge}
          </div>
          <h2
            className="text-2xl font-bold text-[#0b1e4d] mb-5 m-0"
            style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
          >
            {cfg.dates_heading}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {cfg.dates_cards.map((dc) => (
              <div key={dc.title} className="rounded-xl bg-[#f8fbff] border border-[#c7daf6] p-5 hover:border-[#1d4ed8] transition">
                <h3 className="font-bold text-[#0b1e4d] text-base m-0">{dc.title}</h3>
                <ul className="mt-3 space-y-2 text-sm text-[#334e7b] pl-0 list-none mb-0">
                  {dc.items.map((it, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#1d4ed8] font-bold">•</span>
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Document Checklist & Scholarships (No #scholarships id collision with home.css) */}
        <div id="admissions-scholarships" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#bfdbfe] border-t-4 border-t-[#1d4ed8] p-6 sm:p-7 shadow-sm hover:border-[#1d4ed8] transition">
            <div className="w-11 h-11 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center mb-4">
              <FileCheck2 className="w-6 h-6 text-[#1d4ed8]" />
            </div>
            <h2
              className="text-xl font-bold text-[#0b1e4d] m-0"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              {cfg.docs_title}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm sm:text-[15px] text-[#334e7b] leading-relaxed pl-0 list-none mb-0">
              {cfg.docs_items.map((d, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-1" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-[#bfdbfe] border-t-4 border-t-[#0d9488] p-6 sm:p-7 shadow-sm hover:border-[#0d9488] transition flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#f0fdfa] border border-[#99f6e4] flex items-center justify-center mb-4">
                <Award className="w-6 h-6 text-[#0d9488]" />
              </div>
              <h2
                className="text-xl font-bold text-[#0b1e4d] m-0"
                style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
              >
                {cfg.scholarships_title}
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm sm:text-[15px] text-[#334e7b] leading-relaxed pl-0 list-none mb-0">
                {cfg.scholarships_items.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0d9488] shrink-0 mt-1" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 pt-4 border-t border-[#e2e8f0] flex flex-wrap gap-3">
              <Link
                href="/scholarships"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] text-xs sm:text-sm font-bold text-[#1d4ed8] hover:bg-[#dbeafe] transition no-underline"
              >
                Browse Scholarships Directory <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/counselling"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d9488] text-white text-xs sm:text-sm font-bold hover:brightness-110 transition no-underline"
              >
                Talk to an Admissions Counsellor <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Dynamic Guides from Super Admin About Us & Guides CRUD */}
        {guides.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1d4ed8]">
              <Sparkles className="w-4 h-4" /> Official Admission Guides
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {guides.map((g) => (
                <article key={g.id} className="bg-white rounded-2xl border border-[#bfdbfe] p-6 shadow-sm space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                    <BookOpen className="w-3.5 h-3.5" /> Guide
                  </div>
                  <h3 className="text-lg font-bold text-[#0b1e4d] m-0">{g.title}</h3>
                  {g.summary && <p className="text-sm text-[#334e7b] leading-relaxed mb-0">{g.summary}</p>}
                  {g.body && (
                    <div className="text-sm text-[#475569] leading-relaxed whitespace-pre-line pt-2 border-t border-[#e2e8f0]">
                      {g.body}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </PublicPageShell>
  );
}
