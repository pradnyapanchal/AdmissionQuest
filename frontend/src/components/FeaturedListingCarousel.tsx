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
      const res = await api.get(baseEp, { params: { is_featured: 'true', page_size: '20', ...params } });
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

  const cardW = viewportW < 640 ? 236 : viewportW < 1024 ? 276 : 316;
  const cardH = viewportW < 640 ? 286 : viewportW < 1024 ? 316 : 344;
  const stageH = viewportW < 640 ? 304 : viewportW < 1024 ? 336 : 366;
  const step1 = viewportW < 640 ? 156 : viewportW < 1024 ? 235 : 295;
  const step2 = viewportW < 640 ? 205 : viewportW < 1024 ? 315 : 410;

  return (
    <section
      aria-label={titleText}
      className="relative mb-3 overflow-hidden rounded-2xl border border-[#bfdbfe]/80 px-2 sm:px-4 py-3"
      style={{
        background: 'linear-gradient(135deg, #f0f6ff 0%, #e6f0ff 55%, #ecfdf5 100%)',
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
      {/* Compact Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 max-w-6xl mx-auto px-2 mb-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#1d4ed8] text-white text-[10px] font-bold uppercase tracking-[0.12em]">
            Spotlight {scopeLabel ? `· ${scopeLabel}` : ''}
          </span>
          <h2
            className="text-base sm:text-xl font-bold tracking-tight text-[#0b1e4d] leading-tight m-0"
            style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
          >
            {titleText}
          </h2>
        </div>
        {total > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCenterIdx((prev) => (prev - 1 + total) % total)}
              aria-label="Previous featured institution"
              className="w-7 h-7 rounded-full bg-white border border-blue-200 text-[#0b1e4d] hover:bg-[#1d4ed8] hover:text-white shadow-xs inline-flex items-center justify-center transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-bold text-[#0b1e4d] tabular-nums">
              {activeIdx + 1} / {total}
            </span>
            <button
              type="button"
              onClick={() => setCenterIdx((prev) => (prev + 1) % total)}
              aria-label="Next featured institution"
              className="w-7 h-7 rounded-full bg-white border border-blue-200 text-[#0b1e4d] hover:bg-[#1d4ed8] hover:text-white shadow-xs inline-flex items-center justify-center transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Larger 3D Sliding Stage with Clear Campus Photos + Crisp Details */}
      <div
        className="relative flex items-center justify-center w-full overflow-hidden"
        style={{ height: stageH, perspective: '1500px' }}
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
          const scale = offset === 0 ? 1 : absOff === 1 ? 0.88 : 0.76;
          const rotY = offset === 0 ? 0 : offset < 0 ? (absOff === 1 ? 10 : 18) : absOff === 1 ? -10 : -18;
          const zIdx = 12 - absOff * 4;
          const opacity = offset === 0 ? 1 : absOff === 1 ? 0.96 : 0.84;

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
                borderRadius: 20,
                overflow: 'hidden',
                background: '#ffffff',
                border: offset === 0 ? '2px solid #2563eb' : '1px solid #cbd5e1',
                boxShadow:
                  offset === 0
                    ? '0 22px 44px -14px rgba(11, 30, 77, 0.38)'
                    : '0 14px 28px -12px rgba(11, 30, 77, 0.22)',
                transform: `translate3d(${tx}px, ${absOff * 4}px, 0) scale(${scale}) rotateY(${rotY}deg)`,
                transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease',
                transformStyle: 'preserve-3d',
                zIndex: zIdx,
                opacity,
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Top Clear Campus Image (55% height, unobstructed) */}
              <div className="relative w-full h-[54%] bg-[#dbeafe] overflow-hidden shrink-0">
                {img ? (
                  <img
                    src={img}
                    alt={`${item.name} campus`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (el.dataset.fb) return;
                      el.dataset.fb = '1';
                      el.src = mode === 'boarding_school' ? '/images/bs-panel.jpg' : '/images/eng-panel.jpg';
                    }}
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#dbeafe] to-[#bfdbfe] flex items-center justify-center text-[#1d4ed8] font-bold text-lg">
                    {(item.name || 'AQ').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0b1e4d]/85 text-white text-[10px] font-bold shadow-xs">
                  Featured {mode === 'boarding_school' ? 'School' : 'Campus'}
                </span>
                {ratingVal > 0 && (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#f97316] text-white text-[10px] font-bold shadow-xs">
                    ★ {ratingVal.toFixed(1)}
                  </span>
                )}
              </div>

              {/* Bottom Crisp White Details Area (46% height) */}
              <div className="flex-1 p-3 sm:p-3.5 flex flex-col justify-between bg-white text-[#0b1e4d]">
                <div>
                  <div className="text-[13.5px] sm:text-[15px] font-bold leading-snug text-[#0b1e4d] line-clamp-2">
                    {item.name}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-[#1d4ed8] truncate">
                    {[item.city, item.state].filter(Boolean).join(', ')}
                  </div>
                  <p className="mt-1 text-[11px] text-[#475569] line-clamp-2 leading-snug m-0">
                    {snippet}
                  </p>
                </div>

                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#0d9488]">{fee || 'Verified'}</span>
                  <span className="inline-flex items-center gap-2 text-[#475569] font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3 h-3 text-[#2563eb]" /> {viewsRaw}
                    </span>
                    <span className="text-[#1d4ed8] font-bold">View →</span>
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
