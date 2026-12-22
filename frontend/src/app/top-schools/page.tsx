'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ShieldCheck, IndianRupee, Ban, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { FeaturedListingCarousel } from '@/components/FeaturedListingCarousel';
import { NotificationBell } from '@/components/NotificationBell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { buildSimplePageJsonLd } from '@/lib/seo';
import '@/styles/listing-light-theme.css';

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
    <div
      className="min-h-screen flex flex-col text-[#0e2140]"
      style={{
        backgroundColor: '#eef5ff',
        backgroundImage:
          "linear-gradient(180deg, rgba(236, 244, 255, 0.54) 0%, rgba(242, 247, 255, 0.44) 45%, rgba(232, 242, 255, 0.58) 100%), url('/hero/choose-path-crystal-bg.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Unified Shared AdmissionQuest Navigation Header */}
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildSimplePageJsonLd({
              title: 'Top Ranked Colleges & Boarding Schools in India | AdmissionQuest',
              description:
                'Data-driven rankings evaluated by verified fee structures, placement packages, faculty ratios, campus infrastructure, and genuine reviews.',
              path: '/top-schools',
              breadcrumbName: 'Top Schools & Colleges',
              pageType: 'CollectionPage',
              items: lists.slice(0, 20).map((l) => ({ name: l.title, url: `/top-schools/${l.slug}` })),
            })
          ),
        }}
      />

      {/* Band 1: Light Ice-Blue Hero Banner Matching Homepage Theme */}
      <header className="w-full relative overflow-hidden py-5 sm:py-7 bg-gradient-to-br from-[#eef4fd] via-[#f8fbff] to-[#e4efff] border-b border-[#bfdbfe] text-[#0b1e4d]">
        <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[#3b82f6]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-[#0d9488]/10 blur-3xl" />

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 md:px-12 lg:px-16">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3 py-1.5 text-xs font-bold text-[#0b1e4d] hover:border-[#1d4ed8] transition cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3.5 py-1 text-xs font-extrabold text-[#1d4ed8] shadow-2xs">
              <span className="text-[#0d9488]">★</span> Official AdmissionQuest Rankings 2027–28
            </span>
          </div>

          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-[#0b1e4d] m-0"
            style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
          >
            Top Ranked Colleges &amp; Schools in India
          </h1>

          <p className="mt-3 max-w-3xl text-base md:text-[17px] text-[#334e7b] leading-relaxed">
            Data-driven rankings evaluated by verified fee structures, placement packages, faculty ratios, campus infrastructure, and genuine reviews. 100% neutral and transparent.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-[#4d6288] border-t border-[#cbd5e1] pt-4 font-semibold">
            <span className="inline-flex items-center gap-2 text-[#0b1e4d]">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Academic Session: 2027–28
            </span>
            <span className="text-[#cbd5e1]">•</span>
            <span>Audited &amp; Updated: Live PostgreSQL</span>
            <span className="text-[#cbd5e1]">•</span>
            <span className="text-[#1d4ed8] font-bold">Algorithmic Scoring (Zero Sponsored Bias)</span>
          </div>
        </div>
      </header>

      {/* Band 2 & 3: Curated Rankings Grid + Methodology Banner */}
      <main className="flex-1 min-h-[68vh] w-full max-w-[1440px] mx-auto px-4 sm:px-8 md:px-12 lg:px-16 mt-5 sm:mt-6 pb-16">
        <FeaturedListingCarousel mode="boarding_school" />

        {/* Section Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#bfdbfe] pb-5 mt-6">
          <div>
            <h2
              className="text-xl sm:text-2xl font-bold tracking-tight text-[#0b1e4d] m-0"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              Curated Rankings &amp; Top Lists
            </h2>
            <p className="text-sm text-[#4d6288] mt-1 mb-0">
              Explore definitive Top 20 &amp; Top 10 rankings across Engineering, Management, and Boarding Schools.
            </p>
          </div>
          <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#1d4ed8] border border-[#bfdbfe] shadow-2xs">
            {lists.length} Published Lists
          </span>
        </div>

        {/* 3-Column Card Grid */}
        {loading ? (
          <div className="py-12">
            <PortalLoadingLogo inline label="Loading curated rankings..." />
          </div>
        ) : lists.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#bfdbfe] bg-white p-10 text-center text-sm text-[#4d6288] shadow-sm">
            No curated ranking lists published yet. Add lists in Super Admin → Top Institutions &amp; Lists.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {lists.map((item, idx) => (
              <article
                key={item.id}
                className="group flex flex-col justify-between rounded-2xl border border-[#bfdbfe] bg-white p-6 shadow-sm transition-colors duration-200 hover:border-[#1d4ed8] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full px-3 py-1 text-[11px] font-bold border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] capitalize">
                      {item.eyebrow_badge || `${item.city || 'India'} · ${(item.category || 'engineering').replace('_', ' ')}`}
                    </span>
                    <span className="text-xs font-extrabold text-[#4d6288] group-hover:text-[#1d4ed8] transition-colors">
                      #{idx + 1}
                    </span>
                  </div>

                  <h3 className="mt-3.5 text-lg font-bold leading-snug text-[#0b1e4d]">
                    <Link href={`/top-schools/${item.slug}`} className="hover:text-[#1d4ed8] transition-colors no-underline text-[#0b1e4d]">
                      {item.title}
                    </Link>
                  </h3>

                  {item.description && (
                    <p className="mt-2.5 text-sm text-[#334e7b] line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 border-t border-[#e2e8f0] pt-4 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
                    Session {item.session_tag || '2027–28'} · {Array.isArray(item.institutions) ? item.institutions.length : 0} Ranked
                  </span>
                  <Link
                    href={`/top-schools/${item.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8] hover:underline no-underline"
                  >
                    View Rankings <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Band 3: Light Methodology & Consultation CTA Banner */}
        <div className="mt-10 rounded-2xl bg-white p-6 sm:p-8 text-[#0b1e4d] shadow-sm border border-[#bfdbfe] border-l-4 border-l-[#1d4ed8]">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0fdfa] border border-[#99f6e4] px-3 py-1 text-xs font-bold text-[#0f766e] uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" /> 100% Neutral &amp; Audited
              </span>
              <h2
                className="mt-3 text-xl sm:text-2xl md:text-3xl font-bold leading-snug text-[#0b1e4d] m-0"
                style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
              >
                How our neutral institution ranking works
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#334e7b] leading-relaxed max-w-2xl">
                Every AdmissionQuest ranking list is computed using verified academic metrics, audited fee schedules, placement outcomes, campus infrastructure checks, and genuine student reviews.{' '}
                <strong className="text-[#0b1e4d]">We never accept payment to move an institution up in any ranking list.</strong>
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/counselling"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#0b1e4d] text-white px-5 py-2.5 text-xs sm:text-sm font-bold shadow-sm hover:brightness-110 transition no-underline"
                >
                  Book Free Consultation <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#bfdbfe] bg-[#f8fbff] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0b1e4d] hover:border-[#1d4ed8] transition no-underline"
                >
                  Our Verification Story
                </Link>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {[
                {
                  icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
                  bg: 'bg-emerald-50 border-emerald-200',
                  title: 'Mathematical Scoring',
                  desc: 'Objective rubric across academics, placements, and campus quality.',
                },
                {
                  icon: <IndianRupee className="w-4 h-4 text-[#1d4ed8]" />,
                  bg: 'bg-blue-50 border-blue-200',
                  title: 'Itemized Fee Disclosures',
                  desc: 'Tuition, residential hostel, mess, and one-time fees audited upfront.',
                },
                {
                  icon: <Ban className="w-4 h-4 text-rose-600" />,
                  bg: 'bg-rose-50 border-rose-200',
                  title: 'Zero Paid Placements',
                  desc: 'Sponsored promotions in rankings are strictly prohibited.',
                },
              ].map((pill) => (
                <div key={pill.title} className="flex items-start gap-3 rounded-xl bg-[#f8fbff] border border-[#dbeafe] p-3.5">
                  <div className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${pill.bg}`}>
                    {pill.icon}
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#0b1e4d] m-0">{pill.title}</h4>
                    <p className="text-xs text-[#4d6288] mt-0.5 mb-0">{pill.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
