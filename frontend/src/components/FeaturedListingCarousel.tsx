'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Eye, GraduationCap } from 'lucide-react';
import { api, normalizeMediaUrl, type BoardingSchoolItem, type CollegeItem } from '@/lib/api';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';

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
  const [failedIds, setFailedIds] = useState<Record<string, true>>({});
  const [scopeLabel, setScopeLabel] = useState<string>('');
  const [loaded, setLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const hoveredRef = useRef(false);
  const [viewportW, setViewportW] = useState<number>(1280);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchPinnedRef = useRef(false);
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

        const merged: FeaturedItem[] = [...scoped];
        const seenIds = new Set(merged.map((x) => x.id));
        const appendUnique = (arr: FeaturedItem[]) => {
          for (const item of arr) {
            if (!seenIds.has(item.id)) {
              seenIds.add(item.id);
              merged.push(item);
            }
          }
        };

        const inferredState = state || (scoped[0]?.state ? String(scoped[0].state) : '');
        if (merged.length < 10 && inferredState) {
          const stateOnly = await fetchList({
            ...(mode !== 'boarding_school' && section ? { section } : {}),
            state: inferredState,
          });
          if (!active) return;
          appendUnique(stateOnly);
        }

        if (merged.length < 10 && mode !== 'boarding_school' && section) {
          const catOnly = await fetchList({ section });
          if (!active) return;
          appendUnique(catOnly);
        }

        if (merged.length < 10) {
          const anyFeatured = await fetchList({});
          if (!active) return;
          appendUnique(anyFeatured);
        }

        // Prioritize items with real, unique cover images so the carousel never repeats the same photo
        const withUniqueCover: FeaturedItem[] = [];
        const withoutCover: FeaturedItem[] = [];
        const seenCovers = new Set<string>();
        for (const it of merged) {
          const cov = normalizeMediaUrl(it.cover_image_url || it.cover_image);
          if (cov && !seenCovers.has(cov)) {
            seenCovers.add(cov);
            withUniqueCover.push(it);
          } else if (!cov) {
            withoutCover.push(it);
          }
        }
        const ordered = [...withUniqueCover, ...withoutCover].slice(0, 20);
        setItems(ordered);
        const prettySec =
          mode === 'boarding_school'
            ? 'Boarding Schools'
            : section?.toLowerCase() === 'engineering'
              ? 'Engineering'
              : section?.toLowerCase() === 'management'
                ? 'Management'
                : section || '';
        setScopeLabel(city || state || prettySec);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoaded(true);
      }
    }

    setActiveIndex(0);
    loadFeatured();
    return () => {
      active = false;
    };
  }, [mode, section, state, city]);

  const total = items.length;

  useEffect(() => {
    const onOutsideTouch = (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      if (containerRef.current && (!target || !containerRef.current.contains(target))) {
        touchPinnedRef.current = false;
        hoveredRef.current = false;
      }
    };
    document.addEventListener('pointerdown', onOutsideTouch, { passive: true });
    document.addEventListener('touchstart', onOutsideTouch, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onOutsideTouch);
      document.removeEventListener('touchstart', onOutsideTouch);
    };
  }, []);

  useEffect(() => {
    if (total < 2) return;
    const id = window.setInterval(() => {
      if (!document.hidden && !hoveredRef.current && !touchPinnedRef.current) {
        setActiveIndex((prev) => (prev + 1) % total);
      }
    }, 3400);
    return () => window.clearInterval(id);
  }, [total]);

  const visibleOffsets = useMemo(() => {
    if (total >= 7) return [-3, -2, -1, 0, 1, 2, 3];
    if (total >= 5) return [-2, -1, 0, 1, 2];
    if (total === 4) return [-1, 0, 1, 2];
    if (total === 3) return [-1, 0, 1];
    if (total === 2) return [0, 1];
    return [0];
  }, [total]);

  if (!loaded || total === 0) return null;

  const activeIdx = ((activeIndex % total) + total) % total;
  const titleText =
    mode === 'boarding_school'
      ? 'Featured Boarding Schools'
      : section?.toLowerCase() === 'engineering'
        ? 'Featured Engineering Campuses'
        : section?.toLowerCase() === 'management'
          ? 'Featured Management Campuses'
          : 'Featured Campuses';

  const cardW = viewportW < 640 ? 236 : viewportW < 1024 ? 248 : 272;
  const cardH = viewportW < 640 ? 276 : viewportW < 1024 ? 300 : 322;
  const stageH = viewportW < 640 ? 294 : viewportW < 1024 ? 318 : 340;
  const step1 = viewportW < 640 ? 142 : viewportW < 1024 ? 198 : 232;
  const step2 = viewportW < 640 ? 255 : viewportW < 1024 ? 360 : 428;
  const step3 = viewportW < 640 ? 350 : viewportW < 1024 ? 495 : 595;

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={titleText}
      className="relative mb-1 px-0 py-0 bg-transparent"
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        if (!touchPinnedRef.current) hoveredRef.current = false;
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        touchPinnedRef.current = true;
        hoveredRef.current = true;
      }}
      onClick={() => {
        touchPinnedRef.current = true;
        hoveredRef.current = true;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartX.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        if (startX !== null && endX !== null && Math.abs(endX - startX) > 32) {
          setActiveIndex((prev) => (prev + (endX < startX ? 1 : -1) + total) % total);
        }
        touchStartX.current = null;
      }}
    >
      {/* Compact Header (No White Box) */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 max-w-6xl mx-auto px-2 mb-2">
        <span
          className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] shadow-xs"
          style={{ background: '#0b1e4d', color: '#ffffff' }}
        >
          Spotlight {scopeLabel ? `· ${scopeLabel}` : ''}
        </span>
        <h2
          className="text-base sm:text-xl font-bold tracking-tight text-[#0b1e4d] leading-tight m-0"
          style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
        >
          {titleText}
        </h2>
        {total > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev - 1 + total) % total)}
              aria-label="Previous featured institution"
              style={{ backgroundColor: '#ffffff', color: '#0b1e4d' }}
              className="w-7 h-7 rounded-full border border-[#93c5fd] hover:bg-[#1d4ed8] hover:text-white shadow-xs inline-flex items-center justify-center transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-bold text-[#0b1e4d] tabular-nums">
              {activeIdx + 1} / {total}
            </span>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % total)}
              aria-label="Next featured institution"
              style={{ backgroundColor: '#ffffff', color: '#0b1e4d' }}
              className="w-7 h-7 rounded-full border border-[#93c5fd] hover:bg-[#1d4ed8] hover:text-white shadow-xs inline-flex items-center justify-center transition cursor-pointer"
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
          const href = getInstitutionProfilePath(
            { kind: mode === 'boarding_school' ? 'boarding_school' : 'college', sections: (item as any).sections, slug: item.slug },
            section,
          );
          const img = normalizeMediaUrl(item.cover_image_url || item.cover_image);
          const fee = formatInrShort(
            mode === 'boarding_school' ? item.annual_fee_min_inr : item.min_fee_inr
          );
          const ratingVal = Number(item.rating || 0);
          const viewsRaw = item.view_count ?? item.views ?? 0;
          const snippet =
            cleanSnippet(item.short_description || item.tagline || item.description) ||
            `Verified ${mode === 'boarding_school' ? 'residential campus' : 'institution'} in ${[item.city, item.state].filter(Boolean).join(', ') || 'India'}.`;

          const absPos = Math.abs(offset);
          const dist = absPos === 0 ? 0 : absPos === 1 ? step1 : absPos === 2 ? step2 : step3;
          const tx = (offset < 0 ? -1 : offset > 0 ? 1 : 0) * dist;
          const scale = absPos === 0 ? 1 : absPos === 1 ? 0.88 : absPos === 2 ? 0.78 : 0.68;
          const rotY = (offset < 0 ? 1 : offset > 0 ? -1 : 0) * (absPos === 0 ? 0 : absPos === 1 ? 8 : absPos === 2 ? 14 : 20);
          const zIdx = 60 - absPos * 12;
          const opacity = absPos === 0 ? 1 : absPos === 1 ? 0.96 : absPos === 2 ? 0.88 : 0.74;
          const isCenter = offset === 0;

          return (
            <Link
              key={`feat-item-${item.id}`}
              href={href}
              onClick={(e) => {
                if (!isCenter) {
                  e.preventDefault();
                  setActiveIndex((prev) => (prev + offset + total) % total);
                }
              }}
              style={{
                position: 'absolute',
                width: cardW,
                height: cardH,
                borderRadius: 20,
                overflow: 'hidden',
                background: '#ffffff',
                border: isCenter ? '2px solid #2563eb' : '1px solid #cbd5e1',
                boxShadow: isCenter
                  ? '0 22px 44px -14px rgba(11, 30, 77, 0.38)'
                  : '0 14px 28px -12px rgba(11, 30, 77, 0.22)',
                transform: `translate3d(${tx}px, ${absPos * 4}px, ${-absPos * 35}px) scale(${scale}) rotateY(${rotY}deg)`,
                transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1), opacity 600ms ease',
                zIndex: zIdx,
                opacity,
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Top Clear Campus Image (54% height; branded gradient initials if no uploaded photo) */}
              <div className="relative w-full h-[54%] bg-gradient-to-br from-[#0b1e4d] via-[#1d4ed8] to-[#0d9488] overflow-hidden shrink-0 flex items-center justify-center">
                {img && !failedIds[String(item.id)] ? (
                  <img
                    src={img}
                    alt={`${item.name} campus`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                    onError={() =>
                      setFailedIds((prev) => ({ ...prev, [String(item.id)]: true }))
                    }
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-white/90 px-3 text-center">
                    <GraduationCap className="w-8 h-8 mb-1 opacity-85" />
                    <span className="text-xs font-extrabold tracking-wider uppercase opacity-80">
                      {(item.name || 'AQ')
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 3)
                        .map((w) => w[0])
                        .join('')}
                    </span>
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
              <div className="flex-1 min-w-0 p-2.5 sm:p-3.5 flex flex-col justify-between bg-white text-[#0b1e4d] overflow-hidden">
                <div className="min-w-0">
                  <div className="text-[13px] sm:text-[15px] font-bold leading-snug text-[#0b1e4d] line-clamp-1 sm:line-clamp-2">
                    {item.name}
                  </div>
                  <div className="mt-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[#1d4ed8] truncate">
                    {[item.city, item.state].filter(Boolean).join(', ')}
                  </div>
                  <p className="mt-1 text-[10.5px] sm:text-[11px] text-[#475569] line-clamp-2 leading-snug m-0">
                    {snippet}
                  </p>
                </div>

                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] min-w-0">
                  <span className="font-bold text-[#0d9488] truncate min-w-0">{fee || 'Verified'}</span>
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-semibold shrink-0">
                    <span
                      className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap shrink-0"
                      style={{
                        background: 'linear-gradient(135deg, #0b1e4d 0%, #1d4ed8 100%)',
                        color: '#ffffff',
                      }}
                    >
                      <Eye className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" style={{ color: '#7dd3fc' }} />
                      {viewsRaw >= 1000 ? `${(viewsRaw / 1000).toFixed(1).replace(/\.0$/, '')}k` : viewsRaw} {viewsRaw === 1 ? 'view' : 'views'}
                    </span>
                    <span className="text-[#1d4ed8] font-bold whitespace-nowrap shrink-0">View →</span>
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
