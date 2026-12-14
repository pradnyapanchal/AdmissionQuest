'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ShieldCheck, IndianRupee, Ban, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { SiteFooter } from '@/components/SiteFooter';
import { FeaturedListingCarousel } from '@/components/FeaturedListingCarousel';
import { NotificationBell } from '@/components/NotificationBell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';

interface TopList {
  id: number | string;
  title: string;
  slug: string;
  category?: string;
  city?: string;
  eyebrow_badge?: string;
  session_tag?: string;
  description?: string;
  institutions?: Array<{ id?: number | string; name?: string; slug?: string }>;
}

export default function TopSchoolsPage() {
  const router = useRouter();
  const [lists, setLists] = useState<TopList[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/sections/top-lists/?_t=${Date.now()}`)
      .then((res) => {
        const data: TopList[] = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLists(data.filter((x: any) => x.is_active !== false));
      })
      .catch(() => setLists([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0c2042] text-slate-100">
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
            <Link href="/about" className="hover:text-[#7db4ff] transition-colors">About Us</Link>
            <Link href="/top-schools" className="text-[#7db4ff] font-semibold">Top Schools</Link>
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

      {/* Band 1: Full-Bleed Dark Navy Hero Banner */}
      <section
        className="w-full shadow-md relative overflow-hidden pt-8 pb-14 md:pt-10 md:pb-20 text-white bg-cover bg-center"
        style={{
          backgroundImage:
            'linear-gradient(to bottom, rgba(7, 20, 54, 0.92), rgba(4, 13, 31, 0.97)), url("https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1600&q=80")',
        }}
      >
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-blue-600/15 blur-3xl" />

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 md:px-12 lg:px-16">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <span className="text-white/30 text-xs hidden sm:inline">|</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/15 backdrop-blur-md px-3.5 py-1 text-[11px] font-semibold text-cyan-200">
              <span className="text-teal-300">★</span> Official AdmissionQuest Rankings 2027–28
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight text-white">
            Top Ranked Colleges &amp; Schools in India
          </h1>

          <p className="mt-3 max-w-3xl text-sm sm:text-base md:text-lg text-slate-200 leading-relaxed">
            Data-driven rankings evaluated by verified fee structures, placement packages, faculty ratios, campus infrastructure, and genuine reviews. 100% neutral and transparent.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-300 border-t border-white/15 pt-4 font-medium">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Academic Session: 2027–28
            </span>
            <span className="text-white/30">•</span>
            <span>Audited &amp; Updated: Live PostgreSQL</span>
            <span className="text-white/30">•</span>
            <span className="text-cyan-300 font-semibold">Algorithmic Scoring (Zero Sponsored Bias)</span>
          </div>
        </div>
      </section>

      {/* Band 2 & 3: Curated Rankings Grid + Methodology Banner */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 md:px-12 lg:px-16 mt-8 sm:mt-10 pb-24">
        <FeaturedListingCarousel mode="boarding_school" />

        {/* Section Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-400/20 pb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Curated Rankings &amp; Top Lists
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Explore definitive Top 20 &amp; Top 10 rankings across Engineering, Management, and Boarding Schools.
            </p>
          </div>
          <span className="rounded-full bg-[#112b57] px-3.5 py-1.5 text-xs font-semibold text-cyan-300 border border-blue-400/30">
            {lists.length} Published Lists
          </span>
        </div>

        {/* 3-Column Card Grid */}
        {loading ? (
          <div className="py-12">
            <PortalLoadingLogo inline light label="Loading curated rankings..." />
          </div>
        ) : lists.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-blue-400/20 bg-[#112b57] p-10 text-center text-sm text-slate-300">
            No curated ranking lists published yet. Add lists in Super Admin → Top Institutions &amp; Lists.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {lists.map((item, idx) => (
              <article
                key={item.id}
                className="group flex flex-col justify-between rounded-2xl border border-blue-400/20 bg-[#112b57] p-6 shadow-lg transition-all duration-200 hover:-translate-y-1 hover:border-cyan-400/60 hover:shadow-cyan-950/30"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md px-2.5 py-1 text-[0.7rem] font-bold border border-cyan-400/30 bg-cyan-500/10 text-cyan-300 capitalize">
                      {item.eyebrow_badge || `${item.city || 'India'} · ${(item.category || 'engineering').replace('_', ' ')}`}
                    </span>
                    <span className="text-xs font-bold text-slate-400 group-hover:text-cyan-300 transition-colors">
                      #{idx + 1}
                    </span>
                  </div>

                  <h3 className="mt-3.5 text-base sm:text-lg font-bold leading-snug text-white">
                    <Link href={`/top-schools/${item.slug}`} className="hover:text-[#7db4ff] transition-colors">
                      {item.title}
                    </Link>
                  </h3>

                  {item.description && (
                    <p className="mt-2.5 text-xs sm:text-sm text-slate-300 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 border-t border-blue-400/15 pt-4 flex items-center justify-between gap-2">
                  <span className="text-[0.72rem] font-semibold px-2.5 py-1 rounded-md border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
                    Session {item.session_tag || '2027–28'} · {Array.isArray(item.institutions) ? item.institutions.length : 0} Ranked
                  </span>
                  <Link
                    href={`/top-schools/${item.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 group-hover:translate-x-1 transition-transform"
                  >
                    View Rankings <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Band 3: Methodology & Consultation CTA Banner */}
        <section className="mt-12 rounded-2xl bg-gradient-to-br from-[#112b57] via-[#0c2352] to-[#0a2d4f] p-6 sm:p-8 text-white shadow-xl border border-cyan-400/25">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 border border-teal-400/35 px-3 py-1 text-[11px] font-bold text-teal-300 uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" /> 100% Neutral &amp; Audited
              </span>
              <h2 className="mt-3 text-xl sm:text-2xl md:text-3xl font-extrabold leading-snug text-white">
                How our neutral institution ranking works
              </h2>
              <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                Every AdmissionQuest ranking list is computed using verified academic metrics, audited fee schedules, placement outcomes, campus infrastructure checks, and genuine student reviews.{' '}
                <strong className="text-white">We never accept payment to move an institution up in any ranking list.</strong>
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/counselling"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white px-5 py-2.5 text-xs font-bold shadow-md hover:brightness-110 transition"
                >
                  Book Free Consultation <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15 transition"
                >
                  Our Verification Story
                </Link>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {[
                {
                  icon: <CheckCircle2 className="w-4 h-4 text-emerald-300" />,
                  bg: 'bg-emerald-500/15 border-emerald-400/30',
                  title: 'Mathematical Scoring',
                  desc: 'Objective rubric across academics, placements, and campus quality.',
                },
                {
                  icon: <IndianRupee className="w-4 h-4 text-cyan-300" />,
                  bg: 'bg-cyan-500/15 border-cyan-400/30',
                  title: 'Itemized Fee Disclosures',
                  desc: 'Tuition, residential hostel, mess, and one-time fees audited upfront.',
                },
                {
                  icon: <Ban className="w-4 h-4 text-rose-300" />,
                  bg: 'bg-rose-500/15 border-rose-400/30',
                  title: 'Zero Paid Placements',
                  desc: 'Sponsored promotions in rankings are strictly prohibited.',
                },
              ].map((pill) => (
                <div key={pill.title} className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs">
                  <div className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${pill.bg}`}>
                    {pill.icon}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{pill.title}</h4>
                    <p className="text-[11px] text-slate-300 mt-0.5">{pill.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
