'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
 * Stepped-Scale Continuous Smooth Sliding Row Carousel (Exact Previous Card Design)
 * - Continuously glides cards horizontally in a row at 60fps (no 3.4s stop-and-jump, no snapping)
 * - Center card is smoothly scaled large (1.0), flanking cards stepped medium (~0.87) & small (~0.75)
 * - Pauses only while hovering a card or swiping, supports Prev/Next arrows, clicking side cards & dots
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
  const [centerPoolIdx, setCenterPoolIdx] = useState(0);
  const [viewportW, setViewportW] = useState<number>(1280);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const posRef = useRef<number>(0);
  const targetPosRef = useRef<number | null>(null);
  const pausedRef = useRef<boolean>(false);
  const resumeTimerRef = useRef<number | null>(null);
  const lastCenterRef = useRef<number>(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const updateW = () => setViewportW(window.innerWidth);
    updateW();
    window.addEventListener('resize', updateW);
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
          const parts = [
            city || state,
            mode === 'boarding_school'
              ? 'Boarding Schools'
              : section
                ? `${section.charAt(0).toUpperCase() + section.slice(1)} Colleges`
                : 'Colleges',
          ].filter(Boolean);
          setScopeLabel(parts.join(' · '));
          posRef.current = 0;
          targetPosRef.current = null;
          setCenterPoolIdx(0);
          setLoaded(true);
          return;
        }

        if (mode !== 'boarding_school' && section && (state || city)) {
          const bySection = await fetchList({ section });
          if (!active) return;
          if (bySection.length > 0) {
            setItems(bySection);
            setScopeLabel(`${section.charAt(0).toUpperCase() + section.slice(1)} · Across India`);
            posRef.current = 0;
            targetPosRef.current = null;
            setCenterPoolIdx(0);
            setLoaded(true);
            return;
          }
        }

        const nationwide = await fetchList({});
        if (!active) return;
        if (nationwide.length > 0) {
          setItems(nationwide);
          setScopeLabel(mode === 'boarding_school' ? 'Boarding Schools across India' : 'Colleges across India');
          posRef.current = 0;
          targetPosRef.current = null;
          setCenterPoolIdx(0);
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
        posRef.current = 0;
        targetPosRef.current = null;
        setCenterPoolIdx(0);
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

  // Build ring pool of >= 7 cards whenever items.length >= 2 so wrapping always happens invisibly off-screen
  const pool = useMemo(() => {
    if (items.length === 0) return [] as Array<{ key: string; origIdx: number; item: FeaturedItem }>;
    if (items.length === 1) return [{ key: `${items[0].id}-0`, origIdx: 0, item: items[0] }];
    const repeats = Math.max(1, Math.ceil(7 / items.length));
    const out: Array<{ key: string; origIdx: number; item: FeaturedItem }> = [];
    for (let r = 0; r < repeats; r++) {
      items.forEach((item, idx) => {
        out.push({ key: `${item.id}-r${r}`, origIdx: idx, item });
      });
    }
    return out;
  }, [items]);

  const poolLen = pool.length;

  // Continuous 60fps smooth horizontal sliding animation across the stepped row
  useEffect(() => {
    if (poolLen === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stepPx = viewportW < 640 ? 280 : viewportW < 1024 ? 276 : 274;
    const outerLimit = viewportW < 768 ? 1.55 : viewportW < 1280 ? 1.95 : 2.65;
    const speedCardsPerSec = 0.26; // Silky continuous glide (~3.8s per card, never stops/snaps)

    const layoutAt = (pos: number) => {
      for (let i = 0; i < poolLen; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        let diff = i - pos;
        if (poolLen > 1) {
          diff = ((diff % poolLen) + poolLen) % poolLen;
          if (diff > poolLen / 2) diff -= poolLen;
        }

        const absDiff = Math.abs(diff);

        // Guaranteed non-overlapping tapered horizontal spacing (18px–26px clean gap at every frame)
        const tx = Math.sign(diff) * (absDiff * stepPx - Math.max(0, absDiff - 1) * 28);

        // Smooth bell curve: 1.00 at dead-center -> ~0.87 at ±1 -> ~0.75 at ±2
        const scale = 0.72 + 0.28 * Math.exp(-absDiff * absDiff * 0.58);

        // Smooth edge fade-in/fade-out
        let opacity = 1;
        if (absDiff > outerLimit) {
          opacity = 0;
        } else if (absDiff > outerLimit - 0.65) {
          opacity = Math.max(0, (outerLimit - absDiff) / 0.65);
        } else {
          opacity = 0.82 + 0.18 * Math.exp(-absDiff * absDiff * 0.6);
        }

        const zIndex = Math.max(1, Math.round(10 - absDiff * 3));
        const isCenter = absDiff < 0.45;

        el.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}px), -50%, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';

        if (isCenter) {
          el.setAttribute('data-center', 'true');
        } else {
          el.removeAttribute('data-center');
        }
      }

      const nearest = ((Math.round(pos) % poolLen) + poolLen) % poolLen;
      if (nearest !== lastCenterRef.current) {
        lastCenterRef.current = nearest;
        setCenterPoolIdx(nearest);
      }
    };

    layoutAt(posRef.current);

    if (poolLen < 2 || prefersReduced) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (targetPosRef.current !== null) {
        // Smooth ease toward clicked/arrow target
        let delta = targetPosRef.current - posRef.current;
        if (delta > poolLen / 2) delta -= poolLen;
        if (delta < -poolLen / 2) delta += poolLen;
        if (Math.abs(delta) < 0.008) {
          posRef.current = ((targetPosRef.current % poolLen) + poolLen) % poolLen;
          targetPosRef.current = null;
        } else {
          posRef.current = (posRef.current + delta * Math.min(1, dt * 7.5) + poolLen) % poolLen;
        }
      } else if (!pausedRef.current && !document.hidden) {
        posRef.current = (posRef.current + speedCardsPerSec * dt) % poolLen;
      }

      layoutAt(posRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, [poolLen, viewportW]);

  if (!loaded || items.length === 0) return null;

  const n = items.length;

  const pauseBriefly = (ms?: number) => {
    pausedRef.current = true;
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    if (ms) {
      resumeTimerRef.current = window.setTimeout(() => {
        pausedRef.current = false;
      }, ms);
    }
  };

  const glideToPoolIdx = (idx: number) => {
    targetPosRef.current = ((idx % poolLen) + poolLen) % poolLen;
    pauseBriefly(1600);
  };

  const goPrev = () => glideToPoolIdx(Math.round(posRef.current) - 1);
  const goNext = () => glideToPoolIdx(Math.round(posRef.current) + 1);

  const titleText =
    mode === 'boarding_school'
      ? 'Featured Boarding Schools'
      : section === 'management'
        ? 'Featured Management Colleges'
        : section === 'engineering'
          ? 'Featured Engineering Colleges'
          : 'Featured Campuses';

  const currentOrigIdx = pool[centerPoolIdx % poolLen]?.origIdx ?? 0;

  return (
    <section
      className="aq-featured-showcase relative overflow-hidden rounded-3xl px-3 sm:px-6 py-6 sm:py-8"
      onTouchStart={(e) => {
        pauseBriefly();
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
          } else {
            pauseBriefly(1200);
          }
        } else {
          pauseBriefly(1200);
        }
        touchStartX.current = null;
      }}
    >
      {/* Unique Luminous AdmissionQuest Animated Backdrop (Flowing Light-Ribbons & Comet Pulses) */}
      <div className="aq-feat-bg-fx" aria-hidden="true">
        <div className="aq-feat-aurora aq-feat-aurora-1" />
        <div className="aq-feat-aurora aq-feat-aurora-2" />
        <svg className="aq-feat-ribbons" viewBox="0 0 1440 540" preserveAspectRatio="none" fill="none">
          <defs>
            <linearGradient id="aqRibBase1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.06" />
              <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0d9488" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="aqRibBase2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0.06" />
              <stop offset="50%" stopColor="#1d4ed8" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="aqCometBlue" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="55%" stopColor="#2563eb" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="aqCometTeal" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5eead4" stopOpacity="0" />
              <stop offset="55%" stopColor="#0d9488" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Subtle base sweeping S-ribbons */}
          <path d="M-60 95 C260 15, 540 245, 880 120 C1150 20, 1320 140, 1510 65" stroke="url(#aqRibBase1)" strokeWidth="1.5" />
          <path d="M-60 445 C280 340, 560 510, 920 380 C1180 285, 1340 410, 1510 345" stroke="url(#aqRibBase2)" strokeWidth="1.5" />
          <path d="M-60 275 C320 170, 660 390, 1020 250 C1240 165, 1380 280, 1510 215" stroke="url(#aqRibBase1)" strokeWidth="1.25" />
          <path d="M120 -30 C210 180, 90 360, 260 570" stroke="url(#aqRibBase2)" strokeWidth="1.2" />
          <path d="M1310 -30 C1190 190, 1340 360, 1180 570" stroke="url(#aqRibBase1)" strokeWidth="1.2" />

          {/* Glowing animated comet light-trails racing along the ribbons */}
          <path
            className="aq-feat-comet aq-feat-comet-1"
            d="M-60 95 C260 15, 540 245, 880 120 C1150 20, 1320 140, 1510 65"
            stroke="url(#aqCometBlue)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            className="aq-feat-comet aq-feat-comet-2"
            d="M-60 445 C280 340, 560 510, 920 380 C1180 285, 1340 410, 1510 345"
            stroke="url(#aqCometTeal)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            className="aq-feat-comet aq-feat-comet-3"
            d="M-60 275 C320 170, 660 390, 1020 250 C1240 165, 1380 280, 1510 215"
            stroke="url(#aqCometBlue)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            className="aq-feat-comet aq-feat-comet-4"
            d="M120 -30 C210 180, 90 360, 260 570"
            stroke="url(#aqCometTeal)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            className="aq-feat-comet aq-feat-comet-5"
            d="M1310 -30 C1190 190, 1340 360, 1180 570"
            stroke="url(#aqCometBlue)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Subtle glowing floating glints */}
        <span className="aq-feat-glint aq-feat-glint-1" />
        <span className="aq-feat-glint aq-feat-glint-2" />
        <span className="aq-feat-glint aq-feat-glint-3" />
        <span className="aq-feat-glint aq-feat-glint-4" />
      </div>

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

      {/* Stepped-Scale Continuous Smooth Sliding Row Stage */}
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

        <div ref={stageRef} className="aq-slide-row-stage relative w-full overflow-hidden">
          {pool.map(({ key, item }, poolIdx) => {
            const isCenter = poolIdx === centerPoolIdx;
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
            const badgeText = isCenter ? 'FEATURED' : poolIdx % 2 === 0 ? 'POPULAR' : 'TOP PICK';

            return (
              <div
                key={key}
                ref={(el) => {
                  cardRefs.current[poolIdx] = el;
                }}
                onMouseEnter={() => {
                  pausedRef.current = true;
                }}
                onMouseLeave={() => {
                  pausedRef.current = false;
                }}
                onClick={() => {
                  if (!isCenter) glideToPoolIdx(poolIdx);
                }}
                className={`aq-sc-card aq-slide-row-card flex ${!isCenter ? 'cursor-pointer' : ''}`}
              >
                {/* Top Row: Badge Pill + Heart Icon */}
                <div className="flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-2">
                  <span className={`aq-sc-badge ${isCenter ? 'is-center' : ''}`}>{badgeText}</span>
                  <span className="text-[#4d6288] opacity-75" aria-hidden="true">
                    <Heart className="w-4 h-4" />
                  </span>
                </div>

                {/* Rounded Campus Photo */}
                <Link
                  href={href}
                  className="block px-3.5 group"
                  onClick={(e) => {
                    if (!isCenter) {
                      e.preventDefault();
                      glideToPoolIdx(poolIdx);
                    }
                  }}
                >
                  <div className="aq-sc-media h-40 sm:h-44">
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
                      className="text-[1.06rem] font-semibold text-[#0b2249] group-hover:text-[#1d4ed8] transition line-clamp-1"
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
              aria-selected={currentOrigIdx === idx}
              aria-label={`Show featured item ${idx + 1}`}
              onClick={() => {
                const targetPoolIdx = pool.findIndex((p) => p.origIdx === idx);
                if (targetPoolIdx >= 0) glideToPoolIdx(targetPoolIdx);
              }}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                currentOrigIdx === idx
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
