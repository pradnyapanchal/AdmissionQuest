'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MapPin, Sparkles, Star } from 'lucide-react';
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
  const trackRef = useRef<HTMLDivElement | null>(null);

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

        // Fallback 1: section-wide featured (ignoring state/city)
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

        // Fallback 2: nationwide featured via listing endpoint
        const nationwide = await fetchList({});
        if (!active) return;
        if (nationwide.length > 0) {
          setItems(nationwide);
          setScopeLabel(mode === 'boarding_school' ? 'Boarding Schools across India' : 'Colleges across India');
          setLoaded(true);
          return;
        }

        // Fallback 3: Homepage curated FeaturedInstitution entries (/sections/homepage/)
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
        // Keep main listing unaffected if featured fetch fails
      } finally {
        if (active) setLoaded(true);
      }
    }

    loadFeatured();
    return () => {
      active = false;
    };
  }, [mode, section, state, city]);

  if (!loaded || items.length === 0) return null;

  const scrollTrack = (dir: -1 | 1) => {
    trackRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const title = mode === 'boarding_school' ? 'Featured Boarding Schools' : 'Featured Institutions';

  return (
    <section
      aria-label={title}
      className="mb-6 rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#0e2348] via-[#0a1b38] to-[#08152d] p-4 sm:p-5 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/40 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Sparkles className="w-3 h-3" />
              Featured
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white">{title}</h2>
          </div>
          {scopeLabel && (
            <p className="text-xs text-[#9db8e6] mt-0.5">
              Verified partner listings · {scopeLabel}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label="Scroll featured left"
            className="h-8 w-8 rounded-full border border-[#3d7bff]/35 bg-[#0a1d3d] hover:border-[#35d0c0] text-white flex items-center justify-center cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label="Scroll featured right"
            className="h-8 w-8 rounded-full border border-[#3d7bff]/35 bg-[#0a1d3d] hover:border-[#35d0c0] text-white flex items-center justify-center cursor-pointer transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-width:thin]"
      >
        {items.map((item) => {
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
              key={`${mode}-${item.id}`}
              className="snap-start shrink-0 w-[270px] sm:w-[295px] rounded-xl border border-[#3d7bff]/25 bg-[#0c2042]/90 hover:border-amber-400/50 transition overflow-hidden flex flex-col"
            >
              <Link href={href} className="relative block h-32 bg-[#07152e] overflow-hidden">
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#16366e] to-[#0b1f44] text-xl font-extrabold text-[#93c5fd]">
                    {item.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="absolute top-2.5 left-2.5 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-950">
                  ★ Featured
                </span>
                {ratingNum > 0 && (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                    <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                    {ratingNum.toFixed(1)}
                  </span>
                )}
              </Link>

              <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
                <div>
                  <Link
                    href={href}
                    className="block text-sm font-bold text-white hover:text-[#35d0c0] line-clamp-1 transition"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#9db8e6] line-clamp-1">
                    <MapPin className="w-3 h-3 shrink-0 text-[#35d0c0]" />
                    <span>{[item.city, item.state].filter(Boolean).join(', ')}</span>
                  </p>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#dbeafe] truncate">
                    {feeLabel || (item.ownership ? item.ownership : 'Verified Profile')}
                  </div>
                  <Link
                    href={href}
                    className="shrink-0 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] px-3 py-1 text-[11px] font-bold text-white transition"
                  >
                    Explore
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
