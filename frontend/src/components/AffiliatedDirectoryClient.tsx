'use client';

import React, { useEffect, useMemo, useState } from 'react';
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

  const dedupedBoards = useMemo(() => {
    const merged = new Map<string, AffiliatedBoardTab>();
    for (const b of boards) {
      const rawSlug = (b.slug || '').toLowerCase();
      const normSlug = rawSlug === 'ib-board' ? 'ib' : rawSlug;
      const normName = normSlug === 'ib' ? 'IB' : b.name;
      const prev = merged.get(normSlug);
      if (prev) {
        prev.count += b.count || 0;
      } else {
        merged.set(normSlug, { slug: normSlug, name: normName, count: b.count || 0 });
      }
    }
    return Array.from(merged.values());
  }, [boards]);

  const scopeTitle = scope === 'state' ? 'State Wise' : 'City Wise';
  const displaySerif = "'Playfair Display', 'Fraunces', 'Source Serif 4', Georgia, serif";

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = `${scopeTitle} ${boardLabel} Boarding Schools in India 2027-28 | AdmissionQuest`;
  }, [scopeTitle, boardLabel]);

  return (
    <div
      className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#eaf2ff] via-[#f4f8ff] to-[#e4eeff] text-[#0b1e4d]"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}
    >
      <style>{`
        @keyframes aqCircleFloatA {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(18px, -22px) scale(1.06); }
        }
        @keyframes aqCircleFloatB {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(-20px, 18px) scale(1.08); }
        }
        @keyframes aqCircleSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Ambient Animated Circles Background (AdmissionQuest Navy/Blue/Teal Theme) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div
          className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#3b82f6]/12 border border-[#93c5fd]/35"
          style={{ animation: 'aqCircleFloatA 12s ease-in-out infinite' }}
        />
        <div
          className="absolute top-28 right-10 w-64 h-64 rounded-full bg-[#1d4ed8]/8 border border-[#60a5fa]/30"
          style={{ animation: 'aqCircleFloatB 15s ease-in-out infinite' }}
        />
        <div
          className="absolute top-1/2 left-1/3 w-48 h-48 rounded-full border-2 border-dashed border-[#3b82f6]/15"
          style={{ animation: 'aqCircleSpin 40s linear infinite' }}
        />
        <div
          className="absolute -bottom-24 left-16 w-72 h-72 rounded-full bg-[#0d9488]/10 border border-[#5eead4]/25"
          style={{ animation: 'aqCircleFloatA 14s ease-in-out infinite reverse' }}
        />
        <div
          className="absolute bottom-20 -right-16 w-80 h-80 rounded-full bg-[#2563eb]/10 border border-[#93c5fd]/30"
          style={{ animation: 'aqCircleFloatB 17s ease-in-out infinite' }}
        />
      </div>

      <div className="relative z-10">
        <SiteHeader />

        <main className="w-full px-4 sm:px-6 lg:px-8 pt-5 pb-12 overflow-x-clip">
          {/* Centered Header Block */}
          <div className="flex flex-col items-center text-center space-y-2 max-w-3xl mx-auto mb-5">
            {/* Top Bar: Left Corner Breadcrumb + Geography Tag, Right Corner State Wise / City Wise */}
            <div className="w-full flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 pb-1">
              <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-1">
                <nav className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-[11px] sm:text-xs font-medium text-[#4d6288]">
                  <Link href="/" className="hover:text-[#1d4ed8] transition no-underline text-[#4d6288]">
                    Home
                  </Link>
                  <span>/</span>
                  <Link href="/boarding-schools" className="hover:text-[#1d4ed8] transition no-underline text-[#4d6288]">
                    Boarding Schools
                  </Link>
                  <span>/</span>
                  <span className="text-[#1d4ed8] font-semibold">
                    {scopeTitle} {boardLabel} Boarding Schools
                  </span>
                </nav>

                <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1d4ed8]">
                  BOARDING SCHOOLS GEOGRAPHY &bull; {boardLabel.toUpperCase()}
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 shrink-0 self-center">
                <Link
                  href={`/affiliated/${boardSlug}/state`}
                  scroll={false}
                  className={`px-3.5 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold border transition-all no-underline ${
                    scope === 'state'
                      ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white shadow-sm'
                      : 'bg-white/90 border-[#bfdbfe] text-[#0b1e4d] hover:border-[#1d4ed8]'
                  }`}
                >
                  State Wise
                </Link>
                <Link
                  href={`/affiliated/${boardSlug}/city`}
                  scroll={false}
                  className={`px-3.5 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold border transition-all no-underline ${
                    scope === 'city'
                      ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white shadow-sm'
                      : 'bg-white/90 border-[#bfdbfe] text-[#0b1e4d] hover:border-[#1d4ed8]'
                  }`}
                >
                  City Wise
                </Link>
              </div>
            </div>

            <h1
              className="text-xl sm:text-3xl lg:text-[40px] font-semibold tracking-tight text-[#0b1e4d] leading-[1.15] px-2 sm:px-0"
              style={{
                margin: 0,
                maxWidth: 'none',
                fontFamily: displaySerif,
              }}
            >
              {scopeTitle} {boardLabel} Boarding Schools
            </h1>

            <p className="text-xs sm:text-sm text-[#475569] m-0 leading-relaxed max-w-2xl px-2 sm:px-0">
              Explore verified {boardLabel} affiliated residential and day-cum-boarding schools across India{' '}
              {scope === 'state' ? 'by state' : 'by city'}.
            </p>
          </div>

          {/* Single-Line Scrollable Board Navigation + Centered Search */}
          <div className="w-full flex flex-col lg:flex-row lg:items-center justify-center gap-2.5 mb-5">
            <div
              className="flex items-center gap-2 overflow-x-auto whitespace-nowrap py-1 px-1 max-w-full lg:max-w-[calc(100%-280px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              role="tablist"
              aria-label="Affiliated Boards"
            >
              {dedupedBoards.map((b) => {
                const active = b.slug === boardSlug || (boardSlug === 'ib-board' && b.slug === 'ib');
                return (
                  <Link
                    key={b.slug}
                    href={`/affiliated/${b.slug}/${scope}`}
                    scroll={false}
                    className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-all duration-200 no-underline ${
                      active
                        ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white shadow-sm'
                        : 'bg-white/90 border-[#bfdbfe] text-[#0b1e4d] hover:border-[#1d4ed8] hover:bg-[#eff6ff]'
                    }`}
                  >
                    {b.name} Schools
                  </Link>
                );
              })}
            </div>

            <div className="relative w-full sm:w-72 lg:w-64 mx-auto lg:mx-0 shrink-0">
              <Search className="w-4 h-4 text-[#4d6288] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${scope} or hub...`}
                className="w-full rounded-full bg-white/95 border border-[#bfdbfe] pl-10 pr-4 py-2 text-xs font-medium text-[#0b1e4d] placeholder-[#94a3b8] outline-none focus:border-[#1d4ed8] shadow-xs transition"
              />
            </div>
          </div>

          {/* Compact Cards in 3-2 Staggered Centered Arrangement (Full Width & Responsive) */}
          {filtered.length === 0 ? (
            <div className="max-w-xl mx-auto rounded-2xl bg-white/95 border border-[#bfdbfe] p-10 text-center space-y-3 shadow-xs">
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
            <div className="w-full space-y-2.5 sm:space-y-3.5">
              {(() => {
                const rows: AffiliatedItem[][] = [];
                let cursor = 0;
                let takeFive = true;
                while (cursor < filtered.length) {
                  const size = takeFive ? 5 : 4;
                  rows.push(filtered.slice(cursor, cursor + size));
                  cursor += size;
                  takeFive = !takeFive;
                }
                let globalIdx = 0;
                const accents = [
                  { border: '#1d4ed8', soft: 'rgba(29,78,216,0.16)', pillBg: '#eff6ff', pillText: '#1d4ed8', topArc: false },
                  { border: '#0d9488', soft: 'rgba(13,148,136,0.16)', pillBg: '#f0fdfa', pillText: '#0f766e', topArc: true },
                  { border: '#2563eb', soft: 'rgba(37,99,235,0.16)', pillBg: '#eff6ff', pillText: '#1e40af', topArc: true },
                  { border: '#0284c7', soft: 'rgba(2,132,199,0.16)', pillBg: '#f0f9ff', pillText: '#0369a1', topArc: false },
                ];

                return rows.map((rowItems, rowIdx) => (
                  <div
                    key={`row-${rowIdx}`}
                    className="w-full flex flex-wrap justify-center gap-3 sm:gap-3.5"
                  >
                    {rowItems.map((item) => {
                      const idx = globalIdx++;
                      const cleanBoardSlug = boardSlug === 'ib-board' ? 'ib' : boardSlug;
                      const locSlug =
                        item.slug ||
                        item.name
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-+|-+$/g, '');
                      const targetHref = `/${cleanBoardSlug}/${
                        scope === 'state' ? 'boarding-school-available-in' : 'boarding-school-in'
                      }-${locSlug}`;
                      const subtitle =
                        scope === 'state'
                          ? item.top_cities && item.top_cities.length > 0
                            ? item.top_cities.join(', ')
                            : 'Multiple Boarding Hubs'
                          : item.state || 'India';
                      const acc = accents[idx % accents.length];

                      return (
                        <Link
                          key={`${item.slug}-${item.name}`}
                          href={targetHref}
                          className="group relative block w-[calc(50%-6px)] sm:w-[210px] lg:w-[228px] p-[3px] sm:p-1 rounded-[16px] sm:rounded-[18px] border border-[#0b1e4d]/20 bg-white/40 transition-all duration-300 no-underline hover:-translate-y-0.5 overflow-hidden"
                          style={{ boxShadow: `0 10px 24px -14px ${acc.soft}` }}
                        >
                          {acc.topArc ? (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-[2px] -left-[2px] w-7 h-7 sm:w-9 sm:h-9 rounded-tl-[16px] sm:rounded-tl-[18px] border-t-[3px] border-l-[3px] transition-all duration-300 group-hover:w-11 group-hover:h-11"
                              style={{ borderColor: acc.border }}
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -bottom-[2px] -left-[2px] w-7 h-7 sm:w-9 sm:h-9 rounded-bl-[16px] sm:rounded-bl-[18px] border-b-[3px] border-l-[3px] transition-all duration-300 group-hover:w-11 group-hover:h-11"
                              style={{ borderColor: acc.border }}
                            />
                          )}
                          {acc.topArc ? (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -bottom-[2px] -right-[2px] w-6 h-6 sm:w-8 sm:h-8 rounded-br-[16px] sm:rounded-br-[18px] border-b-[3px] border-r-[3px] opacity-75 transition-all duration-300 group-hover:w-10 group-hover:h-10"
                              style={{ borderColor: acc.border }}
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-[2px] -right-[2px] w-6 h-6 sm:w-8 sm:h-8 rounded-tr-[16px] sm:rounded-tr-[18px] border-t-[3px] border-r-[3px] opacity-75 transition-all duration-300 group-hover:w-10 group-hover:h-10"
                              style={{ borderColor: acc.border }}
                            />
                          )}

                          <div className="relative z-10 rounded-[13px] sm:rounded-[14px] bg-white border border-[#e2e8f0] px-3 py-2.5 sm:px-3.5 sm:py-3 flex flex-col justify-between items-center text-center sm:items-stretch sm:text-left gap-1.5 shadow-xs h-full min-w-0 overflow-hidden">
                            <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-1 sm:gap-1.5 w-full min-w-0">
                              <h2
                                className="text-[11.5px] sm:text-[15px] font-semibold text-[#0b1e4d] group-hover:text-[#1d4ed8] transition-colors m-0 leading-snug break-words text-center sm:text-left w-full min-w-0"
                                style={{ fontFamily: displaySerif }}
                              >
                                {item.name}
                              </h2>
                              <span
                                className="hidden sm:flex w-5 h-5 rounded-full items-center justify-center shrink-0 transition-all duration-300 group-hover:text-white"
                                style={{ backgroundColor: acc.pillBg, color: acc.pillText }}
                              >
                                <ArrowRight className="w-3 h-3 transition-transform duration-300 group-hover:translate-x-0.5" />
                              </span>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-1 sm:gap-1.5 w-full min-w-0">
                              <span
                                className="inline-block w-fit px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10.5px] font-extrabold max-w-full"
                                style={{ backgroundColor: acc.pillBg, color: acc.pillText }}
                              >
                                {item.count > 0 ? `${item.count} ${boardLabel}` : `${boardLabel}`}
                              </span>
                              <p className="text-[9.5px] sm:text-[10.5px] font-medium text-[#4d6288] m-0 line-clamp-1 max-w-full sm:max-w-[52%] text-center sm:text-right" title={subtitle}>
                                {subtitle}
                              </p>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ));
              })()}
            </div>
          )}
        </main>

        <SiteFooter />
      </div>
    </div>
  );
};
