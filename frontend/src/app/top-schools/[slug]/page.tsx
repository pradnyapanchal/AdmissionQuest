'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '@/lib/api';
import { TicketCard } from '@/components/TicketCard';
import { FeaturedListingCarousel } from '@/components/FeaturedListingCarousel';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { DEFAULT_FEE_TIERS, fetchFeeTiers, type FeeTierOption } from '@/lib/feeTiers';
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
  const [feeTiers, setFeeTiers] = useState<FeeTierOption[]>(DEFAULT_FEE_TIERS);

  // Listing-page style interactive filters (matching /colleges?section=management)
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [budgetFilter, setBudgetFilter] = useState('');
  const [sortBy, setSortBy] = useState<'rank' | 'rating' | 'fee_low' | 'fee_high' | 'name'>('rank');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    document.body.classList.add('aq-listing-light');
    return () => {
      document.body.classList.remove('aq-listing-light');
    };
  }, []);

  useEffect(() => {
    fetchFeeTiers().then(setFeeTiers);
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
    if (Array.isArray(list?.institutions) && list.institutions.length > 0) return list.institutions;
    if (Array.isArray(list?.items) && list.items.length > 0) return list.items;
    return [];
  }, [list]);

  const states = useMemo(
    () => Array.from(new Set(rankedInstitutions.map((i) => String(i.state || '').trim()).filter(Boolean))).sort(),
    [rankedInstitutions]
  );

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          rankedInstitutions
            .filter((i) => !stateFilter || String(i.state || '').trim().toLowerCase() === stateFilter.toLowerCase())
            .map((i) => String(i.city || '').trim())
            .filter(Boolean)
        )
      ).sort(),
    [rankedInstitutions, stateFilter]
  );

  const filteredInstitutions = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = rankedInstitutions.map((item, idx) => ({ ...item, _curatedRank: idx + 1 }));
    if (q) {
      rows = rows.filter((r) =>
        `${r.name || ''} ${r.city || ''} ${r.state || ''} ${r.boards || ''} ${r.type_label || ''}`
          .toLowerCase()
          .includes(q)
      );
    }
    if (stateFilter) {
      rows = rows.filter((r) => String(r.state || '').trim().toLowerCase() === stateFilter.toLowerCase());
    }
    if (cityFilter) {
      rows = rows.filter((r) => String(r.city || '').trim().toLowerCase() === cityFilter.toLowerCase());
    }
    if (budgetFilter) {
      rows = rows.filter((r) => {
        const fee = Number(r.fee_num || 0);
        if (!fee || fee >= 9999999) return false;
        if (budgetFilter === 'low' || budgetFilter === 'under_1l') return fee <= 200000;
        if (budgetFilter === 'average' || budgetFilter === '1_3l') return fee > 200000 && fee <= 500000;
        if (budgetFilter === 'elite' || budgetFilter === '3l_plus') return fee > 500000;
        return true;
      });
    }
    if (sortBy === 'rating') rows.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    else if (sortBy === 'fee_low') rows.sort((a, b) => Number(a.fee_num || 9999999) - Number(b.fee_num || 9999999));
    else if (sortBy === 'fee_high') rows.sort((a, b) => (b.fee_num >= 9999999 ? 0 : b.fee_num) - (a.fee_num >= 9999999 ? 0 : a.fee_num));
    else if (sortBy === 'name') rows.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    return rows;
  }, [rankedInstitutions, search, stateFilter, cityFilter, budgetFilter, sortBy]);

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

            <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-start">
              {/* Left Filter Sidebar */}
              <aside className="bg-white border border-[#bfdbfe] rounded-2xl p-5 space-y-5 lg:sticky lg:top-[128px] shadow-sm text-[#0b1e4d]">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#0b1e4d] flex items-center gap-1.5 m-0">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#1d4ed8]" /> Filters
                  </h2>
                  {(search || stateFilter || cityFilter || budgetFilter || sortBy !== 'rank') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setStateFilter('');
                        setCityFilter('');
                        setBudgetFilter('');
                        setSortBy('rank');
                      }}
                      className="text-[11px] font-bold text-[#1d4ed8] hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#334e7b] mb-1.5">Search Institution</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Name, city, board..."
                      className="w-full rounded-xl bg-[#f8fbff] border border-[#cbd5e1] pl-8 pr-3 py-2 text-xs text-[#0b1e4d] placeholder:text-slate-400 outline-none focus:border-[#1d4ed8]"
                    />
                  </div>
                </div>

                {states.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#334e7b] mb-1.5">State</label>
                    <select
                      value={stateFilter}
                      onChange={(e) => {
                        setStateFilter(e.target.value);
                        setCityFilter('');
                      }}
                      className="w-full rounded-xl bg-[#f8fbff] border border-[#cbd5e1] px-3 py-2 text-xs text-[#0b1e4d]"
                    >
                      <option value="">All States</option>
                      {states.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                )}

                {cities.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#334e7b] mb-1.5">City</label>
                    <select
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value)}
                      className="w-full rounded-xl bg-[#f8fbff] border border-[#cbd5e1] px-3 py-2 text-xs text-[#0b1e4d]"
                    >
                      <option value="">All Cities</option>
                      {cities.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-[#334e7b] mb-1.5">Budget Bracket</label>
                  <div className="flex flex-col gap-1.5 text-xs">
                    {[['', 'All Budgets'], ...feeTiers.map((t) => [t.slug, t.label])].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setBudgetFilter(val)}
                        className={`text-left px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                          budgetFilter === val
                            ? 'bg-[#eff6ff] border-[#1d4ed8] text-[#1d4ed8] font-bold'
                            : 'bg-[#f8fbff] border-[#e2e8f0] text-[#334e7b] hover:border-[#93c5fd]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>

              {/* Right Listing Column (Original Single-Column TicketCard with Outer Corner-Arc Border) */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#bfdbfe] rounded-xl px-4 py-3 text-xs shadow-2xs">
                  <span className="font-semibold text-[#334e7b]">
                    Showing <strong className="text-[#1d4ed8]">{filteredInstitutions.length}</strong> of {rankedInstitutions.length} ranked institutions
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#4d6288] font-semibold">Sort by:</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="rounded-lg bg-[#f8fbff] border border-[#cbd5e1] px-2.5 py-1 text-xs font-semibold text-[#0b1e4d]"
                    >
                      <option value="rank">Curated Rank (#1–#N)</option>
                      <option value="rating">Highest Rating</option>
                      <option value="fee_low">Lowest Fee</option>
                      <option value="fee_high">Highest Fee</option>
                      <option value="name">Name (A–Z)</option>
                    </select>
                  </div>
                </div>

                {filteredInstitutions.length === 0 ? (
                  <div className="bg-white border border-[#bfdbfe] rounded-2xl p-10 text-center text-sm text-[#4d6288] shadow-sm">
                    No institutions match your current filters.
                  </div>
                ) : (
                  <div className="gr listing-one-col">
                    {filteredInstitutions.map((inst, idx) => {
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
                              href={inst.kind === 'boarding_school' ? `/boarding-school/${inst.slug}` : `/college/${inst.slug}`}
                              slug={inst.slug}
                              name={inst.name}
                              city={inst.city || 'India'}
                              state={inst.state || ''}
                              rankLabel={`#${inst._curatedRank}`}
                              rating={Number(inst.rating || 0) || undefined}
                              feeText={inst.fee_display || undefined}
                              imageUrl={inst.cover_image || inst.cover_image_url}
                              chips={[inst.type_label, inst.boards].filter(Boolean)}
                              isFeatured={Boolean(inst.featured)}
                              isVerified={Boolean(inst.is_verified)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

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
