'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { ArrowUp } from 'lucide-react';

const SCROLL_KEY_PREFIX = 'aq_scroll_';

type SavedScrollState = {
  y: number;
  secId?: string;
  secOffset?: number;
};

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function captureSectionScroll(): SavedScrollState {
  const y = Math.round(window.scrollY || 0);
  if (y <= 20) return { y: 0 };
  const probeY = 128;
  const sections = Array.from(document.querySelectorAll<HTMLElement>('main section[id], main article[id]'));
  let bestId = '';
  let bestOffset = 0;
  for (let i = 0; i < sections.length; i += 1) {
    const el = sections[i];
    if (!el || !el.id) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 24) continue;
    if (r.top <= probeY && r.bottom > probeY) {
      bestId = el.id;
      bestOffset = Math.round(probeY - r.top);
      break;
    }
    if (r.top <= probeY) {
      bestId = el.id;
      bestOffset = Math.round(probeY - r.top);
    }
  }
  return bestId ? { y, secId: bestId, secOffset: bestOffset } : { y };
}

function readSavedScroll(routeKey: string): SavedScrollState | null {
  try {
    const raw = sessionStorage.getItem(routeKey);
    if (!raw) return null;
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as SavedScrollState;
      return typeof parsed?.y === 'number' ? parsed : null;
    }
    const y = Number(raw);
    return Number.isFinite(y) && y > 0 ? { y } : null;
  } catch {
    return null;
  }
}

export default function GlobalScrollAndTop() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ? `?${searchParams.toString()}` : '';
  const routeKey = `${SCROLL_KEY_PREFIX}${pathname}${search}`;

  const [showTop, setShowTop] = useState(false);
  const isPopRef = useRef(false);
  const restoringRef = useRef(false);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    const onPop = () => {
      isPopRef.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Restore scroll BEFORE paint on reload / back_forward anchored to section ID + offset (never drifts onto wrong section)
  useIsoLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    let timerId = 0;
    let settleId = 0;

    const revealVisibleNear = () => {
      document.querySelectorAll('.rv:not(.in), .rl:not(.in), .rr:not(.in), .rz:not(.in)').forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight + 220) {
          el.classList.add('in');
        }
      });
    };

    const instantScrollTo = (y: number) => {
      const root = document.documentElement;
      const prevBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo({ top: Math.max(0, y), left: 0, behavior: 'auto' });
      root.style.scrollBehavior = prevBehavior;
    };

    const computeTargetY = (saved: SavedScrollState): number => {
      if (saved.secId) {
        const el = document.getElementById(saved.secId);
        if (el && el.getBoundingClientRect().height >= 24) {
          const anchorY = el.getBoundingClientRect().top + window.scrollY - 128 + (saved.secOffset || 0);
          return Math.max(0, Math.round(anchorY));
        }
      }
      return Math.max(0, saved.y);
    };

    const stopOnUserInput = () => {
      if (!restoringRef.current) return;
      restoringRef.current = false;
      if (timerId) window.clearTimeout(timerId);
      if (settleId) window.clearTimeout(settleId);
    };

    const restoreSaved = () => {
      const saved = readSavedScroll(routeKey);
      if (!saved || (saved.y <= 0 && !saved.secId)) {
        if (!window.location.hash) {
          document.documentElement.classList.remove('aq-restoring-scroll');
          restoringRef.current = false;
          return;
        }
        document.documentElement.classList.remove('aq-restoring-scroll');
        return;
      }

      (window as any).__aqRestoredReloadScroll = true;
      restoringRef.current = true;
      window.addEventListener('wheel', stopOnUserInput, { passive: true, once: true });
      window.addEventListener('touchstart', stopOnUserInput, { passive: true, once: true });
      window.addEventListener('keydown', stopOnUserInput, { passive: true, once: true });

      let attempts = 0;
      const tryRestore = () => {
        if (!restoringRef.current) {
          document.documentElement.classList.remove('aq-restoring-scroll');
          return;
        }
        attempts += 1;
        const isLoadingScreen = Boolean(document.querySelector('[data-aq-loading]'));
        const targetY = computeTargetY(saved);
        const maxScrollable = document.documentElement.scrollHeight - window.innerHeight;
        const clampedTarget = Math.min(targetY, Math.max(0, maxScrollable));
        if (!isLoadingScreen && (maxScrollable >= targetY - 60 || attempts >= 35)) {
          if (Math.abs(window.scrollY - clampedTarget) > 20) {
            instantScrollTo(clampedTarget);
          }
          revealVisibleNear();
          setShowTop(window.scrollY > 360);
          document.documentElement.classList.remove('aq-restoring-scroll');
          settleId = window.setTimeout(() => {
            if (!restoringRef.current) return;
            const settledY = computeTargetY(saved);
            const settledMax = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            const clampedSettled = Math.min(settledY, settledMax);
            if (Math.abs(window.scrollY - clampedSettled) > 20) {
              instantScrollTo(clampedSettled);
              revealVisibleNear();
              setShowTop(window.scrollY > 360);
            }
            restoringRef.current = false;
          }, 120);
          return;
        }
        timerId = window.setTimeout(tryRestore, 35);
      };

      tryRestore();
    };

    const cleanupListeners = () => {
      restoringRef.current = false;
      if (timerId) window.clearTimeout(timerId);
      if (settleId) window.clearTimeout(settleId);
      window.removeEventListener('wheel', stopOnUserInput);
      window.removeEventListener('touchstart', stopOnUserInput);
      window.removeEventListener('keydown', stopOnUserInput);
    };

    if (!didMountRef.current) {
      didMountRef.current = true;
      const navEntry = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
      if (navEntry?.type === 'reload' || navEntry?.type === 'back_forward') {
        restoreSaved();
      }
      return cleanupListeners;
    }

    if (isPopRef.current) {
      isPopRef.current = false;
      restoreSaved();
    }
    return cleanupListeners;
  }, [routeKey]);

  // Passive rAF scroll listener for Go-to-Top + debounced sessionStorage write (zero scroll jank)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    let saveTimer = 0;

    const writePos = () => {
      if (restoringRef.current || document.documentElement.classList.contains('aq-restoring-scroll')) return;
      try {
        sessionStorage.setItem(routeKey, JSON.stringify(captureSectionScroll()));
      } catch {}
    };

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') writePos();
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          const shouldShow = window.scrollY > 360;
          setShowTop((prev) => (prev === shouldShow ? prev : shouldShow));
        });
      }
      if (saveTimer) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(writePos, 80);
    };

    const onLinkClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (href.startsWith('/') && !href.startsWith('/#')) writePos();
    };

    setShowTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', writePos);
    window.addEventListener('beforeunload', writePos);
    document.addEventListener('visibilitychange', onVisChange);
    document.addEventListener('click', onLinkClick, true);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (saveTimer) window.clearTimeout(saveTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', writePos);
      window.removeEventListener('beforeunload', writePos);
      document.removeEventListener('visibilitychange', onVisChange);
      document.removeEventListener('click', onLinkClick, true);
    };
  }, [routeKey]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Go to top"
      title="Go to top"
      className={`fixed bottom-14 right-3 sm:bottom-16 sm:right-5 z-40 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#0b1e4d]/95 text-white border border-white/25 shadow-lg transform-gpu will-change-transform transition-[opacity,transform] duration-200 ease-out hover:bg-[#1d4ed8] hover:scale-105 active:scale-95 cursor-pointer ${
        showTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      <ArrowUp className="w-4 h-4" />
    </button>
  );
}
