'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Shared canvas renderer for the clipped galaxy-hair cosmic animations
 * (twinkling stars, calmly drifting planets with rings, rocket thruster glow, shooting stars).
 * Uses a >2px resize threshold + synchronous redraw so the canvas NEVER flickers blank.
 */
function useGalaxyHairCanvas(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  mode: 'desktop' | 'mobile'
) {
  useEffect(() => {
    const cv = canvasRef.current;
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
    let visible = true;
    let alive = true;
    let rafId = 0;

    // Normalized bounding region of her exact painted galaxy hair
    const bounds =
      mode === 'desktop'
        ? { xMin: 0.62, xMax: 0.955, yMin: 0.02, yMax: 0.44, rx: 0.854, ry: 0.236 }
        : { xMin: 0.14, xMax: 0.91, yMin: 0.02, yMax: 0.44, rx: 0.675, ry: 0.236 };

    const clipHair = () => {
      if (mode === 'desktop') {
        cx.beginPath();
        cx.moveTo(W * 0.62, 0);
        cx.lineTo(W * 0.96, 0);
        cx.bezierCurveTo(W * 0.97, H * 0.14, W * 0.95, H * 0.25, W * 0.91, H * 0.34);
        cx.bezierCurveTo(W * 0.87, H * 0.42, W * 0.84, H * 0.48, W * 0.77, H * 0.48);
        cx.bezierCurveTo(W * 0.7, H * 0.48, W * 0.66, H * 0.41, W * 0.64, H * 0.31);
        cx.bezierCurveTo(W * 0.61, H * 0.21, W * 0.6, H * 0.1, W * 0.62, 0);
        cx.closePath();
      } else {
        cx.beginPath();
        cx.moveTo(W * 0.14, 0);
        cx.lineTo(W * 0.92, 0);
        cx.bezierCurveTo(W * 0.94, H * 0.14, W * 0.9, H * 0.25, W * 0.81, H * 0.35);
        cx.bezierCurveTo(W * 0.72, H * 0.43, W * 0.64, H * 0.48, W * 0.49, H * 0.48);
        cx.bezierCurveTo(W * 0.34, H * 0.48, W * 0.24, H * 0.41, W * 0.19, H * 0.31);
        cx.bezierCurveTo(W * 0.13, H * 0.21, W * 0.11, H * 0.1, W * 0.14, 0);
        cx.closePath();
      }
      cx.clip();
    };

    const spanX = bounds.xMax - bounds.xMin;
    const spanY = bounds.yMax - bounds.yMin;

    // Deterministic pseudo-random so SSR/client never jumps
    let seed = mode === 'desktop' ? 42 : 97;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const stars = Array.from({ length: mode === 'desktop' ? 38 : 26 }, () => ({
      x: bounds.xMin + 0.03 * spanX + rand() * spanX * 0.94,
      y: bounds.yMin + rand() * spanY * 0.92,
      r: 0.9 + rand() * 1.9,
      p: rand() * 6.28,
      sp: 1.3 + rand() * 2.0,
      gold: rand() < 0.35,
    }));

    const planets = [
      { x: bounds.xMin + spanX * 0.18, y: 0.2, vx: 0.009, vy: 0.0035, r: 8.5, c0: '#d8b4fe', c1: '#6d28d9', ring: '#e9d5ff' },
      { x: bounds.xMin + spanX * 0.4, y: 0.11, vx: 0.008, vy: -0.003, r: 9.2, c0: '#7dd3fc', c1: '#0284c7', ring: '#bae6fd' },
      { x: bounds.xMin + spanX * 0.78, y: 0.27, vx: -0.0075, vy: 0.004, r: 8.0, c0: '#fdba74', c1: '#ea580c', ring: '' },
      { x: bounds.xMin + spanX * 0.52, y: 0.29, vx: 0.01, vy: 0.0025, r: 4.5, c0: '#fde047', c1: '#d97706', ring: '' },
    ];

    const shoots = [
      { t: 0, period: 4.8, x0: bounds.xMin + spanX * 0.12, y0: 0.26, dx: spanX * 0.42, dy: -0.09 },
      { t: 2.4, period: 5.4, x0: bounds.xMin + spanX * 0.38, y0: 0.32, dx: spanX * 0.38, dy: -0.1 },
    ];

    let last = performance.now();
    const renderFrame = (now: number, advance: boolean) => {
      if (W < 30 || H < 30) return;
      const dt = advance ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const t = now * 0.001;
      cx.clearRect(0, 0, W, H);
      cx.save();
      clipHair();

      // 1. Twinkling stars + 4-point sparkles
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(t * s.sp + s.p));
        const sx = s.x * W;
        const sy = s.y * H;
        const col = s.gold ? '254,240,138' : '224,242,254';
        const gr = cx.createRadialGradient(sx, sy, 0, sx, sy, s.r * 3.6);
        gr.addColorStop(0, `rgba(${col},${(0.84 * tw).toFixed(3)})`);
        gr.addColorStop(1, `rgba(${col},0)`);
        cx.fillStyle = gr;
        cx.beginPath();
        cx.arc(sx, sy, s.r * 3.6, 0, 6.283);
        cx.fill();
        if (s.r > 2.0) {
          cx.strokeStyle = `rgba(${col},${(0.78 * tw).toFixed(3)})`;
          cx.lineWidth = 1;
          const L = s.r * 3.0 * tw;
          cx.beginPath();
          cx.moveTo(sx - L, sy);
          cx.lineTo(sx + L, sy);
          cx.moveTo(sx, sy - L);
          cx.lineTo(sx, sy + L);
          cx.stroke();
        }
      }

      // 2. Calmly drifting solar-system planets inside her galaxy hair
      for (let j = 0; j < planets.length; j++) {
        const p = planets[j];
        if (advance && !prefersReduced) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < bounds.xMin) p.x = bounds.xMax;
          else if (p.x > bounds.xMax) p.x = bounds.xMin;
          if (p.y < 0.03) p.y = 0.41;
          else if (p.y > 0.42) p.y = 0.04;
        }
        const px = p.x * W;
        const py = p.y * H;
        cx.save();
        cx.globalAlpha = 0.7;
        if (p.ring) {
          cx.save();
          cx.translate(px, py);
          cx.rotate(-0.32);
          cx.strokeStyle = p.ring;
          cx.lineWidth = 1.6;
          cx.beginPath();
          cx.ellipse(0, 0, p.r * 1.85, p.r * 0.44, 0, 0, 6.283);
          cx.stroke();
          cx.restore();
        }
        const pg = cx.createRadialGradient(px - p.r * 0.3, py - p.r * 0.3, 0, px, py, p.r);
        pg.addColorStop(0, p.c0);
        pg.addColorStop(1, p.c1);
        cx.fillStyle = pg;
        cx.beginPath();
        cx.arc(px, py, p.r, 0, 6.283);
        cx.fill();
        cx.restore();
      }

      // 3. Soft flickering rocket thruster glow locked to her painted rocket
      const rx = W * bounds.rx;
      const ry = H * bounds.ry;
      const fl = 0.72 + 0.28 * Math.sin(t * 14);
      const fg = cx.createRadialGradient(rx, ry, 0, rx, ry, 20 * fl);
      fg.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
      fg.addColorStop(0.5, 'rgba(249, 115, 22, 0.34)');
      fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      cx.fillStyle = fg;
      cx.beginPath();
      cx.arc(rx, ry, 20 * fl, 0, 6.283);
      cx.fill();

      // 4. Shooting stars streaking across her galaxy hair
      if (!prefersReduced) {
        for (let k = 0; k < shoots.length; k++) {
          const sh = shoots[k];
          const u = ((t + sh.t) % sh.period) / sh.period;
          if (u < 0.22) {
            const q = u / 0.22;
            const al = Math.sin(q * Math.PI);
            const hx = (sh.x0 + sh.dx * q) * W;
            const hy = (sh.y0 + sh.dy * q) * H;
            const tx = hx - sh.dx * W * 0.24;
            const ty = hy - sh.dy * H * 0.24;
            const sg = cx.createLinearGradient(tx, ty, hx, hy);
            sg.addColorStop(0, 'rgba(255,255,255,0)');
            sg.addColorStop(1, `rgba(255,255,255,${(0.9 * al).toFixed(3)})`);
            cx.strokeStyle = sg;
            cx.lineWidth = 1.6;
            cx.lineCap = 'round';
            cx.beginPath();
            cx.moveTo(tx, ty);
            cx.lineTo(hx, hy);
            cx.stroke();
            cx.fillStyle = `rgba(254,240,138,${al.toFixed(3)})`;
            cx.beginPath();
            cx.arc(hx, hy, 2.0, 0, 6.283);
            cx.fill();
          }
        }
      }

      cx.restore();
    };

    const resize = () => {
      const r = cv.getBoundingClientRect();
      const nw = Math.round(r.width);
      const nh = Math.round(r.height);
      if (nw < 20 || nh < 20) return;
      if (Math.abs(nw - W) <= 2 && Math.abs(nh - H) <= 2) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = nw;
      H = nh;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderFrame(performance.now(), false);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(cv);
    window.addEventListener('resize', resize);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            visible = Boolean(entries[0]?.isIntersecting);
          })
        : null;
    if (io) io.observe(cv);

    const loop = (now: number) => {
      if (!alive) return;
      if (visible && !document.hidden) renderFrame(now, true);
      if (!prefersReduced) rafId = window.requestAnimationFrame(loop);
    };
    if (!prefersReduced) rafId = window.requestAnimationFrame(loop);

    return () => {
      alive = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
    };
  }, [canvasRef, mode]);
}

/**
 * Unified aspect-locked Hero Artwork Stage so the painted girl, floating icons,
 * dashed trails, sparkles, book glow, and galaxy-hair canvas NEVER drift or misalign.
 */
export function HeroExactBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useGalaxyHairCanvas(canvasRef, 'desktop');

  return (
    <div className="hero-exact-backdrop" aria-hidden="true">
      <div className="hero-exact-stage">
        <img className="hero-exact-base-img" src="/hero-exact/hero-base.png" alt="" decoding="async" fetchPriority="high" />

        <svg className="hero-exact-fx-svg" viewBox="0 0 1024 402" preserveAspectRatio="none" fill="none">
          <path className="hero-ex-wave" d="M-20 70 C180 10, 380 155, 640 82 L640 -20 L-20 -20 Z" fill="#cde2ff" opacity="0.32" />
          <path className="hero-ex-dash" d="M265 92 C355 120, 415 88, 505 56" stroke="#8fb3e8" strokeWidth="1.3" opacity="0.58" />
          <path className="hero-ex-dash" d="M460 220 C545 232, 608 188, 645 96" stroke="#8fb3e8" strokeWidth="1.3" opacity="0.52" />
          <g className="hero-ex-spark" transform="translate(560 95)"><path d="M0 -9 Q1.5 -1.5 9 0 Q1.5 1.5 0 9 Q-1.5 1.5 -9 0 Q-1.5 -1.5 0 -9 Z" fill="#7aa6eb" /></g>
          <g className="hero-ex-spark s2" transform="translate(480 245)"><path d="M0 -8 Q1.3 -1.3 8 0 Q1.3 1.3 0 8 Q-1.3 1.3 -8 0 Q-1.3 -1.3 0 -8 Z" fill="#7aa6eb" /></g>
          <g className="hero-ex-spark s3" transform="translate(362 66)"><path d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill="#93b7ee" /></g>
          <g className="hero-ex-spark s4" transform="translate(952 132)"><path d="M0 -7 Q1.2 -1.2 7 0 Q1.2 1.2 0 7 Q-1.2 1.2 -7 0 Q-1.2 -1.2 0 -7 Z" fill="#8bb4f2" /></g>
        </svg>

        <img className="hero-ex-icon hero-ex-book1" src="/hero-exact/book1.png" alt="" />
        <img className="hero-ex-icon hero-ex-cap" src="/hero-exact/cap.png" alt="" />
        <img className="hero-ex-icon hero-ex-book2" src="/hero-exact/book2.png" alt="" />
        <img className="hero-ex-icon hero-ex-campus" src="/hero-exact/campus.png" alt="" />

        <div className="hero-ex-book-aura" />
        <canvas ref={canvasRef} className="hero-ex-galaxy-cv" />
      </div>
    </div>
  );
}

/** Dedicated aspect-locked mobile stage with the exact same reading girl + live galaxy-hair canvas & book aura. */
export function HeroExactMobileGirl() {
  const mobileCanvasRef = useRef<HTMLCanvasElement | null>(null);
  useGalaxyHairCanvas(mobileCanvasRef, 'mobile');

  return (
    <div className="hero-exact-mobile-girl" aria-hidden="true">
      <img src="/hero-exact/hero-girl-mobile.png" alt="" decoding="async" />
      <div className="hero-ex-mobile-aura" />
      <canvas ref={mobileCanvasRef} className="hero-ex-galaxy-cv" />
    </div>
  );
}
