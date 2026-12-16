'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Eye, GraduationCap } from 'lucide-react';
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
  return txt.length > 78 ? `${txt.slice(0, 78).trim()}…` : txt;
}

/**
 * Compact 3D Fanned Non-Boxy Automated Featured Carousel for Listing Pages
 * - Matches Homepage "Featured Campuses" full-bleed 3D fanned card aesthetic
 * - Responsive & auto-animated across mobile, tablet, and desktop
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
  const [centerIdx, setCenterIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [viewportW, setViewportW] = useState<number>(1280);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const updateW = () => setViewportW(window.innerWidth || 1280);
    updateW();
    window.addEventListener('resize', updateW, { passive: true });
    return () => window.removeEventListener('resize', updateW);
  }, []);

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
          setScopeLabel(city || state || (section ? section.toUpperCase() : ''));
          setLoaded(true);
          return;
        }

        if (city && state) {
          const stateOnly = await fetchList({ ...(mode !== 'boarding_school' && section ? { section } : {}), state });
          if (!active) return;
          if (stateOnly.length > 0) {
            setItems(stateOnly);
            setScopeLabel(state);
            setLoaded(true);
            return;
          }
        }

        const catOnly = await fetchList(mode !== 'boarding_school' && section ? { section } : {});
        if (!active) return;
        if (catOnly.length > 0) {
          setItems(catOnly);
          setScopeLabel(section ? section.toUpperCase() : '');
          setLoaded(true);
          return;
        }

        const anyFeatured = await fetchList({});
        if (!active) return;
        setItems(anyFeatured);
        setScopeLabel('');
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoaded(true);
      }
    }

    setCenterIdx(0);
    loadFeatured();
    return () => {
      active = false;
    };
  }, [mode, section, state, city]);

  const total = items.length;

  useEffect(() => {
    if (total < 2 || paused) return;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setCenterIdx((prev) => (prev + 1) % total);
      }
    }, 3400);
    return () => window.clearInterval(id);
  }, [total, paused]);

  const visibleOffsets = useMemo(() => {
    if (total >= 5) return [-2, -1, 0, 1, 2];
    if (total === 4) return [-1, 0, 1, 2];
    if (total === 3) return [-1, 0, 1];
    if (total === 2) return [0, 1];
    return [0];
  }, [total]);

  if (!loaded || total === 0) return null;

  const activeIdx = ((centerIdx % total) + total) % total;
  const titleText =
    mode === 'boarding_school'
      ? 'Featured Boarding Schools'
      : section?.toLowerCase() === 'engineering'
        ? 'Featured Engineering Campuses'
        : section?.toLowerCase() === 'management'
          ? 'Featured Management Campuses'
          : 'Featured Campuses';

  const cardW = viewportW < 640 ? 172 : viewportW < 1024 ? 210 : 246;
  const cardH = viewportW < 640 ? 226 : viewportW < 1024 ? 268 : 306;
  const stageH = viewportW < 640 ? 246 : viewportW < 1024 ? 290 : 330;
  const step1 = viewportW < 640 ? 88 : viewportW < 1024 ? 148 : 205;
  const step2 = viewportW < 640 ? 74 : viewportW < 1024 ? 132 : 192;

  return (
    <section
      aria-label={titleText}
      className="relative mb-5 overflow-hidden rounded-3xl px-3 sm:px-6 py-4 sm:py-5"
      style={{
        background: 'linear-gradient(135deg, #f4f8ff 0%, #eaf2ff 55%, #eefaf8 100%)',
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        const startX = touchStartX.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        if (startX !== null && endX !== null && Math.abs(endX - startX) > 32) {
          setCenterIdx((prev) => (endX < startX ? (prev + 1) % total : (prev - 1 + total) % total));
        }
        touchStartX.current = null;
        window.setTimeout(() => setPaused(false), 1600);
      }}
    >
      {/* Ambient soft background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -left-16 h-48 w-48 rounded-full bg-blue-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-teal-300/25 blur-3xl"
      />

      {/* Compact Header */}
      <div className="relative z-10 text-center max-w-xl mx-auto mb-2.5 sm:mb-3">
        <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] text-[#1d4ed8]">
          Curated Spotlight {scopeLabel ? `· ${scopeLabel}` : ''}
        </span>
        <h2
          className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-[#0b1e4d] leading-tight"
          style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
        >
          {titleText}
        </h2>
      </div>

      {/* Non-Boxy 3D Fanned Automated Stage */}
      <div
        className="relative flex items-center justify-center w-full overflow-hidden"
        style={{ height: stageH, perspective: '1400px' }}
      >
        {visibleOffsets.map((offset) => {
          const idx = ((activeIdx + offset) % total + total) % total;
          const item = items[idx];
          const href = mode === 'boarding_school' ? `/boarding-school/${item.slug}` : `/college/${item.slug}`;
          const img = item.cover_image || item.cover_image_url || '';
          const fee = formatInrShort(
            mode === 'boarding_school' ? item.annual_fee_min_inr : item.min_fee_inr
          );
          const ratingVal = Number(item.rating || 0);
          const viewsRaw = item.view_count ?? item.views ?? 0;
          const snippet =
            cleanSnippet(item.short_description || item.tagline || item.description) ||
            `Verified ${mode === 'boarding_school' ? 'residential campus' : 'institution'} in ${item.city || 'India'}.`;

          const absOff = Math.abs(offset);
          const tx = offset * (absOff === 2 ? step2 : step1);
          const scale = offset === 0 ? 1 : absOff === 1 ? 0.84 : 0.7;
          const rotY = offset === 0 ? 0 : offset < 0 ? (absOff === 1 ? 14 : 22) : absOff === 1 ? -14 : -22;
          const zIdx = 12 - absOff * 4;
          const opacity = offset === 0 ? 1 : absOff === 1 ? 0.92 : 0.76;

          return (
            <Link
              key={`feat-3d-${offset}-${item.id}`}
              href={href}
              onClick={(e) => {
                if (offset !== 0) {
                  e.preventDefault();
                  setCenterIdx(idx);
                }
              }}
              style={{
                position: 'absolute',
                width: cardW,
                height: cardH,
                borderRadius: 22,
                overflow: 'hidden',
                background: 'linear-gradient(145deg, #173a96, #0f766e)',
                boxShadow:
                  offset === 0
                    ? '0 24px 48px -14px rgba(11, 30, 77, 0.55)'
                    : '0 16px 32px -14px rgba(11, 30, 77, 0.35)',
                transform: `translate3d(${tx}px, ${absOff * 5}px, 0) scale(${scale}) rotateY(${rotY}deg)`,
                transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease',
                transformStyle: 'preserve-3d',
                zIndex: zIdx,
                opacity,
                textDecoration: 'none',
              }}
            >
              {img && (
                <img
                  src={img}
                  alt={`${item.name} campus`}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (el.dataset.fb) return;
                    el.dataset.fb = '1';
                    el.src = mode === 'boarding_school' ? '/images/bs-panel.jpg' : '/images/eng-panel.jpg';
                  }}
                />
              )}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    offset === 0
                      ? 'linear-gradient(180deg, rgba(10,24,56,0.06) 24%, rgba(10,24,56,0.72) 62%, rgba(8,20,48,0.96) 100%)'
                      : 'linear-gradient(180deg, rgba(10,24,56,0.06) 44%, rgba(8,20,48,0.9) 100%)',
                }}
              />

              {offset === 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 12,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: 'rgba(255,255,255,0.22)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.38)',
                    borderRadius: 999,
                    padding: '3px 10px',
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#fff',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Featured {mode === 'boarding_school' ? 'School' : 'Campus'}
                </span>
              )}

              <div
                style={{
                  position: 'absolute',
                  insetInline: 0,
                  bottom: 0,
                  padding: viewportW < 640 ? '10px 12px' : '14px 16px',
                  color: '#fff',
                }}
              >
                <div
                  style={{
                    fontSize: viewportW < 640 ? 12.5 : 14.5,
                    fontWeight: 700,
                    lineHeight: 1.25,
                    textShadow: '0 2px 6px rgba(0,0,0,0.45)',
                  }}
                  className="line-clamp-2"
                >
                  {item.name}
                </div>
                {offset === 0 && (
                  <p className="mt-1 text-[10.5px] sm:text-[11px] text-blue-100/85 line-clamp-2 leading-snug">
                    {snippet}
                  </p>
                )}
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-semibold text-blue-100">
                  <span className="truncate">{[item.city, item.state].filter(Boolean).join(', ')}</span>
                  <span className="shrink-0 text-teal-300 font-bold">{fee || 'Verified'}</span>
                </div>
                {offset === 0 && (
                  <div className="mt-1 flex items-center gap-3 text-[10px] text-blue-100/80">
                    {ratingVal > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="w-3 h-3 text-teal-300" /> {ratingVal.toFixed(1)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3 h-3 text-blue-200" /> {viewsRaw}
                    </span>
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Compact Pill Controls */}
      {total > 1 && (
        <div className="mt-2.5 flex items-center justify-center gap-3 relative z-10">
          <button
            type="button"
            onClick={() => setCenterIdx((prev) => (prev - 1 + total) % total)}
            aria-label="Previous featured institution"
            className="w-8 h-8 rounded-full bg-white/90 border border-blue-200 text-[#0b1e4d] hover:bg-[#1d4ed8] hover:text-white shadow-xs inline-flex items-center justify-center transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-bold text-[#0b1e4d]">
            {activeIdx + 1} / {total}
          </span>
          <button
            type="button"
            onClick={() => setCenterIdx((prev) => (prev + 1) % total)}
            aria-label="Next featured institution"
            className="w-8 h-8 rounded-full bg-white/90 border border-blue-200 text-[#0b1e4d] hover:bg-[#1d4ed8] hover:text-white shadow-xs inline-flex items-center justify-center transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
};
