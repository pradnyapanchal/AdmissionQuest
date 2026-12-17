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
    <div className="min-h-screen bg-[#f8fbff] text-[#0b1e4d]">
      <SiteHeader />

      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16">
        {/* Top Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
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

            <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#1d4ed8] pt-1">
              BOARDING SCHOOLS GEOGRAPHY &bull; {boardLabel.toUpperCase()}
            </div>

            <h1
              className="text-3xl sm:text-[40px] font-extrabold tracking-tight text-[#0b1e4d] leading-[1.12]"
              style={{
                margin: 0,
                maxWidth: 'none',
                fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif",
              }}
            >
              {scopeTitle} {boardLabel} Boarding Schools
            </h1>

            <p className="text-sm text-[#475569] m-0 leading-relaxed pt-0.5">
              Explore verified {boardLabel} affiliated residential and day-cum-boarding schools across India{' '}
              {scope === 'state' ? 'by state' : 'by city'}.
            </p>
          </div>

          {/* Standalone State Wise / City Wise Pill Buttons */}
          <div className="flex items-center gap-2 self-start md:self-end shrink-0">
            <Link
              href={`/affiliated/${boardSlug}/state`}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all no-underline ${
                scope === 'state'
                  ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white shadow-xs'
                  : 'bg-white border-[#dbeafe] text-[#0b1e4d] hover:border-[#1d4ed8]'
              }`}
            >
              State Wise
            </Link>
            <Link
              href={`/affiliated/${boardSlug}/city`}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all no-underline ${
                scope === 'city'
                  ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white shadow-xs'
                  : 'bg-white border-[#dbeafe] text-[#0b1e4d] hover:border-[#1d4ed8]'
              }`}
            >
              City Wise
            </Link>
          </div>
        </div>

        {/* Board Filter Pills + Search Input */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-7">
          <div className="flex flex-wrap items-center gap-2">
            {boards.map((b) => {
              const active = b.slug === boardSlug;
              return (
                <Link
                  key={b.slug}
                  href={`/affiliated/${b.slug}/${scope}`}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all duration-200 no-underline ${
                    active
                      ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white shadow-xs'
                      : 'bg-white border-[#dbeafe] text-[#0b1e4d] hover:border-[#1d4ed8] hover:bg-[#eff6ff]'
                  }`}
                >
                  {b.name} Schools
                </Link>
              );
            })}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${scope} or hub...`}
              className="w-full rounded-xl bg-white border border-[#dbeafe] pl-10 pr-4 py-2 text-xs font-medium text-[#0b1e4d] placeholder-[#94a3b8] outline-none focus:border-[#1d4ed8] shadow-2xs transition"
            />
          </div>
        </div>

        {/* 4-Column State / City Cards Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#dbeafe] p-12 text-center space-y-3 shadow-xs">
            <p className="text-sm font-bold text-[#0b1e4d] m-0">
              No {scope}s match {query ? `“${query}”` : 'your selection'} for {boardLabel} boarding schools.
            </p>
            <div>
              <Link
                href="/boarding-schools"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b1e4d] hover:bg-[#1d4ed8] text-white text-xs font-bold transition no-underline"
              >
                Browse All Boarding Schools
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
                  className="group min-h-[152px] rounded-2xl bg-white border border-[#e2e8f0] hover:border-[#1d4ed8] p-6 flex flex-col justify-between gap-6 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 no-underline"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2
                      className="text-[17px] font-bold text-[#0b1e4d] group-hover:text-[#1d4ed8] transition-colors m-0 leading-snug"
                      style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                    >
                      {item.name}
                    </h2>
                    <ArrowRight className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-1 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>

                  <div className="space-y-2">
                    <span className="inline-block px-2.5 py-1 rounded-md bg-[#eff6ff] text-[11px] font-bold text-[#1d4ed8]">
                      {item.count > 0 ? `${item.count} ${boardLabel} Schools` : `${boardLabel} Boarding`}
                    </span>
                    <p className="text-xs font-medium text-[#64748b] m-0 truncate" title={subtitle}>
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
