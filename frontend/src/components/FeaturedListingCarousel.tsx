'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MapPin, Pause, Play, Sparkles, Star } from 'lucide-react';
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
  is_featured?: boolean;
};

function formatInrShort(amount?: number | null): string {
  if (!amount || amount <= 0) return '';
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L/yr`;
  return `₹${Math.round(amount).toLocaleString('en-IN')}/yr`;
}

export const FeaturedListingCarousel: React.FC<FeaturedListingCarouselProps> = ({
  mode,
  section = '',
  state = '',
  city = '',
}) => {
  const [items, setItems] = useState<FeaturedItem[]>([]);
  const [scopeLabel, setScopeLabel] = useState<string>('');
  const [loaded, setLoaded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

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
            mode === 'boarding_school' ? entry?.boarding_school_data : entry?.college_data;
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

  // Smooth continuous auto-scroll; pauses automatically on hover or when user clicks Stop
  useEffect(() => {
    if (!loaded || items.length < 2 || paused || hovered) return;
    const el = trackRef.current;
    if (!el) return;
    let rafId = 0;
    let last = performance.now();
    const speedPxPerSec = 38;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!document.hidden && el.scrollWidth > el.clientWidth + 4) {
        const half = el.scrollWidth / 2;
        el.scrollLeft += speedPxPerSec * dt;
        if (el.scrollLeft >= half) {
          el.scrollLeft -= half;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [loaded, items.length, paused, hovered]);

  if (!loaded || items.length === 0) return null;

  const scrollTrack = (dir: -1 | 1) => {
    trackRef.current?.scrollBy({ left: dir * 310, behavior: 'smooth' });
  };

  const handleUserScroll = () => {
    setIsScrolling(true);
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => setIsScrolling(false), 900);
  };

  const title = mode === 'boarding_school' ? 'Featured Boarding Schools' : 'Featured Institutions';
  const displayItems = items.length > 1 ? [...items, ...items] : items;

  return (
    <section
      aria-label={title}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="mb-6 rounded-2xl border border-[#2563eb]/20 bg-gradient-to-br from-white via-[#f3f8ff] to-[#e9f4ff] p-4 sm:p-5 shadow-[0_18px_38px_-22px_rgba(37,99,235,0.28)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#f59a0b] to-[#ea580c] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
              <Sparkles className="w-3 h-3" />
              Featured
            </span>
            <h2
              className="text-base sm:text-lg font-bold text-[#0b2a63]"
              style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
            >
              {title}
            </h2>
          </div>
          {scopeLabel && (
            <p className="text-xs text-[#4d6288] mt-0.5">
              Verified partner listings · {scopeLabel}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {items.length > 1 && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume moving featured cards' : 'Stop moving featured cards'}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#2563eb]/25 bg-white hover:border-[#2563eb] text-[#1d4ed8] text-xs font-semibold cursor-pointer transition shadow-xs"
            >
              {paused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3 fill-current" />}
              <span>{paused ? 'Play' : 'Stop'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label="Scroll featured left"
            className="h-8 w-8 rounded-full border border-[#2563eb]/25 bg-white hover:bg-[#eff4ff] text-[#1d4ed8] flex items-center justify-center cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label="Scroll featured right"
            className="h-8 w-8 rounded-full border border-[#2563eb]/25 bg-white hover:bg-[#eff4ff] text-[#1d4ed8] flex items-center justify-center cursor-pointer transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={handleUserScroll}
        className={`aq-featured-track flex gap-4 overflow-x-auto pb-1.5 ${isScrolling ? 'is-scrolling' : ''}`}
      >
        {displayItems.map((item, idx) => {
          const href =
            mode === 'boarding_school'
              ? `/boarding-school/${encodeURIComponent(item.slug)}`
              : `/college/${encodeURIComponent(item.slug)}`;
          const imgSrc = item.cover_image_url || item.cover_image || item.logo_url || item.logo || '';
          const feeLabel =
            mode === 'boarding_school'
              ? formatInrShort(item.annual_fee_min_inr)
              : formatInrShort(item.min_fee_inr);
          const ratingNum = Number(item.rating || 0);

          return (
            <article
              key={`${mode}-${item.id}-${idx}`}
              className="shrink-0 w-[268px] sm:w-[290px] rounded-2xl border-2 border-transparent bg-white shadow-[0_14px_28px_-18px_rgba(37,99,235,0.32)] hover:shadow-[0_18px_36px_-16px_rgba(37,99,235,0.45)] transition overflow-hidden flex flex-col"
              style={{
                background:
                  'linear-gradient(#ffffff, #ffffff) padding-box, linear-gradient(135deg, rgba(37,99,235,0.45), rgba(13,148,136,0.35), rgba(249,115,22,0.4)) border-box',
              }}
            >
              <Link href={href} className="relative block h-32 bg-gradient-to-br from-[#dce9ff] to-[#d8f5f0] overflow-hidden">
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#2563eb] to-[#0d9488] text-xl font-extrabold text-white">
                    {item.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="absolute top-2.5 left-2.5 rounded-full bg-gradient-to-r from-[#f59a0b] to-[#ea580c] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow">
                  ★ Featured
                </span>
                {ratingNum > 0 && (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#0b2a63] shadow">
                    <Star className="w-3 h-3 fill-[#f59a0b] text-[#f59a0b]" />
                    {ratingNum.toFixed(1)}
                  </span>
                )}
              </Link>

              <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
                <div>
                  <Link
                    href={href}
                    className="block text-sm font-bold text-[#0b2a63] hover:text-[#1d4ed8] line-clamp-1 transition"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#4d6288] line-clamp-1">
                    <MapPin className="w-3 h-3 shrink-0 text-[#0d9488]" />
                    <span>{[item.city, item.state].filter(Boolean).join(', ')}</span>
                  </p>
                </div>

                <div className="pt-2 border-t border-[#2563eb]/12 flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#1d4ed8] truncate">
                    {feeLabel || (item.ownership ? item.ownership : 'Verified Profile')}
                  </div>
                  <Link
                    href={href}
                    className="shrink-0 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e3a8a] hover:brightness-110 px-3 py-1.5 text-[11px] font-bold text-white transition"
                  >
                    Explore →
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
