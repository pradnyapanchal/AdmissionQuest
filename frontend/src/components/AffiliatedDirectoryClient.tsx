'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, GraduationCap, MapPin, Search } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export interface AffiliatedBoardTab {
  slug: string;
  name: string;
  count: number;
}

export interface AffiliatedItem {
  name: string;
  slug: string;
  count: number;
  top_cities?: string[];
  state?: string;
}

interface Props {
  boardSlug: string;
  boardLabel: string;
  scope: 'state' | 'city';
  totalSchools: number;
  boards: AffiliatedBoardTab[];
  items: AffiliatedItem[];
}

export const AffiliatedDirectoryClient: React.FC<Props> = ({
  boardSlug,
  boardLabel,
  scope,
  totalSchools,
  boards,
  items,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.state || '').toLowerCase().includes(q) ||
        (item.top_cities || []).some((c) => c.toLowerCase().includes(q))
    );
  }, [items, query]);

  const scopeTitle = scope === 'state' ? 'State Wise' : 'City Wise';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#f4f8ff] via-white to-[#eef5ff] text-[#0b1e4d]">
      <SiteHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-24 pb-16 space-y-8">
        {/* Hero Header */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1e4d] via-[#133278] to-[#1d4ed8] text-white p-6 sm:p-10 shadow-xl shadow-[#0b1e4d]/15">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 w-56 h-56 rounded-full bg-[#60a5fa]/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#bfdbfe]">
                <Link href="/" className="hover:text-white transition no-underline text-[#bfdbfe]">
                  Home
                </Link>
                <span>/</span>
                <Link href="/boarding-schools" className="hover:text-white transition no-underline text-[#bfdbfe]">
                  Boarding Schools
                </Link>
                <span>/</span>
                <span className="text-white">{scopeTitle} {boardLabel} Boarding Schools</span>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-[#dbeafe]">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Boarding Schools Geography &bull; {boardLabel}</span>
                {totalSchools > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-white text-[#0b1e4d] font-extrabold">
                    {totalSchools.toLocaleString()} Schools
                  </span>
                )}
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white m-0 leading-tight"
                style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
              >
                {scopeTitle} {boardLabel} Boarding Schools
              </h1>

              <p className="text-sm sm:text-base text-[#dbeafe] leading-relaxed m-0 max-w-2xl">
                Explore verified {boardLabel} affiliated residential and day-cum-boarding schools across India{' '}
                {scope === 'state' ? 'by state' : 'by city'}. Select a {scope} below to view fees, facilities, and admissions.
              </p>
            </div>

            {/* State Wise / City Wise Toggle */}
            <div className="inline-flex items-center p-1.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 self-start lg:self-end shrink-0">
              <Link
                href={`/affiliated/${boardSlug}/state`}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all no-underline ${
                  scope === 'state'
                    ? 'bg-white text-[#0b1e4d] shadow-md'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                State Wise
              </Link>
              <Link
                href={`/affiliated/${boardSlug}/city`}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all no-underline ${
                  scope === 'city'
                    ? 'bg-white text-[#0b1e4d] shadow-md'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                City Wise
              </Link>
            </div>
          </div>
        </section>

        {/* Dynamic Board Tabs + Search */}
        <section className="rounded-2xl bg-white/90 backdrop-blur border border-[#bfdbfe] p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {boards.map((b) => {
              const active = b.slug === boardSlug;
              return (
                <Link
                  key={b.slug}
                  href={`/affiliated/${b.slug}/${scope}`}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all duration-200 no-underline ${
                    active
                      ? 'bg-gradient-to-r from-[#0b1e4d] to-[#1d4ed8] border-[#1d4ed8] text-white shadow-md shadow-[#1d4ed8]/20'
                      : 'bg-[#f8fbff] border-[#bfdbfe] text-[#0b1e4d] hover:border-[#1d4ed8] hover:bg-[#eff6ff]'
                  }`}
                >
                  <span>{b.name} Schools</span>
                  {b.count > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active ? 'bg-white/20 text-white' : 'bg-[#dbeafe] text-[#1e40af]'
                      }`}
                    >
                      {b.count}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#4d6288] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${scope} or hub...`}
              className="w-full rounded-xl bg-[#f8fbff] border border-[#bfdbfe] pl-10 pr-4 py-2.5 text-sm text-[#0b1e4d] placeholder-[#64748b] outline-none focus:border-[#1d4ed8] focus:bg-white transition"
            />
          </div>
        </section>

        {/* State / City Cards Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#bfdbfe] p-12 text-center space-y-3 shadow-sm">
            <p className="text-base font-bold text-[#0b1e4d] m-0">
              No {scope}s match {query ? `“${query}”` : 'your selection'} for {boardLabel} boarding schools.
            </p>
            <p className="text-xs text-[#4d6288] m-0">
              Try another board tab above or browse all boarding schools directly.
            </p>
            <div className="pt-2">
              <Link
                href={`/boarding-schools?board=${encodeURIComponent(boardLabel)}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1d4ed8] text-white text-xs font-bold hover:bg-[#0b1e4d] transition no-underline"
              >
                Browse All {boardLabel} Boarding Schools
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filtered.map((item) => {
              const targetHref = item.slug
                ? scope === 'state'
                  ? `/boarding-school-available-in-${item.slug}`
                  : `/boarding-school-in-${item.slug}`
                : `/boarding-schools?${scope}=${encodeURIComponent(item.name)}`;
              const subtitle =
                scope === 'state'
                  ? item.top_cities && item.top_cities.length > 0
                    ? item.top_cities.join(', ')
                    : 'Multiple Boarding Hubs'
                  : item.state || 'India';

              return (
                <Link
                  key={`${item.slug}-${item.name}`}
                  href={targetHref}
                  className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-[#f8fbff] to-[#ebf3ff] border border-[#bfdbfe] hover:border-[#1d4ed8] p-5 flex flex-col justify-between gap-4 shadow-xs hover:shadow-xl hover:shadow-[#1d4ed8]/10 hover:-translate-y-1 transition-all duration-300 no-underline"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2
                      className="text-lg font-bold text-[#0b1e4d] group-hover:text-[#1d4ed8] transition-colors m-0 leading-snug"
                      style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                    >
                      {item.name}
                    </h2>
                    <span className="w-8 h-8 rounded-full bg-[#eff6ff] group-hover:bg-[#1d4ed8] text-[#1d4ed8] group-hover:text-white flex items-center justify-center shrink-0 transition-all duration-300">
                      <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </span>
                  </div>

                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#eff6ff] border border-[#bfdbfe] text-xs font-extrabold text-[#1d4ed8]">
                      {scope === 'state' ? <Building2 className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                      <span>
                        {item.count > 0 ? `${item.count} ${boardLabel} Schools` : `${boardLabel} Boarding`}
                      </span>
                    </span>
                    <p className="text-xs font-medium text-[#4d6288] m-0 truncate" title={subtitle}>
                      {subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
};
