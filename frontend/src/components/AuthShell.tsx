'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

interface AuthShellProps {
  badge?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  backHref?: string;
}

export function AuthShell({
  badge = 'AdmissionQuest Portal',
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
  backHref = '/',
}: AuthShellProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      if (!canvas) return;
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    // Floating bokeh particles
    const stars = Array.from({ length: 42 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 2.2,
      vy: 0.12 + Math.random() * 0.35,
      vx: (Math.random() - 0.5) * 0.15,
      alpha: 0.25 + Math.random() * 0.65,
    }));

    let t = 0;
    const render = () => {
      t += 0.016;

      // Deep royal-blue radial gradient base
      const bg = ctx.createRadialGradient(w * 0.12, h * 0.08, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.95);
      bg.addColorStop(0, '#1344a6');
      bg.addColorStop(0.35, '#07215c');
      bg.addColorStop(0.75, '#031238');
      bg.addColorStop(1, '#020a22');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Top-left cyan/blue ambient flare
      const flare = ctx.createRadialGradient(w * 0.06, h * 0.06, 0, w * 0.06, h * 0.06, w * 0.45);
      flare.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      flare.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = flare;
      ctx.fillRect(0, 0, w, h);

      // Animated 3D cyan-blue particle wave mesh
      const rows = 26;
      const cols = 64;
      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1); // 0 far -> 1 near
        const baseY = h * (0.58 + depth * 0.38);
        const amp = 22 + depth * 36;
        for (let c = 0; c < cols; c++) {
          const xn = c / (cols - 1);
          const x = xn * (w + 120) - 60;
          const diagonalLift = (1 - xn) * h * 0.18 - xn * h * 0.14;
          const wave1 = Math.sin(xn * 5.2 + t * 1.15 + depth * 2.4) * amp;
          const wave2 = Math.cos(xn * 8.5 - t * 0.8 + depth * 3.1) * (amp * 0.35);
          const y = baseY + diagonalLift + wave1 + wave2;

          const glow = 0.22 + depth * 0.65;
          const radius = 0.8 + depth * 1.45;
          ctx.fillStyle = depth > 0.65 ? `rgba(56, 224, 255, ${glow})` : `rgba(59, 130, 246, ${glow})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Floating glowing particles
      for (const s of stars) {
        s.y -= s.vy;
        s.x += s.vx;
        if (s.y < -10) {
          s.y = h + 10;
          s.x = Math.random() * w;
        }
        if (s.x < -10) s.x = w + 10;
        if (s.x > w + 10) s.x = -10;

        ctx.fillStyle = `rgba(125, 211, 252, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      className="min-h-screen w-full max-w-full relative overflow-x-hidden bg-[#020a22] text-white flex flex-col antialiased"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif" }}
    >
      {/* Live animated 3D particle wave & floating bokeh background */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Top bar with exact homepage logo + Back button */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
          <img
            src="/logo.webp"
            alt="AdmissionQuest"
            width={100}
            height={51}
            className="h-7 sm:h-9 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
          />
          <span className="font-bold text-sm sm:text-lg tracking-tight text-white truncate">
            Admission<b className="text-[#7db4ff]">Quest</b>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => (backHref ? router.push(backHref) : router.back())}
          className="inline-flex shrink-0 items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-blue-300/30 text-xs font-semibold text-white transition-all duration-200 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <div
          className={`aq-auth-card w-full ${maxWidthClass} rounded-3xl bg-[#061433]/82 backdrop-blur-xl border border-cyan-400/25 shadow-[0_24px_80px_rgba(2,10,30,0.72)] p-6 sm:p-8 transition-all duration-500`}
        >
          <div className="mb-6">
            <span className="inline-block px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold uppercase tracking-wider mb-2.5">
              {badge}
            </span>
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-white leading-snug">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">{subtitle}</p>}
          </div>
          <div className="space-y-4 [&>form]:space-y-4 [&_input]:rounded-xl [&_select]:rounded-xl [&_textarea]:rounded-xl [&_label]:text-[11px] [&_label]:font-semibold [&_label]:tracking-wide">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
