'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Eye, Heart, MapPin, Star } from 'lucide-react';
import { api, type BoardingSchoolItem, type CollegeItem } from '@/lib/api';

interface FeaturedListingCarouselProps {
  mode: 'colleges' | 'boarding_school';
  section?: string;
  state?: string;
  city?: string;
}

type FeaturedItem = (CollegeItem | BoardingSchoolItem) & {
  annual_fee_min_inr?: number;
  min_fee_inr?: number | null;
  view_count?: number;
  views?: number;
  is_featured?: boolean;
  short_description?: string;
  tagline?: string;
  description?: string;
};

function formatInrShort(amount?: number | null): string {
  if (!amount || amount <= 0) return '';
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L/yr`;
  return `₹${Math.round(amount).toLocaleString('en-IN')}/yr`;
}

function cleanSnippet(raw?: string | null): string {
  if (!raw) return '';
  const txt = String(raw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return txt.length > 74 ? `${txt.slice(0, 74).trim()}…` : txt;
}

/**
 * Stepped-Scale Coverflow Featured Carousel (Center Card Large, Side Cards Stepped Medium & Small)
 * - Smooth automatic progression, pauses on hover/touch, zero scrollbar, manual prev/next + dots + swipe
 * - Strictly database-driven (zero fake/hardcoded listings)
 * - AdmissionQuest navy / sapphire / ice-blue theme
 */
export const FeaturedListingCarousel: React.FC<FeaturedListingCarouselProps> = ({
  mode,
  section = '',
  state = '',
  city = '',
}) => {
  const [items, setItems] = useState<FeaturedItem[]>([]);
  const [scopeLabel, setScopeLabel] = useState<string>('');
  const [loaded, setLoaded] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const baseEp = mode === 'boarding_school' ? '/boarding-schools/' : '/colleges/';

    async function fetchList(params: Record<string, string>) {
      const res = await api.get(baseEp, { params: { is_featured: 'true', page_size: '12', ...params } });
      const data = res.data;
      return Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
    }

    async function loadFeatured() {
      try {
        const scopedParams: Record<string, string> = {};
        if (mode !== 'boarding_school' && section) scopedParams.section = section;
        if (state) scopedParams.state = state;
        if (city) scopedParams.city = city;

        const scoped = await fetchList(scopedParams);
        if (!active) return;
        if (scoped.length > 0) {
          setItems(scoped);
          const parts = [
            city || state,
            mode === 'boarding_school'
              ? 'Boarding Schools'
              : section
                ? `${section.charAt(0).toUpperCase() + section.slice(1)} Colleges`
                : 'Colleges',
          ].filter(Boolean);
          setScopeLabel(parts.join(' · '));
          setActiveIdx(0);
          setLoaded(true);
          return;
        }

        if (mode !== 'boarding_school' && section && (state || city)) {
          const bySection = await fetchList({ section });
          if (!active) return;
          if (bySection.length > 0) {
            setItems(bySection);
            setScopeLabel(`${section.charAt(0).toUpperCase() + section.slice(1)} · Across India`);
            setActiveIdx(0);
            setLoaded(true);
            return;
          }
        }

        const nationwide = await fetchList({});
        if (!active) return;
        if (nationwide.length > 0) {
          setItems(nationwide);
          setScopeLabel(mode === 'boarding_school' ? 'Boarding Schools across India' : 'Colleges across India');
          setActiveIdx(0);
          setLoaded(true);
          return;
        }

        const homeRes = await api.get('/sections/homepage/');
        if (!active) return;
        const featuredEntries = Array.isArray(homeRes.data?.featured) ? homeRes.data.featured : [];
        const extracted: FeaturedItem[] = [];
        const seen = new Set<number>();
        for (const entry of featuredEntries) {
          const target =
            mode === 'boarding_school'
              ? entry?.boarding_school_data || entry?.boarding_school_detail
              : entry?.college_data || entry?.college_detail;
          if (target && target.id && !seen.has(target.id)) {
            seen.add(target.id);
            extracted.push(target);
          }
        }
        setItems(extracted);
        setScopeLabel(mode === 'boarding_school' ? 'Boarding Schools across India' : 'Colleges across India');
        setActiveIdx(0);
      } catch {
        // Keep main listing unaffected
      } finally {
        if (active) setLoaded(true);
      }
    }

    loadFeatured();
    return () => {
      active = false;
    };
  }, [mode, section, state, city]);

  // Smooth automatic horizontal progression (pauses on hover/touch)
  useEffect(() => {
    if (paused || items.length < 2) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % items.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  if (!loaded || items.length === 0) return null;

  const n = items.length;
  const goPrev = () => setActiveIdx((prev) => (prev - 1 + n) % n);
  const goNext = () => setActiveIdx((prev) => (prev + 1) % n);

  // Build visible stepped slots: [-2, -1, 0, +1, +2] (only as many slots as unique items up to 5)
  const slotOffsets =
    n >= 5 ? [-2, -1, 0, 1, 2] : n >= 3 ? [-1, 0, 1] : n === 2 ? [0, 1] : [0];

  const titleText =
    mode === 'boarding_school'
      ? 'Featured Boarding Schools'
      : section === 'management'
        ? 'Featured Management Colleges'
        : section === 'engineering'
          ? 'Featured Engineering Colleges'
          : 'Featured Campuses';

  return (
    <section
      className="aq-featured-showcase relative overflow-hidden rounded-3xl px-3 sm:px-6 py-6 sm:py-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        setPaused(true);
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartX.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        if (startX !== null && endX !== null) {
          const delta = endX - startX;
          if (Math.abs(delta) > 36) {
            if (delta < 0) goNext();
            else goPrev();
          }
        }
        touchStartX.current = null;
        window.setTimeout(() => setPaused(false), 2600);
      }}
    >
      {/* Centered Showcase Header with Subtle Curved Flourish */}
      <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-7 relative z-10">
        <span className="inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[#1d4ed8] mb-1">
          Curated Spotlight {scopeLabel ? `· ${scopeLabel}` : ''}
        </span>
        <h2
          className="text-2xl sm:text-3xl md:text-[2.1rem] font-semibold tracking-tight text-[#0b2249] leading-tight"
          style={{ fontFamily: "'Fraunces', Georgia, serif" }}
        >
          {titleText}
        </h2>
        <svg
          className="mx-auto mt-1.5 w-36 h-3"
          viewBox="0 0 160 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 9 C48 2, 112 2, 156 9"
            stroke="url(#aqFeatCurve)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="aqFeatCurve" x1="0" y1="0" x2="160" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#0d9488" stopOpacity="0.4" />
            </linearGradient>
          </defs>
        </svg>
        <p className="mt-1.5 text-xs sm:text-sm text-[#36507a]">
          Explore verified top-rated campuses with transparent fees, admissions info, and live popularity.
        </p>
      </div>

      {/* Stepped-Scale Carousel Stage (Center Big, Side Medium, Outer Small) */}
      <div className="relative flex items-center justify-center">
        {n > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous featured institution"
            className="aq-showcase-arrow left-0 sm:left-2"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="aq-showcase-stage flex items-center justify-center gap-3 sm:gap-4 w-full py-2 px-6 sm:px-10">
          {slotOffsets.map((offset) => {
            const idx = (activeIdx + offset + n) % n;
            const item = items[idx];
            const isCenter = offset === 0;
            const absOff = Math.abs(offset);
            const href =
              mode === 'boarding_school' ? `/boarding-school/${item.slug}` : `/college/${item.slug}`;
            const img = item.cover_image || item.cover_image_url || '';
            const fee = formatInrShort(
              mode === 'boarding_school' ? item.annual_fee_min_inr : item.min_fee_inr
            );
            const ratingVal = Number(item.rating || 0);
            const viewsRaw = item.view_count ?? item.views;
            const viewsVal = typeof viewsRaw === 'number' ? viewsRaw : null;
            const snippet =
              cleanSnippet(item.short_description || item.tagline || item.description) ||
              `Verified ${mode === 'boarding_school' ? 'residential campus' : 'institution'} in ${item.city || 'India'}.`;
            const badgeText =
              offset === 0 ? 'FEATURED' : absOff === 1 ? 'POPULAR' : 'TOP PICK';

            // Responsive visibility: outer ±2 shown on xl+, ±1 shown on md+, center always shown
            const visClass =
              absOff === 2
                ? 'hidden xl:flex aq-sc-outer'
                : absOff === 1
                  ? 'hidden md:flex aq-sc-side'
                  : 'flex aq-sc-center';

            return (
              <div
                key={`${item.id}-${offset}`}
                onClick={() => {
                  if (!isCenter) setActiveIdx(idx);
                }}
                className={`aq-sc-card ${visClass}`}
              >
                {/* Top Row: Badge Pill + Heart Icon */}
                <div className="flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-2">
                  <span className={`aq-sc-badge ${isCenter ? 'is-center' : ''}`}>{badgeText}</span>
                  <span className="text-[#4d6288] opacity-75" aria-hidden="true">
                    <Heart className="w-4 h-4" />
                  </span>
                </div>

                {/* Rounded Campus Photo */}
                <Link href={href} className="block px-3.5 group">
                  <div className={`aq-sc-media ${isCenter ? 'h-40 sm:h-44' : absOff === 1 ? 'h-32' : 'h-28'}`}>
                    {img ? (
                      <img
                        src={img}
                        alt={`${item.name} campus`}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#173a96] via-[#1d4ed8] to-[#0f766e] flex items-center justify-center text-white/80 text-xs font-semibold">
                        AdmissionQuest Campus
                      </div>
                    )}
                  </div>
                </Link>

                {/* Card Details */}
                <div className="px-4 pt-3 pb-4 flex flex-col flex-1">
                  <Link href={href} className="no-underline group">
                    <h3
                      className={`font-semibold text-[#0b2249] group-hover:text-[#1d4ed8] transition line-clamp-1 ${
                        isCenter ? 'text-[1.08rem]' : 'text-[0.92rem]'
                      }`}
                      style={{ fontFamily: "'Fraunces', Georgia, serif" }}
                    >
                      {item.name}
                    </h3>
                  </Link>

                  <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#4d6288] truncate">
                    <MapPin className="w-3 h-3 shrink-0 text-[#2563eb]" />
                    <span className="truncate">
                      {[item.city, item.state].filter(Boolean).join(', ')}
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#4b6084] line-clamp-2 flex-1">
                    {snippet}
                  </p>

                  {/* Rating + Real DB View Count */}
                  <div className="mt-2.5 flex items-center gap-2.5 text-[11px] font-semibold">
                    {ratingVal > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[#b45309]">
                        <Star className="w-3.5 h-3.5 fill-[#f59e0b] text-[#f59e0b]" />
                        {ratingVal.toFixed(1)}
                      </span>
                    ) : (
                      <span className="text-[#64748b] font-medium">Verified</span>
                    )}
                    {viewsVal !== null && viewsVal >= 0 && (
                      <span className="inline-flex items-center gap-1 text-[#1d4ed8]">
                        <Eye className="w-3.5 h-3.5" />
                        {viewsVal >= 1000 ? `${(viewsVal / 1000).toFixed(1)}k` : viewsVal}
                      </span>
                    )}
                  </div>

                  {/* Bottom Price/Fee + Action CTA */}
                  <div className="mt-3 pt-2.5 border-t border-[#e2ecff] flex items-center justify-between gap-2">
                    <span className="text-[0.86rem] font-bold text-[#0b2249] truncate">
                      {fee || 'Fee on request'}
                    </span>
                    {isCenter ? (
                      <Link
                        href={href}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#173a96] text-white text-[11.5px] font-semibold shadow-sm hover:brightness-110 transition whitespace-nowrap no-underline"
                      >
                        Explore →
                      </Link>
                    ) : (
                      <Link
                        href={href}
                        aria-label={`View ${item.name}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#eff6ff] text-[#1d4ed8] hover:bg-[#1d4ed8] hover:text-white transition no-underline"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {n > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next featured institution"
            className="aq-showcase-arrow right-0 sm:right-2"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Pagination Dots */}
      {n > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2" role="tablist" aria-label="Featured slides">
          {items.slice(0, 8).map((it, idx) => (
            <button
              key={it.id}
              type="button"
              role="tab"
              aria-selected={activeIdx === idx}
              aria-label={`Show featured item ${idx + 1}`}
              onClick={() => setActiveIdx(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                activeIdx === idx
                  ? 'w-6 bg-[#1d4ed8]'
                  : 'w-2 bg-[#93c5fd] hover:bg-[#60a5fa]'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
};
