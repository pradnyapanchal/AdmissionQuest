'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

interface PublicPageShellProps {
  title: string;
  subtitle?: string;
  badge?: string;
  hideStudentAuth?: boolean;
  children: React.ReactNode;
}

export function PublicPageShell({
  title,
  subtitle,
  badge,
  hideStudentAuth = false,
  children,
}: PublicPageShellProps) {
  const router = useRouter();
  return (
    <div className="min-h-screen flex flex-col bg-[#0c2042] text-slate-100">
      <SiteHeader hideStudentAuth={hideStudentAuth} />

      <section className="relative overflow-hidden bg-gradient-to-br from-[#04112c] via-[#082052] to-[#0c3178] border-b border-blue-400/20 text-white py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          {badge && (
            <span className="inline-block px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 text-xs font-semibold uppercase tracking-wider mb-3">
              {badge}
            </span>
          )}
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && (
            <p className="mt-3 text-slate-200/90 max-w-3xl text-base sm:text-lg leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
