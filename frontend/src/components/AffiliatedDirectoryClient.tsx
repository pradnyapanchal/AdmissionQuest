'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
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
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#f5f9ff] via-white to-[#f0f6ff] text-[#0b1e4d]">
      <SiteHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-20 pb-14 space-y-6">
        {/* Clean Compact Header Row (matching reference layout in AdmissionQuest Navy/Blue theme) */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
          <div className="space-y-1.5 max-w-2xl">
            <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#64748b]">
              <Link href="/" className="hover:text-[#1d4ed8] transition no-underline text-[#64748b]">
                Home
              </Link>
              <span>/</span>
              <Link href="/boarding-schools" className="hover:text-[#1d4ed8] transition no-underline text-[#64748b]">
                Boarding Schools
              </Link>
              <span>/</span>
              <span className="text-[#1d4ed8] font-semibold">
                {scopeTitle} {boardLabel} Boarding Schools
              </span>
            </nav>

            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#1d4ed8]">
              BOARDING SCHOOLS GEOGRAPHY &bull; {boardLabel.toUpperCase()}
              {totalSchools > 0 ? ` (${totalSchools.toLocaleString()} SCHOOLS)` : ''}
            </div>

            <h1
              className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0b1e4d] m-0 leading-tight"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              {scopeTitle} {boardLabel} Boarding Schools
            </h1>

            <p className="text-sm text-[#475569] m-0 leading-relaxed">
              Explore verified {boardLabel} affiliated residential and day-cum-boarding schools across India{' '}
              {scope === 'state' ? 'by state' : 'by city'}.
            </p>
          </div>

          {/* State Wise / City Wise Toggle */}
          <div className="inline-flex items-center p-1 rounded-xl bg-white border border-[#dbeafe] shadow-xs self-start md:self-end shrink-0">
            <Link
              href={`/affiliated/${boardSlug}/state`}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all no-underline ${
                scope === 'state'
                  ? 'bg-[#0b1e4d] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0b1e4d] hover:bg-[#f1f5f9]'
              }`}
            >
              State Wise
            </Link>
            <Link
              href={`/affiliated/${boardSlug}/city`}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all no-underline ${
                scope === 'city'
                  ? 'bg-[#0b1e4d] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0b1e4d] hover:bg-[#f1f5f9]'
              }`}
            >
              City Wise
            </Link>
          </div>
        </section>

        {/* Board Filter Pills + Search Bar */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {boards.map((b) => {
              const active = b.slug === boardSlug;
              return (
                <Link
                  key={b.slug}
                  href={`/affiliated/${b.slug}/${scope}`}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all duration-200 no-underline ${
                    active
                      ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white shadow-xs'
                      : 'bg-white border-[#dbeafe] text-[#0b1e4d] hover:border-[#1d4ed8] hover:bg-[#eff6ff]'
                  }`}
                >
                  <span>{b.name} Schools</span>
                  {b.count > 0 && (
                    <span
                      className={`text-[10px] font-bold ${
                        active ? 'text-[#93c5fd]' : 'text-[#64748b]'
                      }`}
                    >
                      ({b.count})
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${scope} or hub...`}
              className="w-full rounded-xl bg-white border border-[#dbeafe] pl-9 pr-3.5 py-2 text-xs font-medium text-[#0b1e4d] placeholder-[#94a3b8] outline-none focus:border-[#1d4ed8] shadow-2xs transition"
            />
          </div>
        </section>

        {/* State / City Cards Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#dbeafe] p-10 text-center space-y-3 shadow-xs">
            <p className="text-sm font-bold text-[#0b1e4d] m-0">
              No {scope}s match {query ? `“${query}”` : 'your selection'} for {boardLabel} boarding schools.
            </p>
            <div>
              <Link
                href={`/boarding-schools?board=${encodeURIComponent(boardLabel)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b1e4d] hover:bg-[#1d4ed8] text-white text-xs font-bold transition no-underline"
              >
                Browse All {boardLabel} Boarding Schools
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
                  className="group rounded-2xl bg-white hover:bg-gradient-to-br hover:from-white hover:to-[#eff6ff] border border-[#e2e8f0] hover:border-[#1d4ed8] p-5 flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 no-underline"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2
                      className="text-[17px] font-bold text-[#0b1e4d] group-hover:text-[#1d4ed8] transition-colors m-0 leading-snug"
                      style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                    >
                      {item.name}
                    </h2>
                    <ArrowRight className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-1 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>

                  <div className="space-y-1.5">
                    <span className="inline-block px-2.5 py-1 rounded-md bg-[#eff6ff] border border-[#dbeafe] text-[11px] font-bold text-[#1d4ed8]">
                      {item.count > 0 ? `${item.count} ${boardLabel} Schools` : `${boardLabel} Boarding`}
                    </span>
                    <p className="text-[11px] font-medium text-[#64748b] m-0 truncate" title={subtitle}>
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
