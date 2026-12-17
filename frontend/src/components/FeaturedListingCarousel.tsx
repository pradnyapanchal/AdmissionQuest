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
  const [floatPos, setFloatPos] = useState(0);
  const floatPosRef = useRef(0);
  const hoveredRef = useRef(false);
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

        setItems(merged.slice(0, 20));
        setScopeLabel(city || state || (section ? section.toUpperCase() : ''));
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoaded(true);
      }
    }

    floatPosRef.current = 0;
    setFloatPos(0);
    loadFeatured();
    return () => {
      active = false;
    };
  }, [mode, section, state, city]);

  const total = items.length;

  useEffect(() => {
    if (total < 2) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      if (!document.hidden && !hoveredRef.current) {
        // Constant smooth left-to-right rotation, pauses on hover
        floatPosRef.current -= dt * 0.42;
        if (floatPosRef.current < -100000) floatPosRef.current += 100000;
        setFloatPos(floatPosRef.current);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [total]);

  const visibleOffsets = useMemo(() => {
    if (total >= 8) return [-3, -2, -1, 0, 1, 2, 3, 4];
    if (total === 7) return [-3, -2, -1, 0, 1, 2, 3];
    if (total >= 5) return [-2, -1, 0, 1, 2];
    if (total === 4) return [-1, 0, 1, 2];
    if (total === 3) return [-1, 0, 1];
    if (total === 2) return [0, 1];
    return [0];
  }, [total]);

  if (!loaded || total === 0) return null;

  const baseIdx = Math.floor(floatPos);
  const frac = floatPos - baseIdx;
  const activeIdx = ((Math.round(floatPos) % total) + total) % total;
  const titleText =
    mode === 'boarding_school'
      ? 'Featured Boarding Schools'
      : section?.toLowerCase() === 'engineering'
        ? 'Featured Engineering Campuses'
        : section?.toLowerCase() === 'management'
          ? 'Featured Management Campuses'
          : 'Featured Campuses';

  const cardW = viewportW < 640 ? 220 : viewportW < 1024 ? 248 : 272;
  const cardH = viewportW < 640 ? 276 : viewportW < 1024 ? 300 : 322;
  const stageH = viewportW < 640 ? 294 : viewportW < 1024 ? 318 : 340;
  const step1 = viewportW < 640 ? 142 : viewportW < 1024 ? 198 : 232;
  const step2 = viewportW < 640 ? 255 : viewportW < 1024 ? 360 : 428;
  const step3 = viewportW < 640 ? 350 : viewportW < 1024 ? 495 : 595;

  return (
    <div
      role="region"
      aria-label={titleText}
      className="relative mb-1 px-0 py-0 bg-transparent"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartX.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        if (startX !== null && endX !== null && Math.abs(endX - startX) > 32) {
          floatPosRef.current += endX < startX ? 1 : -1;
          setFloatPos(floatPosRef.current);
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
              onClick={() => {
                floatPosRef.current -= 1;
                setFloatPos(floatPosRef.current);
              }}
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
              onClick={() => {
                floatPosRef.current += 1;
                setFloatPos(floatPosRef.current);
              }}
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
        onMouseEnter={() => {
          hoveredRef.current = true;
        }}
        onMouseLeave={() => {
          hoveredRef.current = false;
        }}
        className="relative flex items-center justify-center w-full overflow-hidden"
        style={{ height: stageH, perspective: '1500px' }}
      >
        {visibleOffsets.map((offset) => {
          const idx = ((baseIdx + offset) % total + total) % total;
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

          const pos = total >= 8 ? offset - frac : offset;
          const absPos = Math.abs(pos);
          const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
          const interp = (s0: number, s1: number, s2: number, s3: number, s4: number) => {
            if (absPos <= 1) return lerp(s0, s1, absPos);
            if (absPos <= 2) return lerp(s1, s2, absPos - 1);
            if (absPos <= 3) return lerp(s2, s3, absPos - 2);
            return lerp(s3, s4, Math.min(1, absPos - 3));
          };

          const dist = interp(0, step1, step2, step3, step3 + 140);
          const tx = (pos < 0 ? -1 : pos > 0 ? 1 : 0) * dist;
          const scale = interp(1, 0.88, 0.78, 0.68, 0.58);
          const rotY = (pos < 0 ? 1 : pos > 0 ? -1 : 0) * interp(0, 8, 14, 20, 24);
          const zIdx = Math.round(40 - absPos * 8);
          const opacity = interp(1, 0.96, 0.88, 0.74, 0);
          const isCenter = absPos < 0.45;

          return (
            <Link
              key={`feat-item-${item.id}`}
              href={href}
              onClick={(e) => {
                if (!isCenter) {
                  e.preventDefault();
                  floatPosRef.current += pos;
                  setFloatPos(floatPosRef.current);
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
                transform: `translate3d(${tx}px, ${absPos * 4}px, 0) scale(${scale}) rotateY(${rotY}deg)`,
                transformStyle: 'preserve-3d',
                willChange: 'transform, opacity',
                zIndex: zIdx,
                opacity,
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Top Clear Campus Image (54% height, always shows campus/fallback photo) */}
              <div className="relative w-full h-[54%] bg-[#dbeafe] overflow-hidden shrink-0">
                <img
                  src={img || (mode === 'boarding_school' ? '/images/bs-panel.jpg' : '/images/eng-panel.jpg')}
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
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                      style={{
                        background: 'linear-gradient(135deg, #0b1e4d 0%, #1d4ed8 100%)',
                        color: '#ffffff',
                      }}
                    >
                      <Eye className="w-3 h-3" style={{ color: '#7dd3fc' }} /> {viewsRaw} {viewsRaw === 1 ? 'view' : 'views'}
                    </span>
                    <span className="text-[#1d4ed8] font-bold">View →</span>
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
