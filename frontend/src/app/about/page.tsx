'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Sparkles, BookOpen } from 'lucide-react';
import { api } from '@/lib/api';
import { SiteFooter } from '@/components/SiteFooter';
import { NotificationBell } from '@/components/NotificationBell';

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
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-800">
      {/* Sticky Top Navbar */}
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
            <Link href="/compare" className="hover:text-[#7db4ff] transition-colors">Compare</Link>
            <Link href="/admissions" className="hover:text-[#7db4ff] transition-colors">Admissions Guide</Link>
            <Link href="/blogs" className="hover:text-[#7db4ff] transition-colors">Blogs</Link>
            <Link href="/institution/register" className="hover:text-[#7db4ff] transition-colors">For Institutions</Link>
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell dark />
            <Link
              href="/login"
              className="px-3.5 py-2 rounded-xl border border-blue-400/35 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-sm transition-all hover:brightness-110"
            >
              Get Started <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 w-full">
        {/* Section 1: Full-Bleed Dark Hero Banner */}
        <section
          className="relative overflow-hidden bg-cover bg-center pt-6 pb-20 sm:pt-8 md:pt-10 md:pb-28 text-white w-full shadow-md"
          style={{
            backgroundImage:
              'linear-gradient(to bottom, rgba(11, 31, 77, 0.9), rgba(10, 24, 61, 0.96)), url("https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1600&q=80")',
          }}
        >
          <div className="pointer-events-none absolute inset-0 opacity-15 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:20px_20px]" />
          <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 w-full px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20 2xl:px-24">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur-md hover:bg-white/20 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span className="text-white/30 text-xs hidden sm:inline">|</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-[11px] font-semibold text-blue-200 backdrop-blur-md">
                <span className="text-amber-400">★</span> Empowering Students, Parents &amp; Institutions Across India
              </span>
            </div>

            <h1 className="mt-4 text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-tight max-w-5xl">
              Your Trusted Path to the{' '}
              <span className="bg-gradient-to-r from-amber-300 via-emerald-300 to-sky-300 text-transparent bg-clip-text">
                Right Campus &amp; Career
              </span>
            </h1>

            <p className="mt-6 w-full max-w-5xl text-base sm:text-lg text-slate-200 leading-relaxed font-normal">
              AdmissionQuest was founded with a single mission: to replace confusing admissions marketing with verified facts, honest fee structures, real placement outcomes, and transparent rankings across Engineering Colleges, Management B-Schools, and Residential Boarding Schools in India.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/colleges"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-xs sm:text-sm font-bold text-[#0e1f4d] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-amber-300"
              >
                Explore Verified Colleges <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/boarding-schools"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-xs sm:text-sm font-semibold text-white backdrop-blur-md hover:bg-white/20 transition-all"
              >
                Explore Boarding Schools <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Section 2: Overlapping 4-Column Floating Stats Card */}
        <section className="-mt-10 relative z-20 w-full px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20 2xl:px-24">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 md:p-8 shadow-xl w-full">
            {[
              { num: '4,950+', label: 'Verified Institutions', sub: 'Engineering, Management & Boarding' },
              { num: '28', label: 'Indian States Covered', sub: 'From Delhi & Pune to Dehradun' },
              { num: '50,000+', label: 'Students & Parents Guided', sub: 'Objective admissions advisory' },
              { num: '100%', label: 'Neutral Scoring', sub: 'Strict anti-sponsorship policy' },
            ].map((st) => (
              <div key={st.label} className="border-r border-slate-100 last:border-0 pr-4 sm:pr-6">
                <div className="text-2xl sm:text-4xl font-extrabold text-[#0e1f4d]">{st.num}</div>
                <div className="mt-1 text-xs sm:text-sm font-bold text-slate-800">{st.label}</div>
                <div className="mt-0.5 text-[0.74rem] text-slate-500 font-medium">{st.sub}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Main Content Body */}
        <section className="w-full px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20 2xl:px-24 mt-14 space-y-16">
          {/* Section 3: Founding Story + 3 Commitments (12-Column Asymmetric Split) */}
          <div className="grid gap-10 lg:grid-cols-12 items-center w-full">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">
                OUR FOUNDING STORY
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0e1f4d] tracking-tight">
                Choosing a college or boarding school shouldn&apos;t feel like a leap in the dark.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600">
                Every student and parent wants clarity on academic rigor, campus safety, hostel life, and return on investment. Yet evaluating institutions has historically meant navigating ambiguous marketing brochures, undisclosed hidden fees, and aggressive telemarketing calls.
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600">
                AdmissionQuest eliminates that uncertainty. We bring audited annual fee breakdowns, entrance exam cutoffs, placement packages, real campus photographs, and admissions deadlines into one unified, neutral platform.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-white p-6 sm:p-8 shadow-xs">
                <h3 className="text-base font-bold text-[#0e1f4d]">
                  The 3 AdmissionQuest Commitments
                </h3>
                <ul className="mt-5 space-y-3.5 text-xs sm:text-sm text-slate-700">
                  {[
                    {
                      title: 'No Hidden Expenses:',
                      desc: 'Complete fee disclosures covering tuition, hostel, mess, and one-time deposits upfront.',
                    },
                    {
                      title: 'Unbiased Rankings:',
                      desc: 'Algorithmic & NIRF-aligned scores based on verified merits. Never auctioned to advertisers.',
                    },
                    {
                      title: 'Strict Contact Privacy:',
                      desc: 'Your phone number is never sold to third-party telemarketing call centers.',
                    },
                  ].map((item) => (
                    <li key={item.title} className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                        ✓
                      </span>
                      <span>
                        <strong className="text-[#0e1f4d]">{item.title}</strong> {item.desc}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Section 4: Comparison Table Card ("The Honest Difference") */}
          <div id="rankings" className="w-full rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">
              THE HONEST DIFFERENCE
            </div>
            <h3 className="mt-1 text-xl sm:text-2xl font-bold text-[#0e1f4d]">
              Traditional Education Portals vs. AdmissionQuest
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-500 max-w-4xl">
              Why thousands of discerning students and parents rely on our verified institutional data rather than sponsored aggregator listings.
            </p>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="py-3.5 px-4 font-bold text-[#0e1f4d] rounded-l-lg">Dimension</th>
                    <th className="py-3.5 px-4 font-semibold text-slate-500">Traditional Portals</th>
                    <th className="py-3.5 px-4 font-bold text-[#3441d6] bg-blue-50/60 rounded-r-lg">AdmissionQuest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    {
                      dim: 'Ranking & Listing Policy',
                      trad: 'Rankings often altered by sponsorship fees and promotional packages.',
                      aq: '100% transparent scoring based on academics, placements, fees & verified outcomes.',
                    },
                    {
                      dim: 'Fee Structure Transparency',
                      trad: 'Vague tuition brackets; hostel, mess, and exam fees hidden until campus visit.',
                      aq: 'Itemized fee disclosures covering tuition, residential hostel, mess, and deposits.',
                    },
                    {
                      dim: 'Student & Parent Privacy',
                      trad: 'Contact details auctioned to third-party telemarketers and lead brokers.',
                      aq: 'Zero spam sharing. Connect only with counsellors or the institutions you shortlist.',
                    },
                    {
                      dim: 'Campus Photography',
                      trad: 'Stock imagery and 3D architectural renders that disguise real facilities.',
                      aq: 'Moderated, watermarked campus photographs reviewed by our verification team.',
                    },
                  ].map((row) => (
                    <tr key={row.dim} className="hover:bg-slate-50/50">
                      <td className="py-4 px-4 align-top font-bold text-[#0e1f4d]">{row.dim}</td>
                      <td className="py-4 px-4 align-top text-slate-500">{row.trad}</td>
                      <td className="py-4 px-4 align-top font-medium text-slate-800 bg-blue-50/30">
                        <span className="text-emerald-600 font-bold mr-1.5">✓</span>
                        {row.aq}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 5: Institutional Pillars (4-Column Feature Cards Grid) */}
          <div id="verification">
            <div className="text-center w-full max-w-3xl mx-auto">
              <div className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">
                INSTITUTIONAL PILLARS
              </div>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0e1f4d]">
                How We Safeguard Your Admissions Journey
              </h2>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 w-full">
              {[
                {
                  icon: '🗺️',
                  title: 'Step-by-Step Admissions Guide',
                  desc: 'Transparent, structured admission roadmaps covering JEE, CAT, GATE, and Boarding School assessments, document checklists, and deadlines.',
                  cta: 'View Admissions Guide →',
                  href: '/admissions',
                },
                {
                  icon: '🏫',
                  title: 'Curated Campus Exploration',
                  desc: 'Explore India’s premier Engineering Colleges, Management B-Schools, and Residential Boarding Schools filtered by fees, cutoffs, and facilities.',
                  cta: 'Compare Institutions →',
                  href: '/compare',
                },
                {
                  icon: '👨‍🏫',
                  title: 'Zero-Pressure Counselling',
                  desc: 'Our admissions counsellors provide objective guidance tailored to exam percentiles, specialization goals, hostel safety, and family budgets.',
                  cta: 'Book Free Counselling →',
                  href: '/counselling',
                },
                {
                  icon: '🤝',
                  title: 'Verified Ownership & Direct Connect',
                  desc: 'Institutions claim and verify their profiles via official email OTP and Super Admin review, ensuring authentic updates and direct admissions desks.',
                  cta: 'Register / Claim Institution →',
                  href: '/institution/register',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-7 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
                >
                  <div>
                    <div className="text-3xl">{card.icon}</div>
                    <h3 className="mt-4 text-lg font-bold text-[#0e1f4d]">{card.title}</h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <Link href={card.href} className="text-xs font-bold text-[#3441d6] hover:underline">
                      {card.cta}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 6: Bottom Resource Directory Card */}
          <div id="team" className="w-full rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h3 className="text-base font-bold text-[#0e1f4d]">Explore AdmissionQuest Resources</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-3 w-full">
              {[
                {
                  title: 'Admissions Guide 2026–27',
                  desc: 'Step-by-step guidance for Engineering, Management & Boarding School admissions.',
                  href: '/admissions',
                },
                {
                  title: 'Top Ranked Institutions Directory',
                  desc: 'Curated rankings and side-by-side comparison across Indian cities.',
                  href: '/top-schools',
                },
                {
                  title: 'Free Student & Parent Advisory',
                  desc: 'Schedule a 1-on-1 session with our senior admissions counsellors.',
                  href: '/counselling',
                },
              ].map((res) => (
                <Link
                  key={res.title}
                  href={res.href}
                  className="rounded-xl border border-slate-200 p-4 transition-all hover:border-[#3441d6] hover:bg-slate-50"
                >
                  <div className="text-sm font-bold text-[#0e1f4d]">{res.title}</div>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">{res.desc}</p>
                </Link>
              ))}
            </div>
          </div>

          {/* Live CMS Entries from Super Admin About Us & Guides CRUD */}
          {cmsEntries.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#3441d6]">
                <Sparkles className="w-4 h-4" /> Featured Editorial Updates
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {cmsEntries.map((entry) => (
                  <article key={entry.id} className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3441d6]">
                      <BookOpen className="w-3.5 h-3.5" /> {entry.kind.replace('_', ' ')}
                    </div>
                    <h3 className="text-lg font-bold text-[#0e1f4d]">{entry.title}</h3>
                    {entry.summary && <p className="text-sm text-slate-600 leading-relaxed">{entry.summary}</p>}
                    {entry.body && (
                      <div className="text-xs text-slate-500 leading-relaxed whitespace-pre-line pt-2 border-t border-slate-100">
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
