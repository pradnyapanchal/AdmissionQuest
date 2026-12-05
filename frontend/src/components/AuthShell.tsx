'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

interface AuthShellProps {
  badge?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function AuthShell({
  badge = 'AdmissionQuest Portal',
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}: AuthShellProps) {
  const router = useRouter();

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#04112c] text-white flex flex-col">
      {/* Animated layered royal-blue & cyan curve background */}
      <svg
        className="pointer-events-none fixed inset-0 w-full h-full opacity-90"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="authC1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#07225c" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0d3b91" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="authC2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="authC3" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#04112c" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path fill="url(#authC1)" d="M0,0 L620,0 C480,260 320,560 540,900 L0,900 Z" />
        <path fill="url(#authC2)" d="M1440,0 L920,0 C1100,260 1200,560 860,900 L1440,900 Z" />
        <path fill="url(#authC3)" d="M0,520 C420,380 960,720 1440,460 L1440,900 L0,900 Z" />
      </svg>

      {/* Top bar with exact homepage logo + Back button */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 group">
          <img
            src="/logo.png"
            alt="AdmissionQuest"
            className="h-9 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
          />
          <span className="font-extrabold text-lg tracking-tight text-white">
            Admission<b className="text-[#7db4ff]">Quest</b>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-blue-300/30 text-xs font-semibold text-white transition-all duration-200 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <div
          className={`w-full ${maxWidthClass} rounded-3xl bg-[#071739]/90 backdrop-blur-xl border border-blue-400/25 shadow-[0_24px_80px_rgba(2,10,30,0.65)] p-6 sm:p-8 transition-all duration-500 animate-in fade-in slide-in-from-bottom-4`}
        >
          <div className="mb-6">
            <span className="inline-block px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-[11px] font-bold uppercase tracking-wider mb-2.5">
              {badge}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm text-slate-300 mt-1.5">{subtitle}</p>}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
