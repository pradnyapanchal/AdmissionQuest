'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { TicketCard } from '@/components/TicketCard';
import { FeaturedListingCarousel } from '@/components/FeaturedListingCarousel';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { buildSimplePageJsonLd } from '@/lib/seo';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import '@/styles/listing-light-theme.css';

interface RelatedTable {
  title: string;
  columns: string[];
  rows: string[][];
}

export default function TopListDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = String(params?.slug || '');
  const [list, setList] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    document.body.classList.add('aq-listing-light');
    return () => {
      document.body.classList.remove('aq-listing-light');
    };
  }, []);

  useEffect(() => {
    api
      .get(`/sections/top-lists/?_t=${Date.now()}`)
      .then((res) => {
        const rows = Array.isArray(res.data) ? res.data : res.data?.results || [];
        const match = rows.find((r: any) => r.slug === slug) || rows[0] || null;
        setList(match);
        if (match?.seo_title || match?.title) {
          document.title = match.seo_title || `${match.title} | AdmissionQuest`;
        }
      })
      .catch(() => setList(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const rankedInstitutions: any[] = useMemo(() => {
    const raw = Array.isArray(list?.institutions) && list.institutions.length > 0
      ? list.institutions
      : Array.isArray(list?.items) && list.items.length > 0
        ? list.items
        : [];
    return raw.map((item: any, idx: number) => ({ ...item, _curatedRank: idx + 1 }));
  }, [list]);

  const relatedTables: RelatedTable[] = useMemo(
    () => (Array.isArray(list?.related_tables) ? list.related_tables.filter((t: any) => t && t.title) : []),
    [list]
  );

  const seoParagraph = String(list?.bottom_content || list?.seo_description || list?.description || '').trim();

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
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildSimplePageJsonLd({
              title: list?.seo_title || list?.title || 'Top Ranked Institutions | AdmissionQuest',
              description: seoParagraph || 'Curated ranking of verified colleges and boarding schools in India.',
              path: `/top-schools/${slug}`,
              breadcrumbName: list?.title || 'Top Schools List',
              pageType: 'CollectionPage',
              items: rankedInstitutions.slice(0, 20).map((inst: any) => ({
                name: inst.name,
                url: getInstitutionProfilePath({ kind: inst._kind || inst.kind, sections: inst.sections, slug: inst.slug }),
              })),
            })
          ),
        }}
      />

      {/* Compact Light Listing Hero Header */}
      <header className="border-b border-[#bfdbfe] bg-gradient-to-br from-[#eef4fd] via-[#f8fbff] to-[#e4efff] py-5 sm:py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3.5 py-1 text-xs font-bold text-[#0b1e4d] hover:border-[#1d4ed8] transition cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <Link href="/top-schools" className="inline-flex items-center gap-1 text-[#1d4ed8] font-bold hover:underline no-underline">
              All Curated Lists
            </Link>
            <span className="text-[#94a3b8]">•</span>
            <span className="px-3 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] font-extrabold text-[11px]">
              {list?.eyebrow_badge || (list?.city ? `${list.city} Rankings` : 'Curated Rankings')}
            </span>
            <span className="text-[#4d6288] font-semibold">Session {list?.session_tag || '2027–28'}</span>
          </div>
          <div className="border-l-4 border-[#1d4ed8] pl-4">
            <h1
              className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#0b1e4d] tracking-tight m-0"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              {list?.seo_title || list?.title || 'Curated Rankings List'}
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#334e7b] max-w-4xl leading-relaxed mb-0">
              {list?.seo_description || list?.description || 'Explore verified fees, ratings, and admission details.'}
            </p>
          </div>
        </div>
      </header>

      {/* Listing Layout: Left Filter Sidebar + Right Single-Column TicketCard Results */}
      <main className="flex-1 min-h-[68vh] max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        {loading ? (
          <PortalLoadingLogo inline label="Loading curated rankings..." />
        ) : !list ? (
          <div className="bg-white border border-[#bfdbfe] rounded-2xl p-10 text-center text-sm text-[#4d6288] shadow-sm">
            Ranking list not found.
          </div>
        ) : (
          <>
            <FeaturedListingCarousel
              mode={list.category === 'boarding_school' ? 'boarding_school' : 'colleges'}
              section={list.category === 'boarding_school' ? '' : (list.category || '')}
              state={list.state || ''}
              city={list.city || ''}
            />

            {/* Full-Width 2-Column Ranked Institutions Grid */}
            {rankedInstitutions.length === 0 ? (
              <div className="bg-white border border-[#bfdbfe] rounded-2xl p-10 text-center text-sm text-[#4d6288] shadow-sm">
                No ranked institutions published in this list yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {rankedInstitutions.map((inst, idx) => {
                  const accents = [
                    { border: '#1d4ed8', soft: 'rgba(29,78,216,0.14)', topArc: false },
                    { border: '#0d9488', soft: 'rgba(13,148,136,0.14)', topArc: true },
                    { border: '#2563eb', soft: 'rgba(37,99,235,0.14)', topArc: true },
                    { border: '#0284c7', soft: 'rgba(2,132,199,0.14)', topArc: false },
                  ];
                  const acc = accents[idx % accents.length];
                  return (
                    <div
                      key={`${inst.kind || 'college'}-${inst.slug || inst.id}`}
                      className="group relative p-2 rounded-[26px] border border-[#0b1e4d]/20 bg-white/45 transition-all duration-300"
                      style={{ boxShadow: `0 14px 30px -16px ${acc.soft}` }}
                    >
                      {acc.topArc ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-[2px] -left-[2px] w-14 h-14 rounded-tl-[26px] border-t-[4px] border-l-[4px]"
                          style={{ borderColor: acc.border }}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-[2px] -left-[2px] w-14 h-14 rounded-bl-[26px] border-b-[4px] border-l-[4px]"
                          style={{ borderColor: acc.border }}
                        />
                      )}
                      {acc.topArc ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-[2px] -right-[2px] w-12 h-12 rounded-br-[26px] border-b-[4px] border-r-[4px] opacity-75"
                          style={{ borderColor: acc.border }}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-[2px] -right-[2px] w-12 h-12 rounded-tr-[26px] border-t-[4px] border-r-[4px] opacity-75"
                          style={{ borderColor: acc.border }}
                        />
                      )}
                      <div className="relative z-10">
                        <TicketCard
                          id={Number(inst.id || 0)}
                          href={getInstitutionProfilePath({ kind: inst.kind || inst._kind, sections: inst.sections, slug: inst.slug })}
                          slug={inst.slug}
                          name={inst.name}
                          city={inst.city || 'India'}
                          state={inst.state || ''}
                          rankLabel={`Rank #${inst._curatedRank}`}
                          rating={Number(inst.rating || 0) || undefined}
                          feeText={inst.fee_display || undefined}
                          imageUrl={inst.cover_image || inst.cover_image_url}
                          chips={[inst.type_label, inst.boards].filter(Boolean)}
                          shortDescription={inst.short_description || inst.description}
                          isFeatured={Boolean(inst.featured)}
                          isVerified={Boolean(inst.is_verified)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Related Tables (Editable from Super Admin Panel) */}
            {relatedTables.length > 0 && (
              <div className="space-y-5">
                {relatedTables.map((tbl, idx) => (
                  <div key={idx} className="bg-white border border-[#bfdbfe] rounded-2xl p-6 space-y-3 shadow-sm">
                    <h2 className="text-lg font-bold text-[#0b1e4d]">{tbl.title}</h2>
                    <div className="overflow-x-auto rounded-xl border border-[#dbeafe]">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-gradient-to-r from-[#0d2244] via-[#153466] to-[#0d2244] text-white font-bold">
                          <tr>
                            {(tbl.columns || []).map((col, ci) => (
                              <th key={ci} className="px-4 py-3 whitespace-nowrap">{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#dbeafe] text-[#334e7b]">
                          {(tbl.rows || []).map((row, ri) => (
                            <tr key={ri} className={ri % 2 === 0 ? 'bg-white' : 'bg-[#f8fbff]'}>
                              {(tbl.columns || []).map((_, ci) => (
                                <td key={ci} className="px-4 py-2.5">{row[ci] || '—'}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Full SEO Content Block */}
            {seoParagraph && (
              <div className="bg-white border border-[#bfdbfe] border-l-4 border-l-[#1d4ed8] rounded-2xl p-6 space-y-3 shadow-sm">
                <h2 className="text-lg font-bold text-[#0b1e4d] m-0">
                  About {list?.title || 'This Ranking List'}
                </h2>
                <div className="text-sm sm:text-base text-[#334e7b] leading-relaxed whitespace-pre-line">
                  {seoParagraph}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
