'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { api } from '@/lib/api';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { NotificationBell } from '@/components/NotificationBell';

interface AboutStats {
  total_institutions: number;
  total_colleges: number;
  engineering_colleges: number;
  management_colleges: number;
  boarding_schools: number;
  states_covered: number;
  cities_covered: number;
  verified_count: number;
  enquiries_count: number;
}

const DEFAULT_ABOUT_CONFIG = {
  hero_badge: 'India’s Verified Higher-Ed & Boarding Discovery Platform',
  hero_title: 'Clarity Before You',
  hero_highlight: 'Choose Your Campus',
  hero_subtitle:
    'AdmissionQuest connects students and families with verified Engineering Colleges, Management B-Schools, and Residential Boarding Schools using real fee structures, placement records, and transparent cutoffs.',
  story_eyebrow: 'WHY WE BUILT ADMISSIONQUEST',
  story_heading: 'Admissions decisions deserve verified data, not sales brochures.',
  story_p1:
    'Choosing between thousands of engineering colleges, MBA/PGDM institutes, and residential boarding schools is one of a family’s biggest academic and financial decisions.',
  story_p2:
    'AdmissionQuest brings audited fee breakdowns, entrance exam cutoffs, placement metrics, campus facilities, and direct admissions desks into a single neutral platform.',
  commitments_title: 'Our 3 Core Commitments',
  commitment_1_title: 'Transparent Fee Breakdown:',
  commitment_1_desc: 'Tuition, hostel, mess, and one-time admission fees shown clearly upfront.',
  commitment_2_title: 'Merit-Driven Discovery:',
  commitment_2_desc: 'Rankings and comparisons based on real outcomes, never hidden pay-to-rank.',
  commitment_3_title: 'Zero Spam Guarantee:',
  commitment_3_desc: 'Your contact details are never sold to third-party telemarketing brokers.',
  pillar_1_title: 'Verified Campus Profiles',
  pillar_1_desc: 'Structured academic, hostel, and placement data audited across every listed institution.',
  pillar_2_title: 'Side-by-Side Comparison',
  pillar_2_desc: 'Compare fees, cutoffs, packages, and facilities across multiple campuses in seconds.',
  pillar_3_title: '1-to-1 Free Counselling',
  pillar_3_desc: 'Objective guidance tailored to entrance scores, budgets, and career goals.',
  pillar_4_title: 'Direct Institution Connect',
  pillar_4_desc: 'Institutions claim and verify ownership via official email OTP and Super Admin review.',
};

interface EditorialItem {
  id: number;
  kind: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  is_published: boolean;
}

export default function AboutPage() {
  const router = useRouter();
  const [stats, setStats] = useState<AboutStats | null>(null);
  const [cfg, setCfg] = useState(DEFAULT_ABOUT_CONFIG);
  const [cmsEntries, setCmsEntries] = useState<EditorialItem[]>([]);
  const [audienceTab, setAudienceTab] = useState<'engineering' | 'management' | 'boarding'>('engineering');

  useEffect(() => {
    api
      .get('/sections/about-stats/')
      .then((res) => setStats(res.data))
      .catch(() => {});

    api
      .get('/sections/editorial-content/')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        const cfgRow = list.find((x: EditorialItem) => x.slug === 'about-us-page-config');
        if (cfgRow?.body) {
          try {
            setCfg({ ...DEFAULT_ABOUT_CONFIG, ...JSON.parse(cfgRow.body) });
          } catch {}
        }
        setCmsEntries(
          list.filter(
            (x: EditorialItem) =>
              x.is_published !== false &&
              x.slug !== 'about-us-page-config' &&
              (x.kind === 'our_story' || x.kind === 'why_us')
          )
        );
      })
      .catch(() => {});
  }, []);

  const fmt = (n?: number) => (typeof n === 'number' ? n.toLocaleString('en-IN') : '—');

  return (
    <div
      className="min-h-screen flex flex-col text-[#0b1e4d]"
      style={{
        backgroundColor: '#eef5ff',
        backgroundImage: 'linear-gradient(180deg, #eef4fd 0%, #f8fbff 50%, #eaf2ff 100%)',
      }}
    >
      {/* Unified Shared AdmissionQuest Navigation Header */}
      <SiteHeader />

      <main className="flex-1">
        {/* Centered Editorial Header + Staggered 3-Photo Collage Overlapping Full-Width Campus Band */}
        <section className="relative overflow-hidden bg-[#f4f7fc] pt-10 sm:pt-14">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3 py-1 text-xs font-bold text-[#0b1e4d] hover:border-[#1d4ed8] cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3.5 py-1 text-xs font-extrabold text-[#1d4ed8] shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#0d9488]" /> {cfg.hero_badge}
              </span>
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.08] text-[#1d4ed8] m-0"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              {cfg.hero_title}{' '}
              <span className="text-[#0b1e4d]">{cfg.hero_highlight}</span>
            </h1>

            <p className="text-base sm:text-[17.5px] text-[#334e7b] leading-[1.75] max-w-3xl mx-auto">
              {cfg.hero_subtitle}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/colleges"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#0b1e4d] text-white text-sm font-bold shadow-md hover:brightness-110 no-underline"
              >
                Explore Colleges <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/boarding-schools"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#bfdbfe] bg-white hover:border-[#1d4ed8] text-[#0b1e4d] text-sm font-bold shadow-2xs no-underline"
              >
                Explore Boarding Schools <ArrowRight className="w-4 h-4 text-[#1d4ed8]" />
              </Link>
            </div>
          </div>

          {/* Staggered 3-Photo Collage + Center Call Now + Full-Width Bottom Campus Band */}
          <div className="relative mt-10 sm:mt-12">
            {/* Full-width bottom campus architectural photo band */}
            <div
              className="absolute inset-x-0 bottom-0 h-[150px] sm:h-[210px] lg:h-[240px] bg-cover bg-center border-t border-[#bfdbfe]"
              style={{
                backgroundImage:
                  "linear-gradient(180deg, rgba(219, 234, 254, 0.25) 0%, rgba(11, 30, 77, 0.45) 100%), url('/hero/choose-path-crystal-bg.jpg')",
              }}
              aria-hidden="true"
            />

            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pb-8 sm:pb-12">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 items-start">
                {/* Left Vertical Campus Photo */}
                <div className="rounded-[24px] overflow-hidden border-[5px] border-white shadow-xl bg-white h-[230px] sm:h-[280px] lg:h-[310px]">
                  <img
                    src="/images/eng-panel.jpg"
                    alt="Engineering Colleges Campus"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Center Column: Call Now + Overlapping Middle Campus Photo */}
                <div className="flex flex-col items-center gap-4 sm:pt-2">
                  <div className="text-center bg-white/90 backdrop-blur-xs px-5 py-2.5 rounded-2xl border border-[#bfdbfe] shadow-xs">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#1d4ed8]">
                      Call Now.
                    </div>
                    <a
                      href="tel:+919810022001"
                      className="text-base sm:text-lg font-extrabold text-[#0b1e4d] hover:text-[#1d4ed8] no-underline"
                    >
                      +91 98100 22001
                    </a>
                  </div>

                  <div className="w-full rounded-[24px] overflow-hidden border-[6px] border-white shadow-2xl bg-white h-[230px] sm:h-[280px] lg:h-[310px] sm:translate-y-4">
                    <img
                      src="/images/bs-panel.jpg"
                      alt="Residential Boarding Schools Campus"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Right Vertical Campus Photo */}
                <div className="rounded-[24px] overflow-hidden border-[5px] border-white shadow-xl bg-white h-[230px] sm:h-[280px] lg:h-[310px]">
                  <img
                    src="/images/mgmt-panel.jpg"
                    alt="Management Institutes Campus"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Clean Live Database Metrics Bar (directly under collage) */}
          <div className="bg-white border-y border-[#bfdbfe] py-5">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
              {[
                { val: fmt(stats?.total_institutions), label: 'Published Institutions', sub: 'Live in AdmissionQuest DB' },
                { val: fmt(stats?.engineering_colleges), label: 'Engineering Colleges', sub: `${fmt(stats?.management_colleges)} Management B-Schools` },
                { val: fmt(stats?.states_covered), label: 'States & UTs Covered', sub: `Across ${fmt(stats?.cities_covered)} Indian cities` },
                { val: fmt(stats?.verified_count), label: 'Verified Profiles', sub: `${fmt(stats?.boarding_schools)} Boarding Schools listed` },
              ].map((m) => (
                <div key={m.label} className="space-y-0.5">
                  <div className="text-2xl sm:text-3xl font-black text-[#1d4ed8]">{m.val}</div>
                  <div className="text-xs sm:text-sm font-bold text-[#0b1e4d]">{m.label}</div>
                  <div className="text-[11px] text-[#4d6288]">{m.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Audience Switcher */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
          <div className="rounded-2xl border border-[#bfdbfe] bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e8f0] pb-5">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#1d4ed8]">WHO WE SERVE</div>
                <h2
                  className="text-xl sm:text-2xl font-bold text-[#0b1e4d] mt-1 m-0"
                  style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                >
                  Three Dedicated Discovery Experiences
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'engineering', label: `Engineering (${fmt(stats?.engineering_colleges)})` },
                  { id: 'management', label: `Management (${fmt(stats?.management_colleges)})` },
                  { id: 'boarding', label: `Boarding Schools (${fmt(stats?.boarding_schools)})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAudienceTab(t.id as any)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      audienceTab === t.id
                        ? 'bg-[#0b1e4d] text-white shadow-sm'
                        : 'bg-[#f4f8ff] border border-[#bfdbfe] text-[#0b1e4d] hover:border-[#1d4ed8]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-6 grid md:grid-cols-3 gap-5 text-sm text-[#334e7b]">
              {audienceTab === 'engineering' && (
                <>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">Cutoffs &amp; Entrance Exams</strong>Compare JEE Main, GATE, BITSAT, and state counselling cutoffs side-by-side.</div>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">Branch-Wise Fees &amp; Intake</strong>Transparent tuition, hostel fees, and approved AICTE seat matrices.</div>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">Verified Placement Packages</strong>Median, average, and highest CTC alongside top campus recruiters.</div>
                </>
              )}
              {audienceTab === 'management' && (
                <>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">MBA / PGDM / BBA Programmes</strong>Filter by CAT, XAT, NMAT, SNAP, and CMAT acceptance across India.</div>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">ROI &amp; Total Fee Clarity</strong>Compare total programme fees against verified median placement outcomes.</div>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">GD-PI &amp; WAT Preparation</strong>Track shortlist timelines, scholarships, and partner B-school deadlines.</div>
                </>
              )}
              {audienceTab === 'boarding' && (
                <>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">CBSE, ICSE, IB &amp; Cambridge</strong>Compare Full Boarding, Day-cum-Boarding, and Weekly Boarding campuses.</div>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">Class-Wise Fee &amp; Pastoral Care</strong>Upfront annual, monthly, and admission fees with student-teacher ratios.</div>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dbeafe]"><strong className="text-[#0b1e4d] block mb-1">Campus Safety &amp; Facilities</strong>Inspect residential dorms, sports complexes, labs, and verified gallery photos.</div>
                </>
              )}
            </div>
          </div>

          {/* Story + 3 Commitments (Controlled by Super Admin) */}
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#0d9488]">{cfg.story_eyebrow}</div>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0b1e4d] tracking-tight m-0"
                style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
              >
                {cfg.story_heading}
              </h2>
              <p className="text-base text-[#334e7b] leading-relaxed">{cfg.story_p1}</p>
              <p className="text-base text-[#334e7b] leading-relaxed">{cfg.story_p2}</p>
            </div>
            <div className="lg:col-span-5 rounded-2xl border border-[#bfdbfe] border-l-4 border-l-[#1d4ed8] bg-white p-6 sm:p-7 shadow-sm">
              <h3 className="text-base font-bold text-[#0b1e4d]">{cfg.commitments_title}</h3>
              <ul className="mt-4 space-y-3.5 text-sm text-[#334e7b]">
                {[
                  [cfg.commitment_1_title, cfg.commitment_1_desc],
                  [cfg.commitment_2_title, cfg.commitment_2_desc],
                  [cfg.commitment_3_title, cfg.commitment_3_desc],
                ].map(([t, d]) => (
                  <li key={t} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0d9488] shrink-0 mt-0.5" />
                    <span><strong className="text-[#0b1e4d]">{t}</strong> {d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4 Pillars Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: <ShieldCheck className="w-6 h-6 text-[#0d9488]" />, title: cfg.pillar_1_title, desc: cfg.pillar_1_desc, href: '/colleges', cta: 'Browse Directory →' },
              { icon: <Compass className="w-6 h-6 text-[#1d4ed8]" />, title: cfg.pillar_2_title, desc: cfg.pillar_2_desc, href: '/compare', cta: 'Compare Campuses →' },
              { icon: <Award className="w-6 h-6 text-[#2563eb]" />, title: cfg.pillar_3_title, desc: cfg.pillar_3_desc, href: '/counselling', cta: 'Talk to Counsellor →' },
              { icon: <Building2 className="w-6 h-6 text-emerald-600" />, title: cfg.pillar_4_title, desc: cfg.pillar_4_desc, href: '/institution/register', cta: 'Claim Institution →' },
            ].map((p) => (
              <div key={p.title} className="flex flex-col justify-between rounded-2xl border border-[#bfdbfe] bg-white p-6 shadow-sm hover:border-[#1d4ed8] transition-colors">
                <div>
                  <div className="mb-3">{p.icon}</div>
                  <h3 className="text-base font-bold text-[#0b1e4d]">{p.title}</h3>
                  <p className="text-sm text-[#334e7b] mt-2 leading-relaxed">{p.desc}</p>
                </div>
                <Link href={p.href} className="mt-5 pt-3 border-t border-[#e2e8f0] text-xs font-bold text-[#1d4ed8] hover:underline no-underline">
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>

          {/* Additional CMS Sections created in Super Admin About Us & Guides CRUD */}
          {cmsEntries.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1d4ed8]">
                <BookOpen className="w-4 h-4" /> Editorial Updates
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {cmsEntries.map((entry) => (
                  <article key={entry.id} className="bg-white rounded-2xl border border-[#bfdbfe] p-6 shadow-sm space-y-2">
                    <h3 className="text-lg font-bold text-[#0b1e4d]">{entry.title}</h3>
                    {entry.summary && <p className="text-sm text-[#334e7b] leading-relaxed">{entry.summary}</p>}
                    {entry.body && (
                      <div className="text-sm text-[#4d6288] leading-relaxed whitespace-pre-line pt-2 border-t border-[#e2e8f0]">
                        {entry.body}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
