'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Approved Exact Hero Artwork + Layered Animations for AdmissionQuest Homepage:
 * - Full-bleed cleaned artwork base (/hero/base.png) preserving exact sky waves, girl, galaxy hair, grass & flowers
 * - Independently animated extracted background icons (/hero/book1.png, /hero/cap.png, /hero/book2.png, /hero/campus.png)
 * - Animated sky shimmer wave, flowing dashed flight trails, and twinkling 4-point sparkles
 * - Canvas galaxy animations strictly clipped inside her galaxy hair: drifting planets with rings, twinkling stars,
 *   shooting stars, and flickering rocket thruster glow (with full IntersectionObserver & unmount cleanup)
 */
export const ExactHeroBackdrop: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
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
    let rafId = 0;

    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const stars = Array.from({ length: 42 }, (_, idx) => {
      const seed = (idx * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 37 + 13) % 233280) / 233280;
      const r3 = ((seed * 73 + 29) % 233280) / 233280;
      return {
        x: 0.63 + r1 * 0.31,
        y: 0.02 + r2 * 0.4,
        r: 0.9 + r3 * 2.0,
        p: r1 * 6.283,
        sp: 1.4 + r2 * 2.2,
        gold: r3 < 0.35,
      };
    });

    const planets = [
      { x: 0.68, y: 0.2, vx: 0.012, vy: 0.005, r: 9.5, c0: '#d8b4fe', c1: '#6d28d9', ring: '#e9d5ff' },
      { x: 0.75, y: 0.11, vx: 0.01, vy: -0.004, r: 10.5, c0: '#7dd3fc', c1: '#0284c7', ring: '#bae6fd' },
      { x: 0.88, y: 0.27, vx: -0.009, vy: 0.006, r: 9.0, c0: '#fdba74', c1: '#ea580c', ring: '' },
      { x: 0.79, y: 0.28, vx: 0.014, vy: 0.003, r: 5.0, c0: '#fde047', c1: '#d97706', ring: '' },
      { x: 0.72, y: 0.34, vx: -0.011, vy: -0.005, r: 4.5, c0: '#5eead4', c1: '#0f766e', ring: '' },
    ];

    const shoots = [
      { t: 0, period: 4.4, x0: 0.66, y0: 0.26, dx: 0.14, dy: -0.09 },
      { t: 2.2, period: 5.0, x0: 0.75, y0: 0.32, dx: 0.13, dy: -0.1 },
    ];

    const clipHair = () => {
      cx.beginPath();
      cx.moveTo(W * 0.62, 0);
      cx.lineTo(W * 0.96, 0);
      cx.bezierCurveTo(W * 0.97, H * 0.14, W * 0.95, H * 0.25, W * 0.91, H * 0.34);
      cx.bezierCurveTo(W * 0.87, H * 0.42, W * 0.84, H * 0.48, W * 0.77, H * 0.48);
      cx.bezierCurveTo(W * 0.7, H * 0.48, W * 0.66, H * 0.41, W * 0.64, H * 0.31);
      cx.bezierCurveTo(W * 0.61, H * 0.21, W * 0.6, H * 0.1, W * 0.62, 0);
      cx.closePath();
      cx.clip();
    };

    let last = performance.now();
    const draw = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (vis && !document.hidden && W > 640) {
        const t = now * 0.001;
        cx.clearRect(0, 0, W, H);
        cx.save();
        clipHair();

        // 1. Twinkling stars & 4-point sparkles
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(t * s.sp + s.p));
          const sx = s.x * W;
          const sy = s.y * H;
          const col = s.gold ? '254,240,138' : '224,242,254';
          const gr = cx.createRadialGradient(sx, sy, 0, sx, sy, s.r * 3.8);
          gr.addColorStop(0, `rgba(${col},${(0.85 * tw).toFixed(3)})`);
          gr.addColorStop(1, `rgba(${col},0)`);
          cx.fillStyle = gr;
          cx.beginPath();
          cx.arc(sx, sy, s.r * 3.8, 0, 6.283);
          cx.fill();
          if (s.r > 2.1) {
            cx.strokeStyle = `rgba(${col},${(0.8 * tw).toFixed(3)})`;
            cx.lineWidth = 1;
            const L = s.r * 3.2 * tw;
            cx.beginPath();
            cx.moveTo(sx - L, sy);
            cx.lineTo(sx + L, sy);
            cx.moveTo(sx, sy - L);
            cx.lineTo(sx, sy + L);
            cx.stroke();
          }
        }

        // 2. Continuously drifting planets inside her galaxy hair
        for (let j = 0; j < planets.length; j++) {
          const p = planets[j];
          if (!prefersReduced) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.x < 0.62) p.x = 0.94;
            else if (p.x > 0.95) p.x = 0.63;
            if (p.y < 0.03) p.y = 0.42;
            else if (p.y > 0.43) p.y = 0.04;
          }
          const px = p.x * W;
          const py = p.y * H;
          cx.save();
          cx.globalAlpha = 0.72;
          if (p.ring) {
            cx.save();
            cx.translate(px, py);
            cx.rotate(-0.32);
            cx.strokeStyle = p.ring;
            cx.lineWidth = 1.8;
            cx.beginPath();
            cx.ellipse(0, 0, p.r * 1.9, p.r * 0.45, 0, 0, 6.283);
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

        // 3. Flickering rocket thruster glow at painted rocket
        const rx = W * 0.854;
        const ry = H * 0.236;
        const fl = 0.68 + 0.32 * Math.sin(t * 16);
        const fg = cx.createRadialGradient(rx, ry, 0, rx, ry, 22 * fl);
        fg.addColorStop(0, 'rgba(254, 240, 138, 0.82)');
        fg.addColorStop(0.5, 'rgba(249, 115, 22, 0.38)');
        fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
        cx.fillStyle = fg;
        cx.beginPath();
        cx.arc(rx, ry, 22 * fl, 0, 6.283);
        cx.fill();

        // 4. Shooting stars streaking across the galaxy hair
        if (!prefersReduced) {
          for (let k = 0; k < shoots.length; k++) {
            const sh = shoots[k];
            const u = ((t + sh.t) % sh.period) / sh.period;
            if (u < 0.22) {
              const q = u / 0.22;
              const al = Math.sin(q * Math.PI);
              const hx = (sh.x0 + sh.dx * q) * W;
              const hy = (sh.y0 + sh.dy * q) * H;
              const tx = hx - sh.dx * W * 0.25;
              const ty = hy - sh.dy * H * 0.25;
              const sg = cx.createLinearGradient(tx, ty, hx, hy);
              sg.addColorStop(0, 'rgba(255,255,255,0)');
              sg.addColorStop(1, `rgba(255,255,255,${(0.92 * al).toFixed(3)})`);
              cx.strokeStyle = sg;
              cx.lineWidth = 1.7;
              cx.lineCap = 'round';
              cx.beginPath();
              cx.moveTo(tx, ty);
              cx.lineTo(hx, hy);
              cx.stroke();
              cx.fillStyle = `rgba(254,240,138,${al.toFixed(3)})`;
              cx.beginPath();
              cx.arc(hx, hy, 2.1, 0, 6.283);
              cx.fill();
            }
          }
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
            vis = Boolean(entries[0]?.isIntersecting);
          })
        : null;
    if (io) io.observe(host);

    window.addEventListener('resize', resize);
    draw(performance.now());

    return () => {
      alive = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (io) io.disconnect();
    };
  }, []);

  return (
    <div ref={hostRef} className="aq-exact-hero-bg" aria-hidden="true">
      <img
        className="aq-exact-base-img"
        src="/hero/base.png"
        alt=""
        decoding="async"
        fetchPriority="high"
      />
      <svg
        className="aq-exact-fx-svg"
        viewBox="0 0 1024 402"
        preserveAspectRatio="xMaxYMin slice"
        fill="none"
      >
        <path
          className="aq-wave-shimmer"
          d="M-20 70 C180 10, 380 155, 640 82 L640 -20 L-20 -20 Z"
          fill="#cde2ff"
          opacity="0.32"
        />
        <path
          className="aq-dash-trail"
          d="M265 92 C355 120, 415 88, 505 56"
          stroke="#8fb3e8"
          strokeWidth="1.3"
          opacity="0.58"
        />
        <path
          className="aq-dash-trail"
          d="M460 220 C545 232, 608 188, 645 96"
          stroke="#8fb3e8"
          strokeWidth="1.3"
          opacity="0.52"
        />
        <g className="aq-bg-spark" transform="translate(560 95)">
          <path d="M0 -9 Q1.5 -1.5 9 0 Q1.5 1.5 0 9 Q-1.5 1.5 -9 0 Q-1.5 -1.5 0 -9 Z" fill="#7aa6eb" />
        </g>
        <g className="aq-bg-spark s2" transform="translate(480 245)">
          <path d="M0 -8 Q1.3 -1.3 8 0 Q1.3 1.3 0 8 Q-1.3 1.3 -8 0 Q-1.3 -1.3 0 -8 Z" fill="#7aa6eb" />
        </g>
        <g className="aq-bg-spark s3" transform="translate(362 66)">
          <path d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill="#93b7ee" />
        </g>
        <g className="aq-bg-spark s4" transform="translate(952 132)">
          <path d="M0 -7 Q1.2 -1.2 7 0 Q1.2 1.2 0 7 Q-1.2 1.2 -7 0 Q-1.2 -1.2 0 -7 Z" fill="#8bb4f2" />
        </g>
      </svg>

      <img className="aq-exact-icon aq-ic-book1" src="/hero/book1.png" alt="" decoding="async" />
      <img className="aq-exact-icon aq-ic-cap" src="/hero/cap.png" alt="" decoding="async" />
      <img className="aq-exact-icon aq-ic-book2" src="/hero/book2.png" alt="" decoding="async" />
      <img className="aq-exact-icon aq-ic-campus" src="/hero/campus.png" alt="" decoding="async" />

      <div className="aq-book-aura" />
      <canvas ref={canvasRef} className="aq-galaxy-canvas" />
    </div>
  );
};
