'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { ArrowUp } from 'lucide-react';

const SCROLL_KEY_PREFIX = 'aq_scroll_';

export default function GlobalScrollAndTop() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ? `?${searchParams.toString()}` : '';
  const routeKey = `${SCROLL_KEY_PREFIX}${pathname}${search}`;

  const [showTop, setShowTop] = useState(false);
  const isPopRef = useRef(false);
  const restoringRef = useRef(false);
  const didMountRef = useRef(false);

  // Use manual browser scrollRestoration so initial SSR/loading shells never clamp scrollY to 0 and erase saved scroll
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

  // Restore scroll position on reload, browser back_forward, or client-side popstate BEFORE scroll-writer can overwrite with 0
  useEffect(() => {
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

    const stopOnUserInput = () => {
      if (!restoringRef.current) return;
      restoringRef.current = false;
      if (timerId) window.clearTimeout(timerId);
      if (settleId) window.clearTimeout(settleId);
    };

    const restoreSaved = () => {
      if (window.location.hash) return;
      let saved = 0;
      try {
        saved = Number(sessionStorage.getItem(routeKey) || '0');
      } catch {
        saved = 0;
      }
      if (saved <= 0) {
        restoringRef.current = false;
        return;
      }

      restoringRef.current = true;
      window.addEventListener('wheel', stopOnUserInput, { passive: true, once: true });
      window.addEventListener('touchstart', stopOnUserInput, { passive: true, once: true });

      let attempts = 0;
      const tryRestore = () => {
        if (!restoringRef.current) return;
        attempts += 1;
        const isLoadingScreen = Boolean(document.querySelector('[data-aq-loading]'));
        const maxScrollable = document.documentElement.scrollHeight - window.innerHeight;
        if (!isLoadingScreen && maxScrollable >= saved - 60) {
          window.scrollTo({ top: saved, left: 0, behavior: 'auto' });
          revealVisibleNear();
          setShowTop(window.scrollY > 360);
          settleId = window.setTimeout(() => {
            if (!restoringRef.current) return;
            window.scrollTo({ top: saved, left: 0, behavior: 'auto' });
            revealVisibleNear();
            setShowTop(window.scrollY > 360);
            restoringRef.current = false;
          }, 180);
          return;
        }
        if (attempts < 40) {
          timerId = window.setTimeout(tryRestore, 50);
        } else {
          if (!isLoadingScreen && maxScrollable > 0) {
            window.scrollTo({ top: Math.min(saved, maxScrollable), left: 0, behavior: 'auto' });
            revealVisibleNear();
          }
          restoringRef.current = false;
        }
      };

      tryRestore();
    };

    const cleanupListeners = () => {
      restoringRef.current = false;
      if (timerId) window.clearTimeout(timerId);
      if (settleId) window.clearTimeout(settleId);
      window.removeEventListener('wheel', stopOnUserInput);
      window.removeEventListener('touchstart', stopOnUserInput);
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

  // Passive rAF-throttled scroll listener: saves scroll position & toggles Go-to-Top button
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;

    const writePos = () => {
      if (restoringRef.current) return;
      try {
        sessionStorage.setItem(routeKey, String(window.scrollY));
      } catch {}
    };

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') writePos();
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        const shouldShow = y > 360;
        setShowTop((prev) => (prev === shouldShow ? prev : shouldShow));
        writePos();
      });
    };

    setShowTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', writePos);
    window.addEventListener('beforeunload', writePos);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', writePos);
      window.removeEventListener('beforeunload', writePos);
      document.removeEventListener('visibilitychange', onVisChange);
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
      className={`fixed bottom-14 right-3 sm:bottom-16 sm:right-5 z-40 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#0b1e4d]/95 text-white border border-white/25 shadow-lg backdrop-blur-sm transform-gpu will-change-transform transition-[opacity,transform] duration-200 ease-out hover:bg-[#1d4ed8] hover:scale-105 active:scale-95 cursor-pointer ${
        showTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      <ArrowUp className="w-4 h-4" />
    </button>
  );
}
