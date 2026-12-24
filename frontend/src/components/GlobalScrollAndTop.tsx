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

  // Track browser Back/Forward (popstate) globally so component remounts never miss it
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'auto';
    }
    const onPop = () => {
      isPopRef.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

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
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', writePos);
      window.removeEventListener('beforeunload', writePos);
    };
  }, [routeKey]);

  // Restore scroll position on reload, browser back_forward, or client-side popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const restoreSaved = () => {
      if (window.location.hash) return;
      try {
        const saved = Number(sessionStorage.getItem(routeKey) || '0');
        if (saved > 0) {
          restoringRef.current = true;
          const jump = () => {
            window.scrollTo({ top: saved, left: 0, behavior: 'auto' });
            document.querySelectorAll('.rv:not(.in), .rl:not(.in), .rr:not(.in), .rz:not(.in)').forEach((el) => {
              if (el.getBoundingClientRect().top < window.innerHeight + 160) {
                el.classList.add('in');
              }
            });
          };
          jump();
          window.requestAnimationFrame(jump);
          window.setTimeout(() => {
            jump();
            restoringRef.current = false;
          }, 140);
        }
      } catch {
        restoringRef.current = false;
      }
    };

    if (!didMountRef.current) {
      didMountRef.current = true;
      const navEntry = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
      if (navEntry?.type === 'reload' || navEntry?.type === 'back_forward') {
        restoreSaved();
      }
      return;
    }

    if (isPopRef.current) {
      isPopRef.current = false;
      restoreSaved();
    }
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
