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
    <div className="min-h-screen flex flex-col bg-[#040d1f] text-slate-100">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-[#051028]/95 backdrop-blur border-b border-blue-400/20 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img src="/logo.png" alt="AdmissionQuest" className="h-9 w-auto object-contain" />
            <span className="font-extrabold text-lg tracking-tight text-white">
              Admission<b className="text-[#7db4ff]">Quest</b>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200 whitespace-nowrap">
            <Link href="/" className="hover:text-[#7db4ff] transition-colors">Home</Link>
            <Link href="/about" className="text-[#7db4ff] font-semibold">About Us</Link>
            <Link href="/top-schools" className="hover:text-[#7db4ff] transition-colors">Top Schools</Link>
            <Link href="/compare" className="hover:text-[#7db4ff] transition-colors">Compare</Link>
            <Link href="/admissions" className="hover:text-[#7db4ff] transition-colors">Admissions Guide</Link>
            <Link href="/blogs" className="hover:text-[#7db4ff] transition-colors">Blogs</Link>
            <Link href="/institution/register" className="hover:text-[#7db4ff] transition-colors">For Institutions</Link>
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell dark />
            <Link href="/login" className="px-3.5 py-2 rounded-xl border border-blue-400/35 text-xs font-semibold text-white hover:bg-white/10 transition-colors">
              Login
            </Link>
            <Link href="/register" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-sm transition-all hover:brightness-110">
              Get Started <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Distinct Split Architectural Hero + Real-Time Database Bento */}
        <section className="relative overflow-hidden border-b border-blue-400/15 bg-gradient-to-b from-[#071636] via-[#051129] to-[#040d1f] py-14 sm:py-20">
          <div className="pointer-events-none absolute -top-28 right-0 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-blue-600/15 blur-3xl" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-[11px] font-semibold text-cyan-200">
                  <Sparkles className="w-3.5 h-3.5 text-teal-300" /> {cfg.hero_badge}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
                {cfg.hero_title}{' '}
                <span className="bg-gradient-to-r from-teal-300 via-cyan-300 to-[#7db4ff] text-transparent bg-clip-text">
                  {cfg.hero_highlight}
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                {cfg.hero_subtitle}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/colleges" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs sm:text-sm font-bold shadow-lg hover:brightness-110">
                  Explore Colleges <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/boarding-schools" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-blue-400/30 bg-white/5 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold">
                  Explore Boarding Schools <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* 100% Real Live Database Numbers Bento */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              {[
                {
                  icon: <Building2 className="w-5 h-5 text-cyan-300" />,
                  val: fmt(stats?.total_institutions),
                  label: 'Published Institutions',
                  sub: 'Live in AdmissionQuest DB',
                },
                {
                  icon: <GraduationCap className="w-5 h-5 text-teal-300" />,
                  val: fmt(stats?.engineering_colleges),
                  label: 'Engineering Colleges',
                  sub: `${fmt(stats?.management_colleges)} Management B-Schools`,
                },
                {
                  icon: <MapPin className="w-5 h-5 text-[#7db4ff]" />,
                  val: fmt(stats?.states_covered),
                  label: 'States & UTs Covered',
                  sub: `Across ${fmt(stats?.cities_covered)} Indian cities`,
                },
                {
                  icon: <ShieldCheck className="w-5 h-5 text-emerald-300" />,
                  val: fmt(stats?.verified_count),
                  label: 'Verified Profiles',
                  sub: `${fmt(stats?.boarding_schools)} Boarding Schools listed`,
                },
              ].map((card) => (
                <div key={card.label} className="rounded-2xl border border-blue-400/20 bg-[#08193d]/80 backdrop-blur p-5 shadow-lg">
                  <div className="mb-2">{card.icon}</div>
                  <div className="text-2xl sm:text-3xl font-black text-white">{card.val}</div>
                  <div className="text-xs font-bold text-slate-200 mt-1">{card.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{card.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Audience Switcher */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-14">
          <div className="rounded-2xl border border-blue-400/20 bg-[#08193d] p-6 sm:p-8 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-400/15 pb-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">WHO WE SERVE</div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">Three Dedicated Discovery Experiences</h2>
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
                        ? 'bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white'
                        : 'bg-[#051028] border border-blue-400/25 text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-6 grid md:grid-cols-3 gap-5 text-xs sm:text-sm text-slate-300">
              {audienceTab === 'engineering' && (
                <>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">Cutoffs &amp; Entrance Exams</strong>Compare JEE Main, GATE, BITSAT, and state counselling cutoffs side-by-side.</div>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">Branch-Wise Fees &amp; Intake</strong>Transparent tuition, hostel fees, and approved AICTE seat matrices.</div>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">Verified Placement Packages</strong>Median, average, and highest CTC alongside top campus recruiters.</div>
                </>
              )}
              {audienceTab === 'management' && (
                <>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">MBA / PGDM / BBA Programmes</strong>Filter by CAT, XAT, NMAT, SNAP, and CMAT acceptance across India.</div>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">ROI &amp; Total Fee Clarity</strong>Compare total programme fees against verified median placement outcomes.</div>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">GD-PI &amp; WAT Preparation</strong>Track shortlist timelines, scholarships, and partner B-school deadlines.</div>
                </>
              )}
              {audienceTab === 'boarding' && (
                <>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">CBSE, ICSE, IB &amp; Cambridge</strong>Compare Full Boarding, Day-cum-Boarding, and Weekly Boarding campuses.</div>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">Class-Wise Fee &amp; Pastoral Care</strong>Upfront annual, monthly, and admission fees with student-teacher ratios.</div>
                  <div className="p-4 rounded-xl bg-[#051028] border border-blue-400/15"><strong className="text-white block mb-1">Campus Safety &amp; Facilities</strong>Inspect residential dorms, sports complexes, labs, and verified gallery photos.</div>
                </>
              )}
            </div>
          </div>

          {/* Story + 3 Commitments (Controlled by Super Admin) */}
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-300">{cfg.story_eyebrow}</div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{cfg.story_heading}</h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{cfg.story_p1}</p>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{cfg.story_p2}</p>
            </div>
            <div className="lg:col-span-5 rounded-2xl border border-cyan-400/25 bg-[#08193d] p-6 sm:p-7 shadow-xl">
              <h3 className="text-base font-bold text-white">{cfg.commitments_title}</h3>
              <ul className="mt-4 space-y-3.5 text-xs sm:text-sm text-slate-300">
                {[
                  [cfg.commitment_1_title, cfg.commitment_1_desc],
                  [cfg.commitment_2_title, cfg.commitment_2_desc],
                  [cfg.commitment_3_title, cfg.commitment_3_desc],
                ].map(([t, d]) => (
                  <li key={t} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white">{t}</strong> {d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4 Pillars Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: <ShieldCheck className="w-6 h-6 text-teal-300" />, title: cfg.pillar_1_title, desc: cfg.pillar_1_desc, href: '/colleges', cta: 'Browse Directory →' },
              { icon: <Compass className="w-6 h-6 text-cyan-300" />, title: cfg.pillar_2_title, desc: cfg.pillar_2_desc, href: '/compare', cta: 'Compare Campuses →' },
              { icon: <Award className="w-6 h-6 text-[#7db4ff]" />, title: cfg.pillar_3_title, desc: cfg.pillar_3_desc, href: '/counselling', cta: 'Talk to Counsellor →' },
              { icon: <Building2 className="w-6 h-6 text-emerald-300" />, title: cfg.pillar_4_title, desc: cfg.pillar_4_desc, href: '/institution/register', cta: 'Claim Institution →' },
            ].map((p) => (
              <div key={p.title} className="flex flex-col justify-between rounded-2xl border border-blue-400/20 bg-[#08193d] p-6 shadow-lg hover:border-cyan-400/50 transition-colors">
                <div>
                  <div className="mb-3">{p.icon}</div>
                  <h3 className="text-base font-bold text-white">{p.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">{p.desc}</p>
                </div>
                <Link href={p.href} className="mt-5 pt-3 border-t border-blue-400/15 text-xs font-bold text-cyan-300 hover:underline">
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>

          {/* Additional CMS Sections created in Super Admin About Us & Guides CRUD */}
          {cmsEntries.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <BookOpen className="w-4 h-4" /> Editorial Updates
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {cmsEntries.map((entry) => (
                  <article key={entry.id} className="bg-[#08193d] rounded-2xl border border-blue-400/20 p-6 shadow-lg space-y-2">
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
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
