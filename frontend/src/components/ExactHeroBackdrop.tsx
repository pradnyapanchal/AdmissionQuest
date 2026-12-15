'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Approved Exact Hero Artwork + Layered Animations for AdmissionQuest Homepage:
 * - Spotless cleaned artwork base (/hero/base.png) with zero leftover text, zero static duplicate planets/rocket
 * - Independently animated background icons (/hero/book1.png, /hero/cap.png, /hero/book2.png, /hero/campus.png)
 * - Animated sky shimmer waves, flowing dashed flight trails, and twinkling 4-point sparkles
 * - Canvas galaxy animations strictly clipped INSIDE her exact galaxy hair:
 *   * Single crisp set of planets (ringed purple, ringed Saturn, warm orange, golden orb, teal moon) moving smoothly around inside the hair
 *   * Animated flying rocket with flickering flame moving smoothly along a curved path inside her hair
 *   * Twinkling stars & shooting stars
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

    const stars = Array.from({ length: 44 }, (_, idx) => {
      const seed = (idx * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 37 + 13) % 233280) / 233280;
      const r3 = ((seed * 73 + 29) % 233280) / 233280;
      return {
        x: 0.635 + r1 * 0.295,
        y: 0.025 + r2 * 0.38,
        r: 0.9 + r3 * 2.1,
        p: r1 * 6.283,
        sp: 1.5 + r2 * 2.3,
        gold: r3 < 0.36,
      };
    });

    // Single crisp set of planets moving smoothly around INSIDE her hair (soft bounds keep them inside hair!)
    const planets = [
      // Ringed purple planet
      { x: 0.695, y: 0.2, vx: 0.014, vy: 0.008, r: 14, c0: '#d8b4fe', c1: '#6d28d9', ring: '#e9d5ff' },
      // Ringed sky-blue Saturn
      { x: 0.755, y: 0.1, vx: 0.011, vy: 0.01, r: 15, c0: '#7dd3fc', c1: '#0284c7', ring: '#bae6fd' },
      // Warm orange planet
      { x: 0.875, y: 0.26, vx: -0.013, vy: -0.009, r: 14.5, c0: '#fdba74', c1: '#ea580c', ring: '' },
      // Glowing golden star-orb
      { x: 0.785, y: 0.29, vx: 0.012, vy: -0.007, r: 6.5, c0: '#fef08a', c1: '#f59e0b', ring: '' },
      // Small lavender moon
      { x: 0.81, y: 0.15, vx: -0.015, vy: 0.008, r: 5.5, c0: '#c4b5fd', c1: '#6366f1', ring: '' },
    ];

    const shoots = [
      { t: 0, period: 4.4, x0: 0.66, y0: 0.26, dx: 0.14, dy: -0.09 },
      { t: 2.2, period: 5.0, x0: 0.75, y0: 0.32, dx: 0.13, dy: -0.1 },
    ];

    const clipHair = () => {
      cx.beginPath();
      cx.moveTo(W * 0.625, 0);
      cx.lineTo(W * 0.955, 0);
      cx.bezierCurveTo(W * 0.965, H * 0.13, W * 0.94, H * 0.24, W * 0.9, H * 0.33);
      cx.bezierCurveTo(W * 0.86, H * 0.4, W * 0.83, H * 0.45, W * 0.77, H * 0.45);
      cx.bezierCurveTo(W * 0.71, H * 0.45, W * 0.67, H * 0.39, W * 0.645, H * 0.3);
      cx.bezierCurveTo(W * 0.62, H * 0.2, W * 0.61, H * 0.1, W * 0.625, 0);
      cx.closePath();
      cx.clip();
    };

    const drawRocket = (rx: number, ry: number, angle: number, t: number) => {
      cx.save();
      cx.translate(rx, ry);
      cx.rotate(angle);
      const scale = Math.max(0.7, Math.min(1.05, W / 1280));
      cx.scale(scale, scale);

      // Flickering flame
      const fl = 0.82 + 0.26 * Math.sin(t * 22);
      cx.save();
      cx.scale(fl, fl);
      cx.fillStyle = '#f97316';
      cx.beginPath();
      cx.moveTo(-6, 16);
      cx.quadraticCurveTo(0, 34, 6, 16);
      cx.closePath();
      cx.fill();
      cx.fillStyle = '#fde047';
      cx.beginPath();
      cx.moveTo(-3.5, 16);
      cx.quadraticCurveTo(0, 27, 3.5, 16);
      cx.closePath();
      cx.fill();
      cx.restore();

      // Side fins
      cx.fillStyle = '#f97316';
      cx.beginPath();
      cx.moveTo(-8, 6);
      cx.lineTo(-16, 18);
      cx.lineTo(-7, 15);
      cx.closePath();
      cx.fill();
      cx.beginPath();
      cx.moveTo(8, 6);
      cx.lineTo(16, 18);
      cx.lineTo(7, 15);
      cx.closePath();
      cx.fill();

      // Rocket body
      cx.fillStyle = '#f8fafc';
      cx.beginPath();
      cx.moveTo(0, -22);
      cx.quadraticCurveTo(10, -8, 8, 16);
      cx.lineTo(-8, 16);
      cx.quadraticCurveTo(-10, -8, 0, -22);
      cx.closePath();
      cx.fill();

      // Red nose cone
      cx.fillStyle = '#ef4444';
      cx.beginPath();
      cx.moveTo(0, -22);
      cx.quadraticCurveTo(6.5, -14, 7.5, -6);
      cx.lineTo(-7.5, -6);
      cx.quadraticCurveTo(-6.5, -14, 0, -22);
      cx.closePath();
      cx.fill();

      // Blue porthole window
      cx.fillStyle = '#38bdf8';
      cx.strokeStyle = '#1e3a8a';
      cx.lineWidth = 2;
      cx.beginPath();
      cx.arc(0, 3, 4.5, 0, 6.283);
      cx.fill();
      cx.stroke();
      cx.fillStyle = '#ffffff';
      cx.beginPath();
      cx.arc(-1.2, 1.8, 1.3, 0, 6.283);
      cx.fill();

      cx.restore();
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
          gr.addColorStop(0, `rgba(${col},${(0.88 * tw).toFixed(3)})`);
          gr.addColorStop(1, `rgba(${col},0)`);
          cx.fillStyle = gr;
          cx.beginPath();
          cx.arc(sx, sy, s.r * 3.8, 0, 6.283);
          cx.fill();
          if (s.r > 2.0) {
            cx.strokeStyle = `rgba(${col},${(0.85 * tw).toFixed(3)})`;
            cx.lineWidth = 1;
            const L = s.r * 3.4 * tw;
            cx.beginPath();
            cx.moveTo(sx - L, sy);
            cx.lineTo(sx + L, sy);
            cx.moveTo(sx, sy - L);
            cx.lineTo(sx, sy + L);
            cx.stroke();
          }
        }

        // 2. Single crisp set of planets smoothly roaming around INSIDE her galaxy hair
        for (let j = 0; j < planets.length; j++) {
          const p = planets[j];
          if (!prefersReduced) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            // Smoothly bounce inside hair bounds so every planet stays visibly moving inside her hair
            if (p.x < 0.655) {
              p.x = 0.655;
              p.vx = Math.abs(p.vx);
            } else if (p.x > 0.905) {
              p.x = 0.905;
              p.vx = -Math.abs(p.vx);
            }
            if (p.y < 0.065) {
              p.y = 0.065;
              p.vy = Math.abs(p.vy);
            } else if (p.y > 0.34) {
              p.y = 0.34;
              p.vy = -Math.abs(p.vy);
            }
          }
          const px = p.x * W;
          const py = p.y * H;
          const pr = p.r * Math.max(0.72, Math.min(1.08, W / 1280));

          cx.save();
          // Back ring half
          if (p.ring) {
            cx.save();
            cx.translate(px, py);
            cx.rotate(-0.3);
            cx.strokeStyle = p.ring;
            cx.lineWidth = 2.2;
            cx.globalAlpha = 0.8;
            cx.beginPath();
            cx.ellipse(0, 0, pr * 1.85, pr * 0.44, 0, Math.PI, Math.PI * 2);
            cx.stroke();
            cx.restore();
          }
          // Planet sphere with radial lighting
          const pg = cx.createRadialGradient(px - pr * 0.32, py - pr * 0.32, 0, px, py, pr);
          pg.addColorStop(0, p.c0);
          pg.addColorStop(1, p.c1);
          cx.fillStyle = pg;
          cx.beginPath();
          cx.arc(px, py, pr, 0, 6.283);
          cx.fill();
          // Front ring half
          if (p.ring) {
            cx.save();
            cx.translate(px, py);
            cx.rotate(-0.3);
            cx.strokeStyle = p.ring;
            cx.lineWidth = 2.4;
            cx.globalAlpha = 0.92;
            cx.beginPath();
            cx.ellipse(0, 0, pr * 1.85, pr * 0.44, 0, 0, Math.PI);
            cx.stroke();
            cx.restore();
          }
          cx.restore();
        }

        // 3. Real Animated Rocket soaring smoothly along a curved arc INSIDE her galaxy hair!
        const uR = prefersReduced ? 0.65 : (t * 0.14) % 1;
        // Smooth quadratic Bezier flight curve from lower-left hair (0.68, 0.33) -> mid (0.79, 0.18) -> upper-right hair (0.91, 0.08)
        const p0x = 0.67, p0y = 0.33;
        const p1x = 0.79, p1y = 0.16;
        const p2x = 0.92, p2y = 0.07;
        const inv = 1 - uR;
        const rNormX = inv * inv * p0x + 2 * inv * uR * p1x + uR * uR * p2x;
        const rNormY = inv * inv * p0y + 2 * inv * uR * p1y + uR * uR * p2y;
        const dtx = 2 * inv * (p1x - p0x) + 2 * uR * (p2x - p1x);
        const dty = 2 * inv * (p1y - p0y) + 2 * uR * (p2y - p1y);
        const rAngle = Math.atan2(dty * H, dtx * W) + Math.PI / 2;
        const rAlpha = uR < 0.1 ? uR / 0.1 : uR > 0.88 ? (1 - uR) / 0.12 : 1;

        cx.save();
        cx.globalAlpha = Math.max(0, Math.min(1, rAlpha));
        drawRocket(rNormX * W, rNormY * H, rAngle, t);
        cx.restore();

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
          fill="#c4ddff"
          opacity="0.45"
        />
        <path
          className="aq-wave-shimmer s2"
          d="M-40 315 C190 250, 410 375, 660 285 L660 420 L-40 420 Z"
          fill="#d2e6ff"
          opacity="0.45"
        />
        <path
          className="aq-dash-trail"
          d="M265 92 C355 120, 415 88, 505 56"
          stroke="#7ca6e6"
          strokeWidth="1.5"
          opacity="0.68"
        />
        <path
          className="aq-dash-trail"
          d="M460 220 C545 232, 608 188, 645 96"
          stroke="#7ca6e6"
          strokeWidth="1.5"
          opacity="0.62"
        />
        <g className="aq-bg-spark" transform="translate(560 95)">
          <path d="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10 Z" fill="#6b9ce8" />
        </g>
        <g className="aq-bg-spark s2" transform="translate(480 245)">
          <path d="M0 -9 Q1.4 -1.4 9 0 Q1.4 1.4 0 9 Q-1.4 1.4 -9 0 Q-1.4 -1.4 0 -9 Z" fill="#6b9ce8" />
        </g>
        <g className="aq-bg-spark s3" transform="translate(362 66)">
          <path d="M0 -7 Q1.1 -1.1 7 0 Q1.1 1.1 0 7 Q-1.1 1.1 -7 0 Q-1.1 -1.1 0 -7 Z" fill="#82aee9" />
        </g>
        <g className="aq-bg-spark s4" transform="translate(952 132)">
          <path d="M0 -8 Q1.3 -1.3 8 0 Q1.3 1.3 0 8 Q-1.3 1.3 -8 0 Q-1.3 -1.3 0 -8 Z" fill="#7aa6eb" />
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
