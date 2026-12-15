'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Refined AdmissionQuest Hero Backdrop & Animations:
 * - Clean foreground/background separation: sky waves, dashed trails, and true-transparent floating icons sit BEHIND the crisp foreground girl layer (/hero/girl-fg.png)
 * - Zero square/rectangular artifacts and zero static duplicate planets
 * - Realistic detailed textured planets (cloud bands, craters, terminator shadow, front/back tilted rings) smoothly moving inside her galaxy hair
 * - Two smoothly flying rockets in different curved orbital directions, each leaving a glowing fog/smoke vapor trail
 * - Minimal, elegant starry sky (16 subtle blinking/twinkling stars with staggered timings)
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

    // Minimal, elegant well-spaced stars (16 total) with varied staggered blinking timings
    const stars = [
      { x: 0.655, y: 0.06, r: 1.8, p: 0.2, sp: 1.3, gold: true },
      { x: 0.695, y: 0.14, r: 1.3, p: 1.8, sp: 1.7, gold: false },
      { x: 0.725, y: 0.045, r: 1.5, p: 3.1, sp: 1.2, gold: false },
      { x: 0.768, y: 0.19, r: 1.9, p: 0.9, sp: 1.5, gold: true },
      { x: 0.805, y: 0.07, r: 1.4, p: 2.5, sp: 1.9, gold: false },
      { x: 0.848, y: 0.04, r: 1.7, p: 4.2, sp: 1.4, gold: false },
      { x: 0.892, y: 0.14, r: 1.5, p: 5.1, sp: 1.6, gold: true },
      { x: 0.924, y: 0.06, r: 1.6, p: 1.1, sp: 1.8, gold: false },
      { x: 0.668, y: 0.29, r: 1.4, p: 3.7, sp: 1.3, gold: false },
      { x: 0.712, y: 0.36, r: 1.6, p: 2.2, sp: 1.5, gold: true },
      { x: 0.752, y: 0.28, r: 1.2, p: 4.8, sp: 2.0, gold: false },
      { x: 0.822, y: 0.34, r: 1.7, p: 0.6, sp: 1.4, gold: false },
      { x: 0.865, y: 0.24, r: 1.3, p: 2.9, sp: 1.7, gold: true },
      { x: 0.912, y: 0.22, r: 1.4, p: 5.5, sp: 1.2, gold: false },
      { x: 0.788, y: 0.11, r: 1.1, p: 1.5, sp: 2.1, gold: false },
      { x: 0.842, y: 0.16, r: 1.2, p: 3.9, sp: 1.6, gold: false },
    ];

    // Detailed realistic textured planets roaming smoothly INSIDE her galaxy hair
    type PlanetSpec = {
      kind: 'saturn' | 'nebula' | 'mars' | 'sun' | 'moon';
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
    };
    const planets: PlanetSpec[] = [
      { kind: 'saturn', x: 0.755, y: 0.105, vx: 0.01, vy: 0.008, r: 16.5 },
      { kind: 'nebula', x: 0.695, y: 0.215, vx: 0.012, vy: -0.007, r: 15.5 },
      { kind: 'mars', x: 0.882, y: 0.265, vx: -0.011, vy: -0.008, r: 15.5 },
      { kind: 'sun', x: 0.786, y: 0.295, vx: 0.009, vy: -0.006, r: 7.5 },
      { kind: 'moon', x: 0.818, y: 0.145, vx: -0.012, vy: 0.007, r: 6.5 },
    ];

    // Glowing fog / smoke trail particles behind the flying rockets
    type FogPuff = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; warm: boolean };
    const fogPuffs: FogPuff[] = [];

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

    const drawDetailedPlanet = (p: PlanetSpec, px: number, py: number, pr: number) => {
      const hasRing = p.kind === 'saturn' || p.kind === 'nebula';
      const ringCol = p.kind === 'saturn' ? 'rgba(186,230,253,0.85)' : 'rgba(233,213,255,0.82)';
      const ringTilt = p.kind === 'saturn' ? -0.32 : -0.24;

      cx.save();
      // Subtle atmospheric outer glow
      const halo = cx.createRadialGradient(px, py, pr * 0.7, px, py, pr * 1.9);
      const haloCol =
        p.kind === 'saturn'
          ? '56,189,248'
          : p.kind === 'nebula'
            ? '192,132,252'
            : p.kind === 'mars'
              ? '251,146,60'
              : p.kind === 'sun'
                ? '253,224,71'
                : '196,181,253';
      halo.addColorStop(0, `rgba(${haloCol},0.28)`);
      halo.addColorStop(1, `rgba(${haloCol},0)`);
      cx.fillStyle = halo;
      cx.beginPath();
      cx.arc(px, py, pr * 1.9, 0, 6.283);
      cx.fill();

      // Back ring arc
      if (hasRing) {
        cx.save();
        cx.translate(px, py);
        cx.rotate(ringTilt);
        cx.strokeStyle = ringCol;
        cx.lineWidth = Math.max(1.8, pr * 0.15);
        cx.globalAlpha = 0.72;
        cx.beginPath();
        cx.ellipse(0, 0, pr * 1.95, pr * 0.45, 0, Math.PI, Math.PI * 2);
        cx.stroke();
        cx.restore();
      }

      // Clipped planet body with realistic textures, bands/craters, specular light & crescent night shadow
      cx.save();
      cx.beginPath();
      cx.arc(px, py, pr, 0, 6.283);
      cx.clip();

      const baseG = cx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.1, px, py, pr * 1.1);
      if (p.kind === 'saturn') {
        baseG.addColorStop(0, '#e0f2fe');
        baseG.addColorStop(0.45, '#38bdf8');
        baseG.addColorStop(1, '#075985');
      } else if (p.kind === 'nebula') {
        baseG.addColorStop(0, '#f3e8ff');
        baseG.addColorStop(0.45, '#a855f7');
        baseG.addColorStop(1, '#4c1d95');
      } else if (p.kind === 'mars') {
        baseG.addColorStop(0, '#ffedd5');
        baseG.addColorStop(0.45, '#f97316');
        baseG.addColorStop(1, '#9a3412');
      } else if (p.kind === 'sun') {
        baseG.addColorStop(0, '#fef9c3');
        baseG.addColorStop(0.5, '#facc15');
        baseG.addColorStop(1, '#d97706');
      } else {
        baseG.addColorStop(0, '#ede9fe');
        baseG.addColorStop(0.5, '#8b5cf6');
        baseG.addColorStop(1, '#312e81');
      }
      cx.fillStyle = baseG;
      cx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

      // Surface details: atmospheric cloud bands for Saturn & Nebula; craters for Mars & Moon
      if (p.kind === 'saturn' || p.kind === 'nebula') {
        cx.save();
        cx.translate(px, py);
        cx.rotate(ringTilt);
        cx.fillStyle = p.kind === 'saturn' ? 'rgba(224,242,254,0.34)' : 'rgba(243,232,255,0.3)';
        cx.fillRect(-pr, -pr * 0.45, pr * 2, pr * 0.22);
        cx.fillStyle = p.kind === 'saturn' ? 'rgba(12,74,110,0.28)' : 'rgba(76,29,149,0.28)';
        cx.fillRect(-pr, pr * 0.05, pr * 2, pr * 0.24);
        cx.fillStyle = p.kind === 'saturn' ? 'rgba(186,230,253,0.26)' : 'rgba(216,180,254,0.24)';
        cx.fillRect(-pr, pr * 0.42, pr * 2, pr * 0.16);
        cx.restore();
      } else if (p.kind === 'mars' || p.kind === 'moon') {
        cx.fillStyle = p.kind === 'mars' ? 'rgba(154,52,18,0.28)' : 'rgba(49,46,129,0.28)';
        cx.beginPath();
        cx.arc(px + pr * 0.26, py - pr * 0.14, pr * 0.24, 0, 6.283);
        cx.fill();
        cx.beginPath();
        cx.arc(px - pr * 0.22, py + pr * 0.3, pr * 0.18, 0, 6.283);
        cx.fill();
        cx.beginPath();
        cx.arc(px + pr * 0.08, py + pr * 0.42, pr * 0.12, 0, 6.283);
        cx.fill();
      }

      // Crescent night-side terminator shadow for 3D depth
      const shade = cx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.55, px + pr * 0.15, py + pr * 0.15, pr * 1.15);
      shade.addColorStop(0, 'rgba(6,12,42,0)');
      shade.addColorStop(1, 'rgba(6,12,42,0.58)');
      cx.fillStyle = shade;
      cx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

      // Bright sunlit rim highlight
      cx.strokeStyle = 'rgba(255,255,255,0.45)';
      cx.lineWidth = 1.2;
      cx.beginPath();
      cx.arc(px, py, pr - 0.6, Math.PI * 0.95, Math.PI * 1.65);
      cx.stroke();
      cx.restore();

      // Front ring arc (crosses in front of planet)
      if (hasRing) {
        cx.save();
        cx.translate(px, py);
        cx.rotate(ringTilt);
        cx.strokeStyle = ringCol;
        cx.lineWidth = Math.max(2.1, pr * 0.16);
        cx.globalAlpha = 0.94;
        cx.beginPath();
        cx.ellipse(0, 0, pr * 1.95, pr * 0.45, 0, 0, Math.PI);
        cx.stroke();
        cx.restore();
      }

      cx.restore();
    };

    const drawRocket = (rx: number, ry: number, angle: number, t: number, scaleMul: number) => {
      cx.save();
      cx.translate(rx, ry);
      cx.rotate(angle);
      const scale = Math.max(0.65, Math.min(1.02, W / 1280)) * scaleMul;
      cx.scale(scale, scale);

      // Flickering flame
      const fl = 0.84 + 0.24 * Math.sin(t * 22);
      cx.save();
      cx.scale(fl, fl);
      cx.fillStyle = '#f97316';
      cx.beginPath();
      cx.moveTo(-5.5, 15);
      cx.quadraticCurveTo(0, 32, 5.5, 15);
      cx.closePath();
      cx.fill();
      cx.fillStyle = '#fef08a';
      cx.beginPath();
      cx.moveTo(-3.2, 15);
      cx.quadraticCurveTo(0, 25, 3.2, 15);
      cx.closePath();
      cx.fill();
      cx.restore();

      // Side fins
      cx.fillStyle = '#f97316';
      cx.beginPath();
      cx.moveTo(-7.5, 6);
      cx.lineTo(-15, 17);
      cx.lineTo(-6.5, 14.5);
      cx.closePath();
      cx.fill();
      cx.beginPath();
      cx.moveTo(7.5, 6);
      cx.lineTo(15, 17);
      cx.lineTo(6.5, 14.5);
      cx.closePath();
      cx.fill();

      // White hull with subtle 3D shading
      const bodyG = cx.createLinearGradient(-8, 0, 8, 0);
      bodyG.addColorStop(0, '#ffffff');
      bodyG.addColorStop(0.7, '#e2e8f0');
      bodyG.addColorStop(1, '#cbd5e1');
      cx.fillStyle = bodyG;
      cx.beginPath();
      cx.moveTo(0, -21);
      cx.quadraticCurveTo(9.5, -7, 7.5, 15);
      cx.lineTo(-7.5, 15);
      cx.quadraticCurveTo(-9.5, -7, 0, -21);
      cx.closePath();
      cx.fill();

      // Red nose cone
      cx.fillStyle = '#ef4444';
      cx.beginPath();
      cx.moveTo(0, -21);
      cx.quadraticCurveTo(6, -13, 7, -6);
      cx.lineTo(-7, -6);
      cx.quadraticCurveTo(-6, -13, 0, -21);
      cx.closePath();
      cx.fill();

      // Blue porthole window
      cx.fillStyle = '#38bdf8';
      cx.strokeStyle = '#1e3a8a';
      cx.lineWidth = 1.9;
      cx.beginPath();
      cx.arc(0, 3, 4.3, 0, 6.283);
      cx.fill();
      cx.stroke();
      cx.fillStyle = '#ffffff';
      cx.beginPath();
      cx.arc(-1.2, 1.8, 1.3, 0, 6.283);
      cx.fill();

      cx.restore();
    };

    const evalQuad = (
      u: number,
      p0x: number,
      p0y: number,
      p1x: number,
      p1y: number,
      p2x: number,
      p2y: number
    ) => {
      const inv = 1 - u;
      const x = (inv * inv * p0x + 2 * inv * u * p1x + u * u * p2x) * W;
      const y = (inv * inv * p0y + 2 * inv * u * p1y + u * u * p2y) * H;
      const dx = (2 * inv * (p1x - p0x) + 2 * u * (p2x - p1x)) * W;
      const dy = (2 * inv * (p1y - p0y) + 2 * u * (p2y - p1y)) * H;
      return { x, y, angle: Math.atan2(dy, dx) + Math.PI / 2, dx, dy };
    };

    let last = performance.now();
    let spawnAcc = 0;

    const draw = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (vis && !document.hidden && W > 640) {
        const t = now * 0.001;
        cx.clearRect(0, 0, W, H);
        cx.save();
        clipHair();

        // 1. Minimal, elegant twinkling stars (16 stars)
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * s.sp + s.p));
          const sx = s.x * W;
          const sy = s.y * H;
          const col = s.gold ? '254,240,138' : '224,242,254';
          const gr = cx.createRadialGradient(sx, sy, 0, sx, sy, s.r * 3.6);
          gr.addColorStop(0, `rgba(${col},${(0.88 * tw).toFixed(3)})`);
          gr.addColorStop(1, `rgba(${col},0)`);
          cx.fillStyle = gr;
          cx.beginPath();
          cx.arc(sx, sy, s.r * 3.6, 0, 6.283);
          cx.fill();
          if (s.r >= 1.6) {
            cx.strokeStyle = `rgba(${col},${(0.82 * tw).toFixed(3)})`;
            cx.lineWidth = 0.9;
            const L = s.r * 3.1 * tw;
            cx.beginPath();
            cx.moveTo(sx - L, sy);
            cx.lineTo(sx + L, sy);
            cx.moveTo(sx, sy - L);
            cx.lineTo(sx, sy + L);
            cx.stroke();
          }
        }

        // 2. Realistic textured planets moving smoothly inside her galaxy hair
        for (let j = 0; j < planets.length; j++) {
          const p = planets[j];
          if (!prefersReduced) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.x < 0.658) {
              p.x = 0.658;
              p.vx = Math.abs(p.vx);
            } else if (p.x > 0.902) {
              p.x = 0.902;
              p.vx = -Math.abs(p.vx);
            }
            if (p.y < 0.068) {
              p.y = 0.068;
              p.vy = Math.abs(p.vy);
            } else if (p.y > 0.335) {
              p.y = 0.335;
              p.vy = -Math.abs(p.vy);
            }
          }
          const pr = p.r * Math.max(0.74, Math.min(1.06, W / 1280));
          drawDetailedPlanet(p, p.x * W, p.y * H, pr);
        }

        // 3. Two smoothly flying rockets in complementary curved directions + glowing fog trails
        const u1 = prefersReduced ? 0.68 : (t * 0.13) % 1;
        const u2 = prefersReduced ? 0.35 : ((t * 0.105) + 0.52) % 1;
        const r1 = evalQuad(u1, 0.665, 0.33, 0.785, 0.155, 0.92, 0.07);
        const r2 = evalQuad(u2, 0.905, 0.295, 0.78, 0.24, 0.665, 0.115);

        const a1 = u1 < 0.1 ? u1 / 0.1 : u1 > 0.88 ? (1 - u1) / 0.12 : 1;
        const a2 = u2 < 0.1 ? u2 / 0.1 : u2 > 0.88 ? (1 - u2) / 0.12 : 1;

        // Spawn glowing fog/smoke puffs naturally behind both rockets
        if (!prefersReduced) {
          spawnAcc += dt;
          if (spawnAcc > 0.045) {
            spawnAcc = 0;
            if (a1 > 0.25) {
              const len1 = Math.hypot(r1.dx, r1.dy) || 1;
              fogPuffs.push({
                x: r1.x - (r1.dx / len1) * 18,
                y: r1.y - (r1.dy / len1) * 18,
                vx: -(r1.dx / len1) * 14 + (Math.random() - 0.5) * 8,
                vy: -(r1.dy / len1) * 14 + (Math.random() - 0.5) * 8,
                r: 4.5 + Math.random() * 3.5,
                age: 0,
                life: 1.05,
                warm: Math.random() < 0.55,
              });
            }
            if (a2 > 0.25) {
              const len2 = Math.hypot(r2.dx, r2.dy) || 1;
              fogPuffs.push({
                x: r2.x - (r2.dx / len2) * 14,
                y: r2.y - (r2.dy / len2) * 14,
                vx: -(r2.dx / len2) * 12 + (Math.random() - 0.5) * 6,
                vy: -(r2.dy / len2) * 12 + (Math.random() - 0.5) * 6,
                r: 3.5 + Math.random() * 2.8,
                age: 0,
                life: 0.95,
                warm: Math.random() < 0.45,
              });
            }
          }
        }

        // Update & draw glowing fog trails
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
          const alpha = (1 - k) * (1 - k) * 0.42;
          const fg = cx.createRadialGradient(puff.x, puff.y, 0, puff.x, puff.y, rad);
          if (puff.warm) {
            fg.addColorStop(0, `rgba(254, 240, 138, ${alpha.toFixed(3)})`);
            fg.addColorStop(0.5, `rgba(251, 146, 60, ${(alpha * 0.55).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(251, 146, 60, 0)');
          } else {
            fg.addColorStop(0, `rgba(224, 242, 254, ${alpha.toFixed(3)})`);
            fg.addColorStop(0.55, `rgba(125, 211, 252, ${(alpha * 0.48).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(125, 211, 252, 0)');
          }
          cx.fillStyle = fg;
          cx.beginPath();
          cx.arc(puff.x, puff.y, rad, 0, 6.283);
          cx.fill();
        }

        // Draw both flying rockets above their fog trails
        cx.save();
        cx.globalAlpha = Math.max(0, Math.min(1, a1));
        drawRocket(r1.x, r1.y, r1.angle, t, 1.0);
        cx.restore();

        cx.save();
        cx.globalAlpha = Math.max(0, Math.min(1, a2)) * 0.92;
        drawRocket(r2.x, r2.y, r2.angle, t + 1.5, 0.78);
        cx.restore();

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
      {/* Layer 0: Clean Sky-Wave Base */}
      <img
        className="aq-exact-base-img"
        src="/hero/base.png"
        alt=""
        decoding="async"
        fetchPriority="high"
      />

      {/* Layer 1: Background Waves, Dashed Trails, Minimal Sparkles & True-Transparent Floating Icons (ALL BEHIND GIRL!) */}
      <svg
        className="aq-exact-fx-svg"
        viewBox="0 0 1024 402"
        preserveAspectRatio="xMaxYMin slice"
        fill="none"
      >
        <path
          className="aq-wave-shimmer"
          d="M-20 70 C180 10, 380 155, 610 82 L610 -20 L-20 -20 Z"
          fill="#c4ddff"
          opacity="0.38"
        />
        <path
          className="aq-wave-shimmer s2"
          d="M-40 315 C190 250, 400 370, 595 290 L595 420 L-40 420 Z"
          fill="#d2e6ff"
          opacity="0.38"
        />
        <path
          className="aq-dash-trail"
          d="M265 92 C355 120, 415 88, 505 56"
          stroke="#7ca6e6"
          strokeWidth="1.4"
          opacity="0.62"
        />
        <path
          className="aq-dash-trail"
          d="M460 220 C540 232, 595 190, 622 108"
          stroke="#7ca6e6"
          strokeWidth="1.4"
          opacity="0.56"
        />
        <g className="aq-bg-spark" transform="translate(560 95)">
          <path d="M0 -9 Q1.4 -1.4 9 0 Q1.4 1.4 0 9 Q-1.4 1.4 -9 0 Q-1.4 -1.4 0 -9 Z" fill="#6b9ce8" />
        </g>
        <g className="aq-bg-spark s2" transform="translate(480 245)">
          <path d="M0 -8 Q1.2 -1.2 8 0 Q1.2 1.2 0 8 Q-1.2 1.2 -8 0 Q-1.2 -1.2 0 -8 Z" fill="#6b9ce8" />
        </g>
        <g className="aq-bg-spark s3" transform="translate(362 66)">
          <path d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill="#82aee9" />
        </g>
      </svg>

      <img className="aq-exact-icon aq-ic-book1" src="/hero/book1.png" alt="" decoding="async" />
      <img className="aq-exact-icon aq-ic-cap" src="/hero/cap.png" alt="" decoding="async" />
      <img className="aq-exact-icon aq-ic-book2" src="/hero/book2.png" alt="" decoding="async" />
      <img className="aq-exact-icon aq-ic-campus" src="/hero/campus.png" alt="" decoding="async" />

      {/* Layer 2: Crisp, Vibrant Foreground Reading Girl + Galaxy Hair + Grass (ABOVE all background elements!) */}
      <img
        className="aq-girl-fg-img"
        src="/hero/girl-fg.png"
        alt=""
        decoding="async"
        fetchPriority="high"
      />

      {/* Layer 3: Subtle Book Aura + Galaxy Hair Canvas (Planets, Flying Rockets with Fog Trails, Minimal Stars) */}
      <div className="aq-book-aura" />
      <canvas ref={canvasRef} className="aq-galaxy-canvas" />
    </div>
  );
};
