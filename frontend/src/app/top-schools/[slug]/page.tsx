'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '@/lib/api';
import { TicketCard } from '@/components/TicketCard';
import { FeaturedListingCarousel } from '@/components/FeaturedListingCarousel';
import { SiteFooter } from '@/components/SiteFooter';
import { NotificationBell } from '@/components/NotificationBell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { DEFAULT_FEE_TIERS, fetchFeeTiers, type FeeTierOption } from '@/lib/feeTiers';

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
  const [readMoreExpanded, setReadMoreExpanded] = useState(false);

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
    <div className="min-h-screen flex flex-col bg-[#0c2042] text-slate-100">
      {/* Sticky Top Navbar (matches /colleges?section=management) */}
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
            <button
              type="button"
              onClick={() => router.back()}
              className="px-3 py-1.5 rounded-xl border border-white/20 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              ← Back
            </button>
            <Link href="/login" className="px-3.5 py-2 rounded-xl border border-blue-400/35 text-xs font-semibold text-white hover:bg-white/10">
              Login
            </Link>
            <Link href="/register" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-sm">
              Get Started <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Compact Listing Hero Header with SEO Title & Description */}
      <section className="border-b border-blue-400/15 bg-gradient-to-b from-[#071436] to-[#0c2042] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Link href="/top-schools" className="inline-flex items-center gap-1.5 text-cyan-300 font-semibold hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" /> All Curated Lists
            </Link>
            <span className="text-white/30">•</span>
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-semibold text-[11px]">
              {list?.eyebrow_badge || (list?.city ? `${list.city} Rankings` : 'Curated Rankings')}
            </span>
            <span className="text-slate-400">Session {list?.session_tag || '2027–28'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            {list?.seo_title || list?.title || 'Curated Rankings List'}
          </h1>
          <p className="text-sm text-slate-300 max-w-4xl leading-relaxed">
            {list?.seo_description || list?.description || 'Explore verified fees, ratings, and admission details.'}
          </p>
        </div>
      </section>

      {/* Listing Layout: Left Filter Sidebar + Right TicketCard Results */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-10">
        {loading ? (
          <PortalLoadingLogo inline light label="Loading curated rankings..." />
        ) : !list ? (
          <div className="bg-[#08193d] border border-blue-400/20 rounded-2xl p-10 text-center text-sm text-slate-300">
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
              <aside className="bg-[#08193d] border border-blue-400/20 rounded-2xl p-5 space-y-5 lg:sticky lg:top-20">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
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
                      className="text-[11px] font-semibold text-rose-300 hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1.5">Search Institution</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Name, city, board..."
                      className="w-full rounded-xl bg-[#0b1f44] border border-white/15 pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {states.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1.5">State</label>
                    <select
                      value={stateFilter}
                      onChange={(e) => {
                        setStateFilter(e.target.value);
                        setCityFilter('');
                      }}
                      className="w-full rounded-xl bg-[#0b1f44] border border-white/15 px-3 py-2 text-xs text-white"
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
                    <label className="block text-[11px] font-bold text-slate-300 mb-1.5">City</label>
                    <select
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value)}
                      className="w-full rounded-xl bg-[#0b1f44] border border-white/15 px-3 py-2 text-xs text-white"
                    >
                      <option value="">All Cities</option>
                      {cities.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1.5">Budget Bracket</label>
                  <div className="flex flex-col gap-1.5 text-xs">
                    {[['', 'All Budgets'], ...feeTiers.map((t) => [t.slug, t.label])].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setBudgetFilter(val)}
                        className={`text-left px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                          budgetFilter === val
                            ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-bold'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>

              {/* Right Listing Column */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#08193d] border border-blue-400/20 rounded-xl px-4 py-3 text-xs">
                  <span className="font-semibold text-slate-200">
                    Showing <strong className="text-cyan-300">{filteredInstitutions.length}</strong> of {rankedInstitutions.length} ranked institutions
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Sort by:</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="rounded-lg bg-[#0b1f44] border border-white/15 px-2.5 py-1 text-xs text-white"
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
                  <div className="bg-[#08193d] border border-blue-400/20 rounded-2xl p-10 text-center text-sm text-slate-300">
                    No institutions match your current filters.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredInstitutions.map((inst) => (
                      <TicketCard
                        key={`${inst.kind || 'college'}-${inst.slug || inst.id}`}
                        id={Number(inst.id || 0)}
                        href={inst.kind === 'boarding_school' ? `/boarding-school/${inst.slug}` : `/college/${inst.slug}`}
                        slug={inst.slug}
                        name={inst.name}
                        city={inst.city || 'India'}
                        state={inst.state || ''}
                        rankLabel={`#${inst._curatedRank}`}
                        rating={Number(inst.rating || 0) || undefined}
                        feeText={inst.fee_display || undefined}
                        chips={[inst.type_label, inst.boards].filter(Boolean)}
                        isFeatured={Boolean(inst.featured)}
                        isVerified={Boolean(inst.is_verified)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Related Tables (Editable from Super Admin Panel) */}
            {relatedTables.length > 0 && (
              <section className="space-y-5">
                {relatedTables.map((tbl, idx) => (
                  <div key={idx} className="bg-[#08193d] border border-blue-400/20 rounded-2xl p-6 space-y-3 shadow-lg">
                    <h2 className="text-lg font-extrabold text-white">{tbl.title}</h2>
                    <div className="overflow-x-auto rounded-xl border border-white/10">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white/10 text-cyan-200 font-bold">
                          <tr>
                            {(tbl.columns || []).map((col, ci) => (
                              <th key={ci} className="px-4 py-3 whitespace-nowrap">{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10 text-slate-200">
                          {(tbl.rows || []).map((row, ri) => (
                            <tr key={ri} className="hover:bg-white/5">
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
              </section>
            )}

            {/* SEO Content Paragraph with Read More / Read Less (full text stays in DOM for Google SEO) */}
            {seoParagraph && (
              <section className="bg-[#08193d] border border-blue-400/20 rounded-2xl p-6 space-y-3 shadow-lg">
                <h2 className="text-lg font-extrabold text-white">
                  About {list?.title || 'This Ranking List'}
                </h2>
                <div
                  className={`text-sm text-slate-300 leading-relaxed whitespace-pre-line transition-all ${
                    readMoreExpanded ? '' : 'line-clamp-4'
                  }`}
                >
                  {seoParagraph}
                </div>
                {seoParagraph.length > 260 && (
                  <button
                    type="button"
                    onClick={() => setReadMoreExpanded((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    {readMoreExpanded ? (
                      <>Read Less <ChevronUp className="w-3.5 h-3.5" /></>
                    ) : (
                      <>Read More <ChevronDown className="w-3.5 h-3.5" /></>
                    )}
                  </button>
                )}
              </section>
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
