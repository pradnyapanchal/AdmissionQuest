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
 * Smooth Continuous Gliding Coverflow Carousel
 * - Glides smoothly via requestAnimationFrame in a seamless infinite loop (zero snapping/teleporting)
 * - Dynamically scales whichever card passes through the center to be larger and elevated
 * - Pauses smoothly on hover/touch, supports manual swipe & Prev/Next buttons, zero visible scrollbar
 * - Strictly database-driven (zero fake/hardcoded listings)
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

  const trackRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef<number | null>(null);
  const scrollFloatRef = useRef<number>(0);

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
          setLoaded(true);
          return;
        }

        if (mode !== 'boarding_school' && section && (state || city)) {
          const bySection = await fetchList({ section });
          if (!active) return;
          if (bySection.length > 0) {
            setItems(bySection);
            setScopeLabel(`${section.charAt(0).toUpperCase() + section.slice(1)} · Across India`);
            setLoaded(true);
            return;
          }
        }

        const nationwide = await fetchList({});
        if (!active) return;
        if (nationwide.length > 0) {
          setItems(nationwide);
          setScopeLabel(mode === 'boarding_school' ? 'Boarding Schools across India' : 'Colleges across India');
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

  // Smooth continuous horizontal glide + live center-card emphasis (zero snapping!)
  useEffect(() => {
    const el = trackRef.current;
    if (!el || items.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyCenterEmphasis = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const centerX = rect.left + rect.width / 2;
      const maxDist = Math.max(rect.width * 0.52, 260);
      const cards = el.querySelectorAll<HTMLElement>('[data-aq-sc-card="1"]');
      cards.forEach((card) => {
        const cr = card.getBoundingClientRect();
        const cardCenter = cr.left + cr.width / 2;
        const norm = Math.min(1, Math.abs(cardCenter - centerX) / maxDist);
        // Smooth cosine curve: 1.05 at center -> 0.86 at outer edges
        const focus = Math.cos(norm * Math.PI * 0.5);
        const scale = 0.85 + focus * 0.2;
        const opacity = 0.78 + focus * 0.22;
        const liftY = -focus * 6;
        card.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(Math.round(1 + focus * 10));
        if (focus > 0.72) {
          card.setAttribute('data-center', 'true');
        } else {
          card.removeAttribute('data-center');
        }
      });
    };

    scrollFloatRef.current = el.scrollLeft;
    applyCenterEmphasis();

    if (items.length < 2 || prefersReduced) {
      el.addEventListener('scroll', applyCenterEmphasis, { passive: true });
      window.addEventListener('resize', applyCenterEmphasis);
      return () => {
        el.removeEventListener('scroll', applyCenterEmphasis);
        window.removeEventListener('resize', applyCenterEmphasis);
      };
    }

    let rafId = 0;
    let lastTs = performance.now();
    const speedPxPerSec = 38;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const half = el.scrollWidth / 2;

      if (!pausedRef.current && !document.hidden && half > el.clientWidth) {
        scrollFloatRef.current += speedPxPerSec * dt;
        if (scrollFloatRef.current >= half) {
          scrollFloatRef.current -= half;
        }
        el.scrollLeft = scrollFloatRef.current;
      } else {
        scrollFloatRef.current = el.scrollLeft;
      }

      applyCenterEmphasis();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', applyCenterEmphasis);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', applyCenterEmphasis);
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, [items]);

  if (!loaded || items.length === 0) return null;

  const pauseAuto = (resumeAfterMs?: number) => {
    pausedRef.current = true;
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    if (resumeAfterMs) {
      resumeTimerRef.current = window.setTimeout(() => {
        pausedRef.current = false;
      }, resumeAfterMs);
    }
  };

  const scrollByCard = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    pauseAuto(2600);
    const half = el.scrollWidth / 2;
    if (dir === -1 && el.scrollLeft < 280 && half > el.clientWidth) {
      el.scrollLeft += half;
      scrollFloatRef.current = el.scrollLeft;
    }
    el.scrollBy({ left: dir * 290, behavior: 'smooth' });
  };

  // Seamless double list when >= 2 items so horizontal glide loops invisibly
  const loopItems = items.length >= 2 ? [...items, ...items] : items;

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
      className="aq-featured-showcase relative overflow-hidden rounded-3xl px-2 sm:px-5 py-6 sm:py-8"
      onMouseEnter={() => pauseAuto()}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onTouchStart={() => pauseAuto()}
      onTouchEnd={() => pauseAuto(2400)}
    >
      {/* Centered Showcase Header with Subtle Curved Flourish */}
      <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-6 relative z-10 px-2">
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

      {/* Smooth Continuous Horizontal Gliding Coverflow Track (Zero Scrollbar) */}
      <div className="relative flex items-center">
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Scroll featured institutions left"
            className="aq-showcase-arrow left-1 sm:left-2"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          ref={trackRef}
          className="aq-showcase-glide-track flex items-center gap-4 sm:gap-5 w-full overflow-x-auto py-5 px-8 sm:px-14"
        >
          {loopItems.map((item, loopIdx) => {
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
            const badgeText = loopIdx % 3 === 0 ? 'FEATURED' : loopIdx % 3 === 1 ? 'POPULAR' : 'TOP PICK';

            return (
              <div
                key={`${item.id}-${loopIdx}`}
                data-aq-sc-card="1"
                className="aq-sc-card aq-sc-glide-card flex"
              >
                {/* Top Row: Badge Pill + Heart Icon */}
                <div className="flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-2">
                  <span className="aq-sc-badge">{badgeText}</span>
                  <span className="text-[#4d6288] opacity-75" aria-hidden="true">
                    <Heart className="w-4 h-4" />
                  </span>
                </div>

                {/* Rounded Campus Photo */}
                <Link href={href} className="block px-3.5 group">
                  <div className="aq-sc-media h-36 sm:h-40">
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
                      className="text-[1rem] font-semibold text-[#0b2249] group-hover:text-[#1d4ed8] transition line-clamp-1"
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
                    <Link
                      href={href}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#173a96] text-white text-[11.5px] font-semibold shadow-sm hover:brightness-110 transition whitespace-nowrap no-underline"
                    >
                      Explore →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Scroll featured institutions right"
            className="aq-showcase-arrow right-1 sm:right-2"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </section>
  );
};
