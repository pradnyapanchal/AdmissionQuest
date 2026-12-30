'use client';

import React, { useEffect, useRef } from 'react';

type SolarPlanetKind =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

/**
 * Exact safe horizontal bounds [minX, maxX] inside the remastered exact reading girl's midnight-indigo hair
 * for any normalized y in [0.04..0.36] on the 1024x402 desktop canvas.
 */
function getDesktopHairSpan(ny: number): [number, number] {
  const y = Math.max(0.04, Math.min(0.36, ny));
  if (y < 0.14) {
    const t = (y - 0.04) / 0.10;
    return [0.620 - t * 0.005, 0.952 - t * 0.012];
  }
  if (y < 0.24) {
    const t = (y - 0.14) / 0.10;
    return [0.615 + t * 0.025, 0.940 - t * 0.032];
  }
  const t = (y - 0.24) / 0.12;
  return [0.640 + t * 0.042, 0.908 - t * 0.025];
}

function clampToDesktopHair(x: number, y: number, padX = 0.022): { x: number; y: number; hitX: number; hitY: number } {
  let hitY = 0;
  let ny = y;
  if (ny < 0.06) { ny = 0.06; hitY = 1; }
  else if (ny > 0.34) { ny = 0.34; hitY = -1; }
  const [rawMin, rawMax] = getDesktopHairSpan(ny);
  const minX = rawMin + padX;
  const maxX = Math.max(minX + 0.02, rawMax - padX);
  let hitX = 0;
  let nx = x;
  if (nx < minX) { nx = minX; hitX = 1; }
  else if (nx > maxX) { nx = maxX; hitX = -1; }
  return { x: nx, y: ny, hitX, hitY };
}

/**
 * Mobile & Tablet Galaxy Overlay — strictly clipped inside the centered anime girl's hair (400x400)
 * Shows all 9 bright Solar System bodies (Mercury, Venus, Earth, Moon, Mars, Jupiter, Saturn, Uranus, Neptune),
 * 2 non-colliding sleek rockets, and twinkling stars on mobile & tablet screens!
 */
export const MobileGalaxyOverlay: React.FC = () => {
  const cvRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) return;
    const cv = cvRef.current;
    if (!cv) return;
    const cx = cv.getContext('2d');
    if (!cx) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let alive = true;
    let inView = true;
    let rafId = 0;
    let initRaf = 0;
    let lastDraw = 0;

    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const getMobileSpan = (ny: number): [number, number] => {
      const y = Math.max(0.04, Math.min(0.36, ny));
      if (y < 0.18) {
        const t = (y - 0.04) / 0.14;
        return [0.14 + t * 0.05, 0.89 - t * 0.07];
      }
      const t = (y - 0.18) / 0.18;
      return [0.19 + t * 0.10, 0.82 - t * 0.10];
    };

    const mStars = [
      { x: 0.18, y: 0.06, r: 1.3, p: 0.2, sp: 1.4, gold: true },
      { x: 0.30, y: 0.09, r: 1.0, p: 1.4, sp: 1.8, gold: false },
      { x: 0.44, y: 0.05, r: 1.4, p: 2.8, sp: 1.3, gold: false },
      { x: 0.60, y: 0.08, r: 1.3, p: 0.7, sp: 1.5, gold: true },
      { x: 0.76, y: 0.06, r: 1.2, p: 2.1, sp: 1.7, gold: false },
      { x: 0.86, y: 0.12, r: 1.1, p: 3.6, sp: 1.6, gold: true },
      { x: 0.22, y: 0.18, r: 1.2, p: 4.1, sp: 1.4, gold: false },
      { x: 0.38, y: 0.17, r: 1.0, p: 1.1, sp: 1.9, gold: false },
      { x: 0.54, y: 0.16, r: 1.4, p: 2.9, sp: 1.3, gold: true },
      { x: 0.70, y: 0.18, r: 1.1, p: 5.0, sp: 1.5, gold: false },
      { x: 0.82, y: 0.22, r: 1.0, p: 0.9, sp: 1.7, gold: false },
      { x: 0.26, y: 0.29, r: 1.2, p: 3.3, sp: 1.5, gold: true },
      { x: 0.48, y: 0.27, r: 1.1, p: 4.7, sp: 1.6, gold: false },
      { x: 0.66, y: 0.28, r: 1.2, p: 1.9, sp: 1.4, gold: true },
      { x: 0.36, y: 0.34, r: 1.0, p: 2.4, sp: 1.8, gold: false },
      { x: 0.58, y: 0.34, r: 1.1, p: 5.4, sp: 1.3, gold: false },
    ];

    const mPlanets = [
      { c0: '#f1f5f9', c1: '#64748b', r: 4.8, x: 0.60, y: 0.13, vx: 0.02, vy: 0.012, ring: 0 }, // Mercury
      { c0: '#fef3c7', c1: '#f59e0b', r: 6.4, x: 0.42, y: 0.23, vx: 0.022, vy: -0.014, ring: 0 }, // Venus
      { c0: '#60a5fa', c1: '#2563eb', r: 7.4, x: 0.55, y: 0.19, vx: -0.018, vy: 0.013, ring: 0, earth: true }, // Earth
      { c0: '#f8fafc', c1: '#94a3b8', r: 4.2, x: 0.48, y: 0.28, vx: 0.019, vy: -0.012, ring: 0 }, // Moon
      { c0: '#fdba74', c1: '#dc2626', r: 6.0, x: 0.68, y: 0.23, vx: -0.02, vy: -0.012, ring: 0 }, // Mars
      { c0: '#fef3c7', c1: '#c26b2a', r: 9.2, x: 0.34, y: 0.27, vx: 0.016, vy: 0.01, ring: 0 }, // Jupiter
      { c0: '#fef9c3', c1: '#d99b38', r: 7.8, x: 0.72, y: 0.15, vx: -0.017, vy: 0.011, ring: 1 }, // Saturn
      { c0: '#ecfeff', c1: '#06b6d4', r: 6.6, x: 0.62, y: 0.29, vx: -0.018, vy: -0.011, ring: 2 }, // Uranus
      { c0: '#93c5fd', c1: '#1d4ed8', r: 6.8, x: 0.46, y: 0.32, vx: 0.017, vy: -0.013, ring: 0 }, // Neptune
    ];

    const mRockets = [
      { x: 0.38, y: 0.28, vx: 0.09, vy: -0.05, tx: 0.72, ty: 0.15 },
      { x: 0.70, y: 0.18, vx: -0.08, vy: 0.04, tx: 0.36, ty: 0.28 },
    ];

    let last = performance.now();
    const draw = (now: number) => {
      if (!alive || !inView) return;
      if (now - lastDraw < 32) {
        if (!prefersReduced) rafId = window.requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!document.hidden && W > 40) {
        const t = now * 0.001;
        cx.clearRect(0, 0, W, H);
        cx.save();
        // Clip strictly inside the remastered exact girl's wide billowing cosmic hair
        cx.beginPath();
        cx.moveTo(W * 0.12, 0);
        cx.lineTo(W * 0.91, 0);
        cx.bezierCurveTo(W * 0.92, H * 0.14, W * 0.86, H * 0.27, W * 0.76, H * 0.35);
        cx.bezierCurveTo(W * 0.64, H * 0.42, W * 0.36, H * 0.42, W * 0.24, H * 0.35);
        cx.bezierCurveTo(W * 0.14, H * 0.25, W * 0.10, H * 0.12, W * 0.12, 0);
        cx.closePath();
        cx.clip();

        for (const s of mStars) {
          const tw = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * s.sp + s.p));
          const sx = s.x * W;
          const sy = s.y * H;
          cx.fillStyle = s.gold ? `rgba(254,240,138,${tw.toFixed(2)})` : `rgba(224,242,254,${tw.toFixed(2)})`;
          cx.beginPath();
          cx.arc(sx, sy, s.r, 0, 6.283);
          cx.fill();
        }

        for (const p of mPlanets) {
          if (!prefersReduced) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.y < 0.11) { p.y = 0.11; p.vy = Math.abs(p.vy); }
            if (p.y > 0.33) { p.y = 0.33; p.vy = -Math.abs(p.vy); }
            const [lo, hi] = getMobileSpan(p.y);
            if (p.x < lo + 0.03) { p.x = lo + 0.03; p.vx = Math.abs(p.vx); }
            if (p.x > hi - 0.03) { p.x = hi - 0.03; p.vx = -Math.abs(p.vx); }
          }
          const px = p.x * W;
          const py = p.y * H;
          const pr = p.r * Math.min(1.0, W / 360);
          if (p.ring > 0) {
            cx.save();
            cx.translate(px, py);
            cx.rotate(p.ring === 1 ? -0.34 : 1.15);
            cx.strokeStyle = p.ring === 1 ? 'rgba(254,243,199,0.88)' : 'rgba(186,230,253,0.72)';
            cx.lineWidth = p.ring === 1 ? 1.8 : 1.1;
            cx.beginPath();
            cx.ellipse(0, 0, pr * 1.9, pr * 0.45, 0, 0, 6.283);
            cx.stroke();
            cx.restore();
          }
          const g = cx.createRadialGradient(px - pr * 0.32, py - pr * 0.32, pr * 0.08, px, py, pr);
          g.addColorStop(0, p.c0);
          g.addColorStop(1, p.c1);
          cx.fillStyle = g;
          cx.beginPath();
          cx.arc(px, py, pr, 0, 6.283);
          cx.fill();
          if ((p as any).earth) {
            cx.fillStyle = 'rgba(74,222,128,0.85)';
            cx.beginPath();
            cx.arc(px - pr * 0.2, py - pr * 0.1, pr * 0.36, 0, 6.283);
            cx.arc(px + pr * 0.24, py + pr * 0.15, pr * 0.28, 0, 6.283);
            cx.fill();
          }
        }

        for (let i = 0; i < mRockets.length; i++) {
          const rk = mRockets[i];
          const ot = mRockets[1 - i];
          if (!prefersReduced) {
            if (Math.hypot(rk.tx - rk.x, rk.ty - rk.y) < 0.06) {
              const wy = 0.12 + Math.random() * 0.20;
              const [lo, hi] = getMobileSpan(wy);
              rk.tx = lo + 0.04 + Math.random() * Math.max(0.06, hi - lo - 0.08);
              rk.ty = wy;
            }
            let ax = (rk.tx - rk.x) * 0.35;
            let ay = (rk.ty - rk.y) * 0.35;
            const sepD = Math.hypot(rk.x - ot.x, rk.y - ot.y) || 0.01;
            if (sepD < 0.18) {
              ax += ((rk.x - ot.x) / sepD) * 0.55;
              ay += ((rk.y - ot.y) / sepD) * 0.55;
            }
            rk.vx += ax * dt;
            rk.vy += ay * dt;
            const sp = Math.hypot(rk.vx, rk.vy) || 0.01;
            const targetSp = i === 0 ? 0.12 : 0.10;
            rk.vx = (rk.vx / sp) * targetSp;
            rk.vy = (rk.vy / sp) * targetSp;
            rk.y = Math.max(0.11, Math.min(0.32, rk.y + rk.vy * dt));
            const [lo, hi] = getMobileSpan(rk.y);
            rk.x = Math.max(lo + 0.04, Math.min(hi - 0.04, rk.x + rk.vx * dt));
          }
          const rx = rk.x * W;
          const ry = rk.y * H;
          const ang = Math.atan2(rk.vy * H, rk.vx * W) + Math.PI / 2;
          cx.save();
          cx.translate(rx, ry);
          cx.rotate(ang);
          cx.scale(0.62, 0.62);
          cx.fillStyle = 'rgba(251,146,60,0.9)';
          cx.beginPath();
          cx.moveTo(-3.2, 12);
          cx.quadraticCurveTo(0, 26, 3.2, 12);
          cx.closePath();
          cx.fill();
          cx.fillStyle = '#f8fafc';
          cx.beginPath();
          cx.moveTo(0, -18);
          cx.quadraticCurveTo(5, -5, 4.5, 11);
          cx.lineTo(-4.5, 11);
          cx.quadraticCurveTo(-5, -5, 0, -18);
          cx.closePath();
          cx.fill();
          cx.fillStyle = '#1e293b';
          cx.beginPath();
          cx.moveTo(0, -18);
          cx.lineTo(3.5, -9);
          cx.lineTo(-3.5, -9);
          cx.closePath();
          cx.fill();
          cx.restore();
        }

        cx.restore();
      }
      if (!prefersReduced) rafId = window.requestAnimationFrame(draw);
    };

    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => window.requestAnimationFrame(resize)) : null;
    if (ro) ro.observe(cv);
    const io =
      'IntersectionObserver' in window
        ? new IntersectionObserver((entries) => {
            const vis = Boolean(entries[0]?.isIntersecting);
            if (vis === inView) return;
            inView = vis;
            if (vis && !prefersReduced) {
              window.cancelAnimationFrame(rafId);
              rafId = window.requestAnimationFrame(draw);
            } else if (!vis) {
              window.cancelAnimationFrame(rafId);
            }
          })
        : null;
    if (io) io.observe(cv);
    const onResize = () => window.requestAnimationFrame(resize);
    window.addEventListener('resize', onResize);
    initRaf = window.requestAnimationFrame(() => {
      if (!alive) return;
      resize();
      draw(performance.now());
    });
    return () => {
      alive = false;
      window.cancelAnimationFrame(initRaf);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={cvRef}
      className="aq-mobile-galaxy-canvas"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 3 }}
    />
  );
};

export const ExactHeroBackdrop: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 960) return;
    const host = hostRef.current;
    const cv = canvasRef.current;
    if (!host || !cv) return;
    const cx = cv.getContext('2d');
    if (!cx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let vis = true;
    let alive = true;
    let inView = true;
    let rafId = 0;
    let initRaf = 0;
    let lastDraw = 0;

    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Map normalized 1024x402 coordinates identically to CSS `object-fit: cover; object-position: right top`
    // so planets & rockets NEVER drift outside the girl's hair at ANY screen width or aspect ratio!
    const getCoverMetrics = () => {
      const imgRatio = 1024 / 402;
      const boxRatio = W / Math.max(1, H);
      const scale = boxRatio > imgRatio ? W / 1024 : H / 402;
      const drawW = 1024 * scale;
      const drawH = 402 * scale;
      const offX = W - drawW; // right aligned
      const offY = 0;         // top aligned
      return { drawW, drawH, offX, offY, scale };
    };

    const stars = [
      { x: 0.632, y: 0.045, r: 1.6, p: 0.2, sp: 1.25, tint: '255,244,214', spike: true },
      { x: 0.672, y: 0.085, r: 1.1, p: 1.4, sp: 1.75, tint: '224,242,254', spike: false },
      { x: 0.715, y: 0.038, r: 1.5, p: 2.7, sp: 1.2, tint: '255,255,255', spike: true },
      { x: 0.758, y: 0.072, r: 1.2, p: 0.9, sp: 1.6, tint: '254,243,199', spike: false },
      { x: 0.805, y: 0.042, r: 1.7, p: 3.5, sp: 1.35, tint: '255,255,255', spike: true },
      { x: 0.852, y: 0.068, r: 1.1, p: 4.8, sp: 1.85, tint: '219,234,254', spike: false },
      { x: 0.898, y: 0.045, r: 1.6, p: 1.1, sp: 1.4, tint: '254,240,138', spike: true },
      { x: 0.942, y: 0.078, r: 1.4, p: 2.2, sp: 1.65, tint: '224,242,254', spike: true },
      { x: 0.625, y: 0.145, r: 1.3, p: 3.9, sp: 1.45, tint: '255,255,255', spike: false },
      { x: 0.665, y: 0.168, r: 1.5, p: 0.6, sp: 1.3, tint: '254,243,199', spike: true },
      { x: 0.708, y: 0.132, r: 1.1, p: 5.1, sp: 1.9, tint: '224,242,254', spike: false },
      { x: 0.748, y: 0.165, r: 1.4, p: 1.8, sp: 1.5, tint: '255,255,255', spike: true },
      { x: 0.795, y: 0.135, r: 1.0, p: 2.9, sp: 1.7, tint: '219,234,254', spike: false },
      { x: 0.838, y: 0.158, r: 1.6, p: 4.3, sp: 1.25, tint: '254,240,138', spike: true },
      { x: 0.882, y: 0.128, r: 1.2, p: 0.4, sp: 1.8, tint: '224,242,254', spike: false },
      { x: 0.928, y: 0.152, r: 1.4, p: 3.1, sp: 1.4, tint: '255,255,255', spike: true },
      { x: 0.642, y: 0.225, r: 1.5, p: 1.5, sp: 1.35, tint: '254,243,199', spike: true },
      { x: 0.688, y: 0.242, r: 1.1, p: 4.0, sp: 1.75, tint: '224,242,254', spike: false },
      { x: 0.732, y: 0.215, r: 1.3, p: 2.4, sp: 1.55, tint: '255,255,255', spike: false },
      { x: 0.778, y: 0.238, r: 1.5, p: 5.3, sp: 1.3, tint: '254,240,138', spike: true },
      { x: 0.822, y: 0.218, r: 1.0, p: 0.8, sp: 1.9, tint: '219,234,254', spike: false },
      { x: 0.865, y: 0.235, r: 1.4, p: 3.7, sp: 1.45, tint: '224,242,254', spike: true },
      { x: 0.905, y: 0.222, r: 1.1, p: 2.0, sp: 1.65, tint: '255,255,255', spike: false },
      { x: 0.668, y: 0.298, r: 1.3, p: 4.5, sp: 1.5, tint: '255,255,255', spike: true },
      { x: 0.712, y: 0.318, r: 1.1, p: 1.2, sp: 1.8, tint: '224,242,254', spike: false },
      { x: 0.758, y: 0.295, r: 1.5, p: 3.3, sp: 1.25, tint: '254,243,199', spike: true },
      { x: 0.802, y: 0.312, r: 1.2, p: 5.6, sp: 1.6, tint: '219,234,254', spike: false },
      { x: 0.848, y: 0.292, r: 1.4, p: 0.5, sp: 1.4, tint: '255,255,255', spike: true },
      { x: 0.885, y: 0.285, r: 1.0, p: 2.6, sp: 1.85, tint: '254,240,138', spike: false },
      { x: 0.692, y: 0.358, r: 1.1, p: 4.2, sp: 1.55, tint: '224,242,254', spike: false },
      { x: 0.742, y: 0.365, r: 1.3, p: 1.7, sp: 1.4, tint: '255,255,255', spike: true },
      { x: 0.795, y: 0.355, r: 1.0, p: 3.8, sp: 1.7, tint: '254,243,199', spike: false },
      { x: 0.838, y: 0.348, r: 1.2, p: 0.9, sp: 1.6, tint: '224,242,254', spike: false },
      { x: 0.918, y: 0.098, r: 1.0, p: 4.9, sp: 1.95, tint: '255,255,255', spike: false },
    ];

    // All 9 bright, unique Solar System bodies spread cleanly across her ENTIRE wide billowing hair!
    type PlanetSpec = {
      kind: SolarPlanetKind;
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
    };
    const planets: PlanetSpec[] = [
      { kind: 'mercury', x: 0.652, y: 0.088, vx: 0.009, vy: 0.005, r: 6.4 },
      { kind: 'venus', x: 0.715, y: 0.195, vx: 0.0085, vy: -0.0055, r: 9.2 },
      { kind: 'earth', x: 0.782, y: 0.095, vx: -0.0075, vy: 0.006, r: 11.2 },
      { kind: 'moon', x: 0.748, y: 0.275, vx: 0.008, vy: -0.005, r: 6.0 },
      { kind: 'mars', x: 0.875, y: 0.238, vx: -0.0085, vy: -0.0055, r: 8.8 },
      { kind: 'jupiter', x: 0.675, y: 0.248, vx: 0.0065, vy: 0.0045, r: 14.0 },
      { kind: 'saturn', x: 0.892, y: 0.095, vx: -0.007, vy: 0.005, r: 12.2 },
      { kind: 'uranus', x: 0.822, y: 0.295, vx: -0.0075, vy: -0.0045, r: 9.8 },
      { kind: 'neptune', x: 0.728, y: 0.325, vx: 0.0075, vy: -0.005, r: 10.0 },
    ];

    // Two orbiting space satellites gliding inside her galaxy hair!
    const satellites = [
      { x: 0.665, y: 0.145, vx: 0.016, vy: 0.007, rot: 0.28, scale: 0.92 },
      { x: 0.865, y: 0.168, vx: -0.014, vy: 0.008, rot: -0.32, scale: 0.82 },
    ];

    const drawSatellite = (sx: number, sy: number, rot: number, t: number, scaleMul: number) => {
      cx.save();
      cx.translate(sx, sy);
      cx.rotate(rot + Math.sin(t * 0.9) * 0.12);
      const sc = Math.max(0.65, Math.min(1.0, W / 1280)) * scaleMul;
      cx.scale(sc, sc);

      // Solar panel wings (left & right royal-blue/cyan photovoltaic grids)
      cx.strokeStyle = '#93c5fd';
      cx.lineWidth = 1.0;
      const drawWing = (x0: number) => {
        const wg = cx.createLinearGradient(x0, -4.5, x0 + 13, 4.5);
        wg.addColorStop(0, '#1d4ed8');
        wg.addColorStop(0.5, '#38bdf8');
        wg.addColorStop(1, '#1e40af');
        cx.fillStyle = wg;
        cx.fillRect(x0, -4.5, 13, 9);
        cx.strokeRect(x0, -4.5, 13, 9);
        cx.beginPath();
        cx.moveTo(x0 + 4.3, -4.5); cx.lineTo(x0 + 4.3, 4.5);
        cx.moveTo(x0 + 8.6, -4.5); cx.lineTo(x0 + 8.6, 4.5);
        cx.moveTo(x0, 0); cx.lineTo(x0 + 13, 0);
        cx.stroke();
      };
      drawWing(-18.5);
      drawWing(5.5);

      // Connecting struts
      cx.strokeStyle = '#cbd5e1';
      cx.lineWidth = 1.4;
      cx.beginPath();
      cx.moveTo(-5.5, 0); cx.lineTo(-4.2, 0);
      cx.moveTo(4.2, 0); cx.lineTo(5.5, 0);
      cx.stroke();

      // Central metallic gold-foil satellite bus
      const busG = cx.createLinearGradient(-4.5, -5, 4.5, 5);
      busG.addColorStop(0, '#fef08a');
      busG.addColorStop(0.5, '#f59e0b');
      busG.addColorStop(1, '#92400e');
      cx.fillStyle = busG;
      cx.strokeStyle = '#e2e8f0';
      cx.lineWidth = 0.9;
      cx.fillRect(-4.5, -5, 9, 10);
      cx.strokeRect(-4.5, -5, 9, 10);

      // Parabolic dish antenna on top
      cx.strokeStyle = '#e2e8f0';
      cx.lineWidth = 1.1;
      cx.beginPath();
      cx.moveTo(0, -5); cx.lineTo(0, -8.5);
      cx.arc(0, -9.5, 3.2, 0.25 * Math.PI, 0.75 * Math.PI, true);
      cx.stroke();

      // Blinking telemetry beacon
      const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 5.2));
      cx.fillStyle = `rgba(56,189,248,${blink.toFixed(2)})`;
      cx.beginPath();
      cx.arc(0, -10.2, 1.8, 0, 6.283);
      cx.fill();
      cx.restore();
    };

    type RocketAgent = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      tx: number;
      ty: number;
      speed: number;
      scale: number;
      trail: Array<{ x: number; y: number; age: number }>;
    };

    const pickHairWaypoint = (avoidX: number, avoidY: number) => {
      for (let tries = 0; tries < 14; tries++) {
        const wy = 0.095 + Math.random() * 0.205;
        const [lo, hi] = getDesktopHairSpan(wy);
        const wx = lo + 0.03 + Math.random() * Math.max(0.04, hi - lo - 0.06);
        if (Math.hypot(wx - avoidX, wy - avoidY) > 0.09) {
          return { x: wx, y: wy };
        }
      }
      return { x: 0.78, y: 0.20 };
    };

    const rockets: RocketAgent[] = [
      { x: 0.70, y: 0.27, vx: 0.048, vy: -0.03, tx: 0.87, ty: 0.12, speed: 0.056, scale: 0.86, trail: [] },
      { x: 0.87, y: 0.16, vx: -0.044, vy: 0.028, tx: 0.70, ty: 0.26, speed: 0.05, scale: 0.74, trail: [] },
    ];

    type FogPuff = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      age: number;
      life: number;
      warm: boolean;
    };
    const fogPuffs: FogPuff[] = [];

    // Exact pixel-locked clip polygon following the remastered exact girl's wide billowing midnight-indigo hair
    const clipHair = (offX: number, offY: number, drawW: number, drawH: number) => {
      const px = (nx: number) => offX + nx * drawW;
      const py = (ny: number) => offY + ny * drawH;
      cx.beginPath();
      cx.moveTo(px(0.610), py(0));
      cx.lineTo(px(0.964), py(0));
      cx.bezierCurveTo(px(0.968), py(0.13), px(0.942), py(0.24), px(0.908), py(0.325));
      cx.bezierCurveTo(px(0.868), py(0.39), px(0.825), py(0.42), px(0.77), py(0.42));
      cx.bezierCurveTo(px(0.715), py(0.42), px(0.672), py(0.37), px(0.642), py(0.285));
      cx.bezierCurveTo(px(0.608), py(0.19), px(0.600), py(0.095), px(0.610), py(0));
      cx.closePath();
      cx.clip();
    };

    const drawSolarPlanet = (p: PlanetSpec, px: number, py: number, pr: number) => {
      const isSaturn = p.kind === 'saturn';
      const isUranus = p.kind === 'uranus';
      const ringTilt = isSaturn ? -0.34 : 1.18;

      cx.save();

      const haloMap: Record<SolarPlanetKind, string> = {
        mercury: '226,232,240',
        venus: '253,224,71',
        earth: '56,189,248',
        moon: '241,245,249',
        mars: '251,146,60',
        jupiter: '251,191,36',
        saturn: '254,240,138',
        uranus: '103,232,249',
        neptune: '96,165,250',
      };
      const halo = cx.createRadialGradient(px, py, pr * 0.75, px, py, pr * 1.72);
      halo.addColorStop(0, `rgba(${haloMap[p.kind]},0.28)`);
      halo.addColorStop(1, `rgba(${haloMap[p.kind]},0)`);
      cx.fillStyle = halo;
      cx.beginPath();
      cx.arc(px, py, pr * 1.72, 0, 6.283);
      cx.fill();

      if (isSaturn || isUranus) {
        cx.save();
        cx.translate(px, py);
        cx.rotate(ringTilt);
        if (isSaturn) {
          cx.strokeStyle = 'rgba(254,243,199,0.82)';
          cx.lineWidth = Math.max(2.1, pr * 0.2);
          cx.beginPath();
          cx.ellipse(0, 0, pr * 2.1, pr * 0.5, 0, Math.PI, Math.PI * 2);
          cx.stroke();
          cx.strokeStyle = 'rgba(234,195,120,0.7)';
          cx.lineWidth = Math.max(1.4, pr * 0.12);
          cx.beginPath();
          cx.ellipse(0, 0, pr * 1.62, pr * 0.38, 0, Math.PI, Math.PI * 2);
          cx.stroke();
        } else {
          cx.strokeStyle = 'rgba(186,230,253,0.65)';
          cx.lineWidth = 1.25;
          cx.beginPath();
          cx.ellipse(0, 0, pr * 1.72, pr * 0.32, 0, Math.PI, Math.PI * 2);
          cx.stroke();
        }
        cx.restore();
      }

      cx.save();
      cx.beginPath();
      cx.arc(px, py, pr, 0, 6.283);
      cx.clip();

      const g = cx.createRadialGradient(px - pr * 0.34, py - pr * 0.34, pr * 0.08, px, py, pr * 1.15);
      if (p.kind === 'mercury') {
        g.addColorStop(0, '#f1f5f9');
        g.addColorStop(0.55, '#94a3b8');
        g.addColorStop(1, '#475569');
      } else if (p.kind === 'venus') {
        g.addColorStop(0, '#fef9c3');
        g.addColorStop(0.48, '#fbbf24');
        g.addColorStop(1, '#b45309');
      } else if (p.kind === 'earth') {
        g.addColorStop(0, '#7dd3fc');
        g.addColorStop(0.5, '#2563eb');
        g.addColorStop(1, '#1e3a8a');
      } else if (p.kind === 'moon') {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, '#cbd5e1');
        g.addColorStop(1, '#64748b');
      } else if (p.kind === 'mars') {
        g.addColorStop(0, '#fed7aa');
        g.addColorStop(0.45, '#ea580c');
        g.addColorStop(1, '#9a3412');
      } else if (p.kind === 'jupiter') {
        g.addColorStop(0, '#fef3c7');
        g.addColorStop(0.55, '#e0ac69');
        g.addColorStop(1, '#9a5b28');
      } else if (p.kind === 'saturn') {
        g.addColorStop(0, '#fefce8');
        g.addColorStop(0.52, '#f2cf7e');
        g.addColorStop(1, '#a1742c');
      } else if (p.kind === 'uranus') {
        g.addColorStop(0, '#ecfeff');
        g.addColorStop(0.52, '#67e8f9');
        g.addColorStop(1, '#0891b2');
      } else {
        g.addColorStop(0, '#93c5fd');
        g.addColorStop(0.5, '#3b82f6');
        g.addColorStop(1, '#1d4ed8');
      }
      cx.fillStyle = g;
      cx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

      if (p.kind === 'mercury' || p.kind === 'moon') {
        cx.fillStyle = p.kind === 'moon' ? 'rgba(100,116,139,0.38)' : 'rgba(51,65,85,0.42)';
        cx.beginPath();
        cx.arc(px - pr * 0.25, py - pr * 0.14, pr * 0.24, 0, 6.283);
        cx.arc(px + pr * 0.26, py + pr * 0.18, pr * 0.2, 0, 6.283);
        cx.arc(px + pr * 0.08, py - pr * 0.4, pr * 0.14, 0, 6.283);
        cx.fill();
      } else if (p.kind === 'venus') {
        cx.save();
        cx.translate(px, py);
        cx.rotate(-0.18);
        cx.fillStyle = 'rgba(255,251,235,0.42)';
        cx.fillRect(-pr, -pr * 0.42, pr * 2, pr * 0.22);
        cx.fillStyle = 'rgba(217,119,6,0.28)';
        cx.fillRect(-pr, pr * 0.04, pr * 2, pr * 0.22);
        cx.restore();
      } else if (p.kind === 'earth') {
        cx.fillStyle = 'rgba(74,222,128,0.88)';
        cx.beginPath();
        cx.ellipse(px - pr * 0.26, py - pr * 0.16, pr * 0.38, pr * 0.24, -0.3, 0, 6.283);
        cx.ellipse(px + pr * 0.28, py + pr * 0.16, pr * 0.32, pr * 0.26, 0.4, 0, 6.283);
        cx.fill();
        cx.strokeStyle = 'rgba(255,255,255,0.72)';
        cx.lineWidth = Math.max(1.1, pr * 0.11);
        cx.lineCap = 'round';
        cx.beginPath();
        cx.moveTo(px - pr * 0.58, py - pr * 0.02);
        cx.quadraticCurveTo(px - pr * 0.1, py - pr * 0.22, px + pr * 0.45, py - pr * 0.04);
        cx.stroke();
      } else if (p.kind === 'mars') {
        cx.fillStyle = 'rgba(154,52,18,0.38)';
        cx.beginPath();
        cx.ellipse(px + pr * 0.2, py - pr * 0.06, pr * 0.32, pr * 0.2, 0.3, 0, 6.283);
        cx.fill();
        cx.fillStyle = 'rgba(255,255,255,0.82)';
        cx.beginPath();
        cx.ellipse(px - pr * 0.06, py - pr * 0.84, pr * 0.36, pr * 0.15, -0.1, 0, 6.283);
        cx.fill();
      } else if (p.kind === 'jupiter') {
        cx.save();
        cx.translate(px, py);
        cx.rotate(-0.14);
        const bands = [
          { y: -0.7, h: 0.18, c: 'rgba(180,108,58,0.52)' },
          { y: -0.42, h: 0.16, c: 'rgba(255,248,220,0.52)' },
          { y: -0.18, h: 0.2, c: 'rgba(194,95,42,0.54)' },
          { y: 0.12, h: 0.16, c: 'rgba(254,243,199,0.48)' },
          { y: 0.36, h: 0.18, c: 'rgba(161,74,34,0.5)' },
        ];
        for (const b of bands) {
          cx.fillStyle = b.c;
          cx.fillRect(-pr, b.y * pr, pr * 2, b.h * pr);
        }
        cx.fillStyle = 'rgba(220,76,28,0.92)';
        cx.beginPath();
        cx.ellipse(pr * 0.24, pr * 0.2, pr * 0.26, pr * 0.15, 0.05, 0, 6.283);
        cx.fill();
        cx.restore();
      } else if (p.kind === 'saturn') {
        cx.save();
        cx.translate(px, py);
        cx.rotate(ringTilt);
        cx.fillStyle = 'rgba(255,251,235,0.38)';
        cx.fillRect(-pr, -pr * 0.48, pr * 2, pr * 0.2);
        cx.fillStyle = 'rgba(180,132,60,0.3)';
        cx.fillRect(-pr, -pr * 0.1, pr * 2, pr * 0.22);
        cx.restore();
      } else if (p.kind === 'neptune') {
        cx.save();
        cx.translate(px, py);
        cx.rotate(-0.2);
        cx.strokeStyle = 'rgba(224,242,254,0.72)';
        cx.lineWidth = 1.05;
        cx.beginPath();
        cx.moveTo(-pr * 0.52, -pr * 0.22);
        cx.lineTo(pr * 0.42, -pr * 0.18);
        cx.moveTo(-pr * 0.18, pr * 0.32);
        cx.lineTo(pr * 0.52, pr * 0.28);
        cx.stroke();
        cx.restore();
      }

      // Soft 3D terminator shadow (balanced so planets stay bright & clearly visible!)
      const shade = cx.createRadialGradient(
        px - pr * 0.42,
        py - pr * 0.4,
        pr * 0.55,
        px + pr * 0.18,
        py + pr * 0.18,
        pr * 1.15
      );
      shade.addColorStop(0, 'rgba(6,12,42,0)');
      shade.addColorStop(1, 'rgba(6,14,48,0.38)');
      cx.fillStyle = shade;
      cx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

      cx.strokeStyle = p.kind === 'earth' ? 'rgba(125,211,252,0.82)' : 'rgba(255,255,255,0.52)';
      cx.lineWidth = 1.15;
      cx.beginPath();
      cx.arc(px, py, pr - 0.6, Math.PI * 0.92, Math.PI * 1.66);
      cx.stroke();
      cx.restore();

      if (isSaturn || isUranus) {
        cx.save();
        cx.translate(px, py);
        cx.rotate(ringTilt);
        if (isSaturn) {
          cx.strokeStyle = 'rgba(254,243,199,0.95)';
          cx.lineWidth = Math.max(2.2, pr * 0.2);
          cx.beginPath();
          cx.ellipse(0, 0, pr * 2.1, pr * 0.5, 0, 0, Math.PI);
          cx.stroke();
          cx.strokeStyle = 'rgba(234,195,120,0.85)';
          cx.lineWidth = Math.max(1.4, pr * 0.12);
          cx.beginPath();
          cx.ellipse(0, 0, pr * 1.62, pr * 0.38, 0, 0, Math.PI);
          cx.stroke();
        } else {
          cx.strokeStyle = 'rgba(186,230,253,0.82)';
          cx.lineWidth = 1.3;
          cx.beginPath();
          cx.ellipse(0, 0, pr * 1.72, pr * 0.32, 0, 0, Math.PI);
          cx.stroke();
        }
        cx.restore();
      }

      cx.restore();
    };

    const drawAerospaceRocket = (rx: number, ry: number, angle: number, t: number, scaleMul: number) => {
      cx.save();
      cx.translate(rx, ry);
      cx.rotate(angle);
      const scale = Math.max(0.62, Math.min(0.95, W / 1320)) * scaleMul;
      cx.scale(scale, scale);

      const fl = 0.88 + 0.2 * Math.sin(t * 28);
      cx.save();
      cx.scale(1, fl);
      const outerPlume = cx.createLinearGradient(0, 14, 0, 34);
      outerPlume.addColorStop(0, 'rgba(251,146,60,0.95)');
      outerPlume.addColorStop(0.5, 'rgba(249,115,22,0.55)');
      outerPlume.addColorStop(1, 'rgba(249,115,22,0)');
      cx.fillStyle = outerPlume;
      cx.beginPath();
      cx.moveTo(-4, 15);
      cx.quadraticCurveTo(0, 34, 4, 15);
      cx.closePath();
      cx.fill();

      const innerCore = cx.createLinearGradient(0, 14, 0, 26);
      innerCore.addColorStop(0, '#ffffff');
      innerCore.addColorStop(0.45, '#bae6fd');
      innerCore.addColorStop(1, 'rgba(56,189,248,0)');
      cx.fillStyle = innerCore;
      cx.beginPath();
      cx.moveTo(-2, 15);
      cx.quadraticCurveTo(0, 26, 2, 15);
      cx.closePath();
      cx.fill();
      cx.restore();

      cx.fillStyle = '#334155';
      cx.beginPath();
      cx.moveTo(-3.4, 12.5);
      cx.lineTo(-4.5, 15.5);
      cx.lineTo(4.5, 15.5);
      cx.lineTo(3.4, 12.5);
      cx.closePath();
      cx.fill();

      cx.fillStyle = '#64748b';
      cx.beginPath();
      cx.moveTo(-4.8, 4.5);
      cx.lineTo(-11, 14);
      cx.lineTo(-5.2, 13);
      cx.closePath();
      cx.fill();
      cx.beginPath();
      cx.moveTo(4.8, 4.5);
      cx.lineTo(11, 14);
      cx.lineTo(5.2, 13);
      cx.closePath();
      cx.fill();

      const hullG = cx.createLinearGradient(-6, 0, 6, 0);
      hullG.addColorStop(0, '#cbd5e1');
      hullG.addColorStop(0.32, '#ffffff');
      hullG.addColorStop(0.7, '#e2e8f0');
      hullG.addColorStop(1, '#64748b');
      cx.fillStyle = hullG;
      cx.beginPath();
      cx.moveTo(0, -22);
      cx.bezierCurveTo(4.2, -14, 5.5, -5, 5.1, 13);
      cx.lineTo(-5.1, 13);
      cx.bezierCurveTo(-5.5, -5, -4.2, -14, 0, -22);
      cx.closePath();
      cx.fill();

      cx.fillStyle = '#1e293b';
      cx.beginPath();
      cx.moveTo(0, -22);
      cx.bezierCurveTo(2.7, -17, 3.8, -13, 4.2, -11);
      cx.lineTo(-4.2, -11);
      cx.bezierCurveTo(-3.8, -13, -2.7, -17, 0, -22);
      cx.closePath();
      cx.fill();

      cx.fillStyle = '#f97316';
      cx.fillRect(-4.5, -9.4, 9, 1.9);

      cx.fillStyle = '#38bdf8';
      cx.strokeStyle = '#0f172a';
      cx.lineWidth = 0.9;
      cx.beginPath();
      cx.ellipse(0, -2.5, 2.3, 3.2, 0, 0, 6.283);
      cx.fill();
      cx.stroke();
      cx.fillStyle = 'rgba(255,255,255,0.85)';
      cx.beginPath();
      cx.ellipse(-0.7, -3.6, 0.7, 1.0, -0.3, 0, 6.283);
      cx.fill();

      cx.restore();
    };

    let last = performance.now();
    let fogAcc = 0;
    let trailAcc = 0;

    const draw = (now: number) => {
      if (!alive || !inView) return;
      if (now - lastDraw < 32) {
        if (!prefersReduced) rafId = window.requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (vis && !document.hidden && W > 640) {
        const t = now * 0.001;
        const { drawW, drawH, offX, offY } = getCoverMetrics();
        const pxOf = (nx: number) => offX + nx * drawW;
        const pyOf = (ny: number) => offY + ny * drawH;

        cx.clearRect(0, 0, W, H);
        cx.save();
        clipHair(offX, offY, drawW, drawH);

        // 1. Stars strictly inside hair
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.sp + s.p));
          const sx = pxOf(s.x);
          const sy = pyOf(s.y);
          const gr = cx.createRadialGradient(sx, sy, 0, sx, sy, s.r * 3.4);
          gr.addColorStop(0, `rgba(${s.tint},${(0.95 * tw).toFixed(3)})`);
          gr.addColorStop(1, `rgba(${s.tint},0)`);
          cx.fillStyle = gr;
          cx.beginPath();
          cx.arc(sx, sy, s.r * 3.4, 0, 6.283);
          cx.fill();
          cx.fillStyle = `rgba(255,255,255,${(0.95 * tw).toFixed(3)})`;
          cx.beginPath();
          cx.arc(sx, sy, Math.max(0.75, s.r * 0.55), 0, 6.283);
          cx.fill();
          if (s.spike) {
            const L = s.r * 3.6 * (0.65 + 0.45 * tw);
            cx.strokeStyle = `rgba(${s.tint},${(0.8 * tw).toFixed(3)})`;
            cx.lineWidth = 0.75;
            cx.beginPath();
            cx.moveTo(sx - L, sy);
            cx.lineTo(sx + L, sy);
            cx.moveTo(sx, sy - L);
            cx.lineTo(sx, sy + L);
            cx.stroke();
          }
        }

        // 2. All 9 bright Solar System bodies strictly bounded inside hair polygon!
        if (!prefersReduced) {
          for (let j = 0; j < planets.length; j++) {
            const p = planets[j];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            const padX = p.kind === 'saturn' ? 0.032 : 0.022;
            const c = clampToDesktopHair(p.x, p.y, padX);
            p.x = c.x;
            p.y = c.y;
            if (c.hitX !== 0) p.vx = c.hitX * Math.abs(p.vx);
            if (c.hitY !== 0) p.vy = c.hitY * Math.abs(p.vy);
          }
          for (let a = 0; a < planets.length; a++) {
            for (let b = a + 1; b < planets.length; b++) {
              const pa = planets[a];
              const pb = planets[b];
              const dx = pb.x - pa.x;
              const dy = (pb.y - pa.y) * 0.52;
              const dist = Math.hypot(dx, dy) || 0.001;
              if (dist < 0.044) {
                const push = ((0.044 - dist) / 0.044) * 0.014 * dt;
                pa.vx -= (dx / dist) * push;
                pa.vy -= (dy / dist) * push;
                pb.vx += (dx / dist) * push;
                pb.vy += (dy / dist) * push;
              }
            }
          }
        }

        for (let j = 0; j < planets.length; j++) {
          const p = planets[j];
          const pr = p.r * Math.max(0.7, Math.min(1.0, drawW / 1280));
          drawSolarPlanet(p, pxOf(p.x), pyOf(p.y), pr);
        }

        // 3. Two non-colliding aerospace rockets strictly inside hair polygon
        if (!prefersReduced) {
          fogAcc += dt;
          trailAcc += dt;
          const doFog = fogAcc > 0.045;
          const doTrail = trailAcc > 0.035;
          if (doFog) fogAcc = 0;
          if (doTrail) trailAcc = 0;

          for (let i = 0; i < rockets.length; i++) {
            const rk = rockets[i];
            const other = rockets[1 - i];
            if (Math.hypot(rk.tx - rk.x, rk.ty - rk.y) < 0.032) {
              const wp = pickHairWaypoint(other.x, other.y);
              rk.tx = wp.x;
              rk.ty = wp.y;
            }
            const toX = rk.tx - rk.x;
            const toY = rk.ty - rk.y;
            const toD = Math.hypot(toX, toY) || 1;
            let ax = (toX / toD) * 0.14;
            let ay = (toY / toD) * 0.14;

            const sepX = rk.x - other.x;
            const sepY = rk.y - other.y;
            const sepD = Math.hypot(sepX, sepY) || 0.001;
            if (sepD < 0.11) {
              const rep = ((0.11 - sepD) / 0.11) * 0.34;
              ax += (sepX / sepD) * rep;
              ay += (sepY / sepD) * rep;
            }

            rk.vx += ax * dt;
            rk.vy += ay * dt;
            const curSp = Math.hypot(rk.vx, rk.vy) || 0.001;
            rk.vx = (rk.vx / curSp) * rk.speed;
            rk.vy = (rk.vy / curSp) * rk.speed;

            const cl = clampToDesktopHair(rk.x + rk.vx * dt, rk.y + rk.vy * dt, 0.028);
            rk.x = cl.x;
            rk.y = cl.y;
            if (cl.hitX !== 0) rk.vx = cl.hitX * Math.abs(rk.vx);
            if (cl.hitY !== 0) rk.vy = cl.hitY * Math.abs(rk.vy);

            const rx = pxOf(rk.x);
            const ry = pyOf(rk.y);
            const dirLen = Math.hypot(rk.vx * drawW, rk.vy * drawH) || 1;
            const ux = (rk.vx * drawW) / dirLen;
            const uy = (rk.vy * drawH) / dirLen;

            if (doTrail) {
              rk.trail.push({ x: rx - ux * 15, y: ry - uy * 15, age: 0 });
              if (rk.trail.length > 34) rk.trail.shift();
            }
            if (doFog) {
              fogPuffs.push({
                x: rx - ux * 16,
                y: ry - uy * 16,
                vx: -ux * 11 + (Math.random() - 0.5) * 6,
                vy: -uy * 11 + (Math.random() - 0.5) * 6,
                r: (3.0 + Math.random() * 2.6) * rk.scale,
                age: 0,
                life: 0.95,
                warm: Math.random() < 0.42,
              });
            }
          }
        }

        for (let i = 0; i < rockets.length; i++) {
          const rk = rockets[i];
          for (let k = rk.trail.length - 1; k >= 0; k--) {
            rk.trail[k].age += dt;
            if (rk.trail[k].age > 1.35) rk.trail.splice(k, 1);
          }
          if (rk.trail.length > 2) {
            cx.save();
            cx.setLineDash([5, 6]);
            cx.lineCap = 'round';
            for (let k = 1; k < rk.trail.length; k++) {
              const p0 = rk.trail[k - 1];
              const p1 = rk.trail[k];
              const fade = Math.max(0, 1 - p1.age / 1.35);
              cx.strokeStyle = `rgba(186,230,253,${(fade * 0.55).toFixed(3)})`;
              cx.lineWidth = 1.1 + fade * 0.85;
              cx.beginPath();
              cx.moveTo(p0.x, p0.y);
              cx.lineTo(p1.x, p1.y);
              cx.stroke();
            }
            cx.restore();
          }
        }

        for (let f = fogPuffs.length - 1; f >= 0; f--) {
          const puff = fogPuffs[f];
          puff.age += dt;
          if (puff.age >= puff.life) {
            fogPuffs.splice(f, 1);
            continue;
          }
          puff.x += puff.vx * dt;
          puff.y += puff.vy * dt;
          const k = puff.age / puff.life;
          const rad = puff.r * (1 + k * 2.1);
          const alpha = (1 - k) * (1 - k) * 0.35;
          const fg = cx.createRadialGradient(puff.x, puff.y, 0, puff.x, puff.y, rad);
          if (puff.warm) {
            fg.addColorStop(0, `rgba(254,240,138,${alpha.toFixed(3)})`);
            fg.addColorStop(0.55, `rgba(251,146,60,${(alpha * 0.45).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(251,146,60,0)');
          } else {
            fg.addColorStop(0, `rgba(224,242,254,${alpha.toFixed(3)})`);
            fg.addColorStop(0.55, `rgba(147,197,253,${(alpha * 0.45).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(147,197,253,0)');
          }
          cx.fillStyle = fg;
          cx.beginPath();
          cx.arc(puff.x, puff.y, rad, 0, 6.283);
          cx.fill();
        }

        for (let i = 0; i < rockets.length; i++) {
          const rk = rockets[i];
          const angle = Math.atan2(rk.vy * drawH, rk.vx * drawW) + Math.PI / 2;
          drawAerospaceRocket(pxOf(rk.x), pyOf(rk.y), angle, t + i * 1.7, rk.scale);
        }

        // 4. Two orbiting space satellites gliding inside her galaxy hair
        for (let sIdx = 0; sIdx < satellites.length; sIdx++) {
          const sat = satellites[sIdx];
          if (!prefersReduced) {
            sat.x += sat.vx * dt;
            sat.y += sat.vy * dt;
            const cl = clampToDesktopHair(sat.x, sat.y, 0.032);
            sat.x = cl.x;
            sat.y = cl.y;
            if (cl.hitX !== 0) sat.vx = cl.hitX * Math.abs(sat.vx);
            if (cl.hitY !== 0) sat.vy = cl.hitY * Math.abs(sat.vy);
          }
          drawSatellite(pxOf(sat.x), pyOf(sat.y), sat.rot, t + sIdx * 2.1, sat.scale);
        }

        cx.restore();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const io =
      'IntersectionObserver' in window
        ? new IntersectionObserver((entries) => {
            const nextVis = Boolean(entries[0]?.isIntersecting);
            if (nextVis === inView) return;
            vis = nextVis;
            inView = nextVis;
            if (inView && !prefersReduced) {
              last = performance.now();
              window.cancelAnimationFrame(rafId);
              rafId = window.requestAnimationFrame(draw);
            } else if (!inView) {
              window.cancelAnimationFrame(rafId);
            }
          })
        : null;
    if (io) io.observe(host);

    const ro =
      'ResizeObserver' in window
        ? new ResizeObserver(() => {
            resize();
          })
        : null;
    if (ro) ro.observe(host);

    const onRecover = () => {
      vis = true;
      resize();
      last = performance.now();
    };

    const onResize = () => window.requestAnimationFrame(resize);
    window.addEventListener('resize', onResize);
    window.addEventListener('pageshow', onRecover);
    window.addEventListener('popstate', onRecover);
    document.addEventListener('visibilitychange', onRecover);
    initRaf = window.requestAnimationFrame(() => {
      if (!alive) return;
      resize();
      draw(performance.now());
    });

    return () => {
      alive = false;
      window.cancelAnimationFrame(initRaf);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pageshow', onRecover);
      window.removeEventListener('popstate', onRecover);
      document.removeEventListener('visibilitychange', onRecover);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
    };
  }, []);

  return (
    <div ref={hostRef} className="aq-exact-hero-bg" aria-hidden="true">
      {/* Layer 0: Seamless Pure Sky Base (instant SSR on desktop, 0 bytes downloaded on <=960px) */}
      <picture>
        <source media="(min-width: 961px)" srcSet="/hero/base.webp" />
        <img
          className="aq-exact-base-img"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          alt=""
          width={1024}
          height={402}
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
      </picture>

      {/* Layer 1: Visible Animated Sky Waves, Dashed Trails & Crisp Vector Icons (Strictly Behind Girl) */}
      <svg
        className="aq-exact-fx-svg"
        viewBox="0 0 1024 402"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        <path
          className="aq-wave-shimmer"
          d="M-20 74 C180 8, 395 162, 660 88 C820 42, 940 72, 1050 48 L1050 -20 L-20 -20 Z"
          fill="#b8d6ff"
          opacity="0.44"
        />
        <path
          className="aq-wave-shimmer s2"
          d="M-40 310 C190 242, 415 362, 680 294 C830 256, 945 288, 1050 264 L1050 420 L-40 420 Z"
          fill="#c4dfff"
          opacity="0.44"
        />
        {/* Subtle Animated Interconnected Background Flow Lines (Flowing Leftward) */}
        <g className="aq-hero-flow-lines" opacity="0.34">
          <path className="aq-dash-trail" d="M740 48 C620 74, 480 42, 340 84 C210 122, 95 92, -10 118" stroke="#93c5fd" strokeWidth="1.2" />
          <path className="aq-dash-trail" d="M680 186 C560 154, 430 198, 290 162 C165 130, 75 168, -10 150" stroke="#7dd3fc" strokeWidth="1.15" />
          <path className="aq-dash-trail" d="M640 318 C510 292, 385 336, 240 296 C135 268, 55 298, -10 282" stroke="#93c5fd" strokeWidth="1.1" />
          <path d="M480 62 L422 162 L340 84 M290 162 L240 296 L342 326" stroke="#bfdbfe" strokeWidth="0.9" strokeDasharray="3 5" />
          <circle cx="480" cy="62" r="2.6" fill="#60a5fa" />
          <circle cx="340" cy="84" r="2.6" fill="#60a5fa" />
          <circle cx="290" cy="162" r="2.4" fill="#38bdf8" />
          <circle cx="240" cy="296" r="2.4" fill="#60a5fa" />
        </g>

        <path
          className="aq-dash-trail"
          d="M72 44 C168 92, 292 114, 434 62 C486 44, 535 56, 594 82"
          stroke="#6b9ae2"
          strokeWidth="1.65"
          opacity="0.78"
        />
        <path
          className="aq-dash-trail"
          d="M276 266 C375 268, 488 258, 560 226 C598 206, 616 158, 626 106"
          stroke="#6b9ae2"
          strokeWidth="1.65"
          opacity="0.72"
        />
        <g className="aq-bg-spark" transform="translate(560 95)">
          <path d="M0 -9 Q1.4 -1.4 9 0 Q1.4 1.4 0 9 Q-1.4 1.4 -9 0 Q-1.4 -1.4 0 -9 Z" fill="#6b9ce8" />
        </g>
        <g className="aq-bg-spark s2" transform="translate(480 245)">
          <path d="M0 -8 Q1.2 -1.2 8 0 Q1.2 1.2 0 8 Q-1.2 1.2 -8 0 Q-1.2 -1.2 0 -8 Z" fill="#6b9ce8" />
        </g>
        <g className="aq-bg-spark s3" transform="translate(360 66)">
          <path d="M0 -6.5 Q1 -1 6.5 0 Q1 1 0 6.5 Q-1 1 -6.5 0 Q-1 -1 0 -6.5 Z" fill="#7aa7e8" />
        </g>
        <g className="aq-bg-spark s4" transform="translate(185 112)">
          <path d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill="#60a5fa" />
        </g>

        {/* Crisp Vector Icon 1: Top-Left Tilted Open Book */}
        <g className="aq-svg-ic aq-svg-book1" transform="translate(40 28) rotate(-20)">
          <path
            d="M-30 -14 Q-15 -20 0 -12 Q15 -20 30 -14 L27 16 Q14 10 0 18 Q-14 10 -27 16 Z"
            fill="#dbeafe"
            fillOpacity="0.58"
            stroke="#7aa4de"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <line x1="0" y1="-12" x2="0" y2="18" stroke="#7aa4de" strokeWidth="1.5" />
          <path d="M-21 -6 Q-11 -10 -4 -5 M-20 1 Q-11 -3 -4 2 M-19 8 Q-11 4 -4 9" stroke="#8ab0e2" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M4 -5 Q11 -10 21 -6 M4 2 Q11 -3 20 1 M4 9 Q11 4 19 8" stroke="#8ab0e2" strokeWidth="1.25" strokeLinecap="round" />
        </g>

        {/* Crisp Vector Icon 2: Top-Center Graduation Cap with Swinging Tassel */}
        <g className="aq-svg-ic aq-svg-cap" transform="translate(476 46) rotate(4)">
          <polygon
            points="0,-20 38,-6 0,10 -38,-6"
            fill="#dbeafe"
            fillOpacity="0.48"
            stroke="#7ea6e0"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M-21,2 L-21,16 C-12,23 12,23 21,16 L21,2"
            fill="#e0ecff"
            fillOpacity="0.4"
            stroke="#7ea6e0"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <g className="aq-cap-tassel">
            <path d="M29,-3 L32,16" stroke="#7ea6e0" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="32" cy="19" r="3" fill="#93b8ea" stroke="#7ea6e0" strokeWidth="1.1" />
          </g>
        </g>

        {/* Crisp Vector Icon 3: Mid-Right Floating Open Book */}
        <g className="aq-svg-ic aq-svg-book2" transform="translate(572 222) rotate(-14)">
          <path
            d="M-22 -11 Q-11 -16 0 -9 Q11 -16 22 -11 L19 12 Q10 8 0 14 Q-10 8 -19 12 Z"
            fill="#dbeafe"
            fillOpacity="0.52"
            stroke="#8bb0e3"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line x1="0" y1="-9" x2="0" y2="14" stroke="#8bb0e3" strokeWidth="1.3" />
          <path d="M-15 -4 Q-8 -7 -3 -3 M-14 2 Q-8 -1 -3 3" stroke="#9abce8" strokeWidth="1.05" strokeLinecap="round" />
          <path d="M3 -3 Q8 -7 15 -4 M3 3 Q8 -1 14 2" stroke="#9abce8" strokeWidth="1.05" strokeLinecap="round" />
        </g>

        {/* Crisp Vector Icon 5: Floating Globe (Upper-Center-Left) */}
        <g className="aq-svg-ic aq-svg-globe" transform="translate(274 72)" opacity="0.72">
          <circle cx="0" cy="0" r="18" fill="#dbeafe" fillOpacity="0.45" stroke="#7aa4de" strokeWidth="1.5" />
          <ellipse cx="0" cy="0" rx="8.5" ry="18" fill="none" stroke="#8bb0e3" strokeWidth="1.25" />
          <line x1="-18" y1="0" x2="18" y2="0" stroke="#8bb0e3" strokeWidth="1.2" />
          <path d="M-15 -8 Q0 -4 15 -8 M-15 8 Q0 4 15 8" fill="none" stroke="#9abce8" strokeWidth="1.1" />
        </g>

        {/* Crisp Vector Icon 6: Floating Study Lightbulb (Mid-Center) */}
        <g className="aq-svg-ic aq-svg-lightbulb" transform="translate(422 162)" opacity="0.78">
          <path d="M0 -16 C-9 -16 -15 -9 -15 -1 C-15 5 -11 9 -8 13 L-7 17 H7 L8 13 C11 9 15 5 15 -1 C15 -9 9 -16 0 -16 Z" fill="#fef3c7" fillOpacity="0.65" stroke="#7aa4de" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="-5" y1="21" x2="5" y2="21" stroke="#7aa4de" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M-4 3 L0 -4 L4 3" fill="none" stroke="#7aa4de" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* Crisp Vector Icon 7: Floating Compass / Discovery Star */}
        <g className="aq-svg-ic aq-svg-compass" transform="translate(342 326)" opacity="0.7">
          <circle cx="0" cy="0" r="15" fill="#e0f2fe" fillOpacity="0.55" stroke="#7aa4de" strokeWidth="1.4" />
          <polygon points="0,-10 3.5,-1.5 10,0 3.5,1.5 0,10 -3.5,1.5 -10,0 -3.5,-1.5" fill="#93c5fd" stroke="#6b9ae2" strokeWidth="1.1" strokeLinejoin="round" />
        </g>

        {/* Bottom Layered Rolling Mountains & Hills */}
        <g aria-hidden="true">
          <path
            d="M0 374 Q140 318 280 356 T560 348 T840 362 L1024 344 L1024 402 L0 402 Z"
            fill="#d4e6ff"
            fillOpacity="0.62"
          />
          <path
            d="M0 386 Q180 344 360 374 T720 364 T1024 380 L1024 402 L0 402 Z"
            fill="#c6ddff"
            fillOpacity="0.52"
          />
        </g>

        {/* Crisp Vector Icon 4: Bottom-Left Classical University Campus */}
        <g className="aq-svg-ic aq-svg-campus" transform="translate(244 378)" opacity="0.62">
          <polygon points="-52,-28 0,-54 52,-28" fill="#d4e5ff" stroke="#8fb4e8" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="0" cy="-38" r="4.5" fill="none" stroke="#8fb4e8" strokeWidth="1.2" />
          <rect x="-56" y="-28" width="112" height="6" rx="1" fill="#dbeafe" stroke="#8fb4e8" strokeWidth="1.2" />
          <rect x="-92" y="-14" width="38" height="30" fill="#dbeafe" fillOpacity="0.65" stroke="#9bbce8" strokeWidth="1.2" />
          <rect x="54" y="-14" width="38" height="30" fill="#dbeafe" fillOpacity="0.65" stroke="#9bbce8" strokeWidth="1.2" />
          <rect x="-42" y="-22" width="10" height="38" fill="#e6f0ff" stroke="#8fb4e8" strokeWidth="1.2" />
          <rect x="-18" y="-22" width="10" height="38" fill="#e6f0ff" stroke="#8fb4e8" strokeWidth="1.2" />
          <rect x="8" y="-22" width="10" height="38" fill="#e6f0ff" stroke="#8fb4e8" strokeWidth="1.2" />
          <rect x="32" y="-22" width="10" height="38" fill="#e6f0ff" stroke="#8fb4e8" strokeWidth="1.2" />
          <rect x="-98" y="15" width="196" height="5" rx="1" fill="#cfe2ff" stroke="#8fb4e8" strokeWidth="1.1" />
        </g>
      </svg>

      {/* Layer 2 & 2.5: Foreground Girl & Swaying Foliage (instant SSR on desktop, 0 bytes on <=960px) */}
      <picture>
        <source media="(min-width: 961px)" srcSet="/hero/girl-fg.webp" />
        <img
          className="aq-girl-fg-img"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          alt=""
          width={2048}
          height={804}
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      <picture>
        <source media="(min-width: 961px)" srcSet="/hero/leaves-left.webp" />
        <img
          className="aq-sway-leaf aq-sway-leaf-l"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          alt=""
          width={2048}
          height={804}
          decoding="async"
        />
      </picture>
      <picture>
        <source media="(min-width: 961px)" srcSet="/hero/leaves-right.webp" />
        <img
          className="aq-sway-leaf aq-sway-leaf-r"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          alt=""
          width={2048}
          height={804}
          decoding="async"
        />
      </picture>

      {/* Layer 3: Subtle Book Aura + Pixel-Locked Galaxy Hair Canvas (All 9 Solar System Bodies + 2 Rockets) */}
      <div className="aq-book-aura" />
      <canvas ref={canvasRef} className="aq-galaxy-canvas" />
    </div>
  );
};
