'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { api } from '@/lib/api';

export default function WebVitalsReporter() {
  const pathname = usePathname();
  const sentRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined' || !('PerformanceObserver' in window)) return;
    if (sentRef.current === pathname) return;

    let lcpMs: number | null = null;
    let clsScore = 0;
    let inpMs: number | null = null;

    const observers: PerformanceObserver[] = [];
    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) lcpMs = Math.round(last.startTime * 10) / 10;
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObs);
    } catch { /* unsupported browser */ }

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { value?: number; hadRecentInput?: boolean }>) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            clsScore += entry.value;
          }
        }
      });
      clsObs.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObs);
    } catch { /* unsupported browser */ }

    try {
      const fidObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { processingStart?: number }>) {
          if (typeof entry.processingStart === 'number') {
            const val = Math.round((entry.processingStart - entry.startTime) * 10) / 10;
            inpMs = inpMs === null ? val : Math.max(inpMs, val);
          }
        }
      });
      fidObs.observe({ type: 'first-input', buffered: true });
      observers.push(fidObs);
    } catch { /* unsupported browser */ }

    const timer = window.setTimeout(() => {
      if (sentRef.current === pathname) return;
      sentRef.current = pathname;
      const device = window.innerWidth < 768 ? 'mobile' : 'desktop';
      api.post('/sections/web-vitals/', {
        route: pathname || '/',
        lcp_ms: lcpMs,
        inp_ms: inpMs,
        cls_score: Math.round(clsScore * 10000) / 10000,
        device,
      }).catch(() => {});
    }, 3500);

    return () => {
      window.clearTimeout(timer);
      observers.forEach((o) => o.disconnect());
    };
  }, [pathname]);

  return null;
}
