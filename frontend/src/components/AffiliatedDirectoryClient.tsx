'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

interface AffiliatedDirectoryClientProps {
  boardSlug: string;
  boardLabel: string;
  scope: 'state' | 'city';
  items: string[];
}

const BOARD_TABS = [
  { slug: 'cbse', label: 'CBSE Schools', boardParam: 'CBSE' },
  { slug: 'ib', label: 'IB Schools', boardParam: 'IB' },
  { slug: 'icse', label: 'ICSE Schools', boardParam: 'ICSE' },
  { slug: 'igcse', label: 'IGCSE Schools', boardParam: 'IGCSE' },
  { slug: 'state', label: 'State Board Schools', boardParam: 'State' },
];

export const AffiliatedDirectoryClient: React.FC<AffiliatedDirectoryClientProps> = ({
  boardSlug,
  boardLabel,
  scope,
  items,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.toLowerCase().includes(q));
  }, [items, query]);

  const scopeTitle = scope === 'city' ? 'City Wise' : 'State Wise';
  const paramKey = scope === 'city' ? 'city' : 'state';

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f8ff] text-[#0b1e4d]">
      <SiteHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#4d6288]">
          <Link href="/" className="hover:text-[#1d4ed8] no-underline text-[#4d6288]">Home</Link>
          <span>/</span>
          <Link href="/boarding-schools" className="hover:text-[#1d4ed8] no-underline text-[#4d6288]">Boarding Schools</Link>
          <span>/</span>
          <span className="font-semibold text-[#0b1e4d]">{scopeTitle} {boardLabel} Boarding Schools</span>
        </nav>

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">
              Boarding Schools Geography · {boardLabel}
            </span>
            <h1
              className="text-3xl sm:text-4xl font-bold text-[#0b1e4d] m-0"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              {scopeTitle} {boardLabel} Boarding Schools
            </h1>
            <p className="text-sm sm:text-base text-[#36507a] max-w-2xl m-0">
              Explore verified {boardLabel} affiliated residential and day-cum-boarding schools across India by {scope}.
            </p>
          </div>

          <div className="inline-flex items-center rounded-xl bg-white border border-[#bfdbfe] p-1 shadow-xs self-start">
            <Link
              href={`/affiliated/${boardSlug}/state`}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition no-underline ${
                scope === 'state' ? 'bg-[#0b1e4d] text-white' : 'text-[#0b1e4d] hover:bg-[#eff6ff]'
              }`}
            >
              State Wise
            </Link>
            <Link
              href={`/affiliated/${boardSlug}/city`}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition no-underline ${
                scope === 'city' ? 'bg-[#0b1e4d] text-white' : 'text-[#0b1e4d] hover:bg-[#eff6ff]'
              }`}
            >
              City Wise
            </Link>
          </div>
        </div>

        {/* Board Tabs + Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {BOARD_TABS.map((b) => {
              const active = b.slug === boardSlug;
              return (
                <Link
                  key={b.slug}
                  href={`/affiliated/${b.slug}/${scope}`}
                  className={`px-4 py-2 rounded-full text-xs font-bold border transition no-underline ${
                    active
                      ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white shadow-sm'
                      : 'bg-white border-[#bfdbfe] text-[#0b1e4d] hover:border-[#1d4ed8]'
                  }`}
                >
                  {b.label}
                </Link>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#4d6288] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${scope} or hub...`}
              className="w-full rounded-xl bg-white border border-[#bfdbfe] pl-10 pr-4 py-2 text-sm text-[#0b1e4d] placeholder-[#64748b] outline-none focus:border-[#1d4ed8]"
            />
          </div>
        </div>

        {/* State / City Cards Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#bfdbfe] p-10 text-center text-sm text-[#4d6288]">
            No {scope}s match &ldquo;{query}&rdquo; for {boardLabel} boarding schools.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((name) => (
              <Link
                key={name}
                href={`/boarding-schools?board=${encodeURIComponent(boardLabel)}&${paramKey}=${encodeURIComponent(name)}`}
                className="group rounded-2xl bg-gradient-to-br from-white via-[#f8fbff] to-[#edf4ff] border border-[#bfdbfe] hover:border-[#1d4ed8] p-5 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition no-underline"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2
                    className="text-lg font-bold text-[#0b1e4d] group-hover:text-[#1d4ed8] transition m-0"
                    style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                  >
                    {name}
                  </h2>
                  <ArrowRight className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-1 transition-transform group-hover:translate-x-1" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#eff6ff] border border-[#bfdbfe] text-xs font-bold text-[#1d4ed8]">
                    <MapPin className="w-3 h-3" />
                    <span>{boardLabel} Boarding</span>
                  </span>
                  <span className="text-xs font-semibold text-[#4d6288]">Explore →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
};
