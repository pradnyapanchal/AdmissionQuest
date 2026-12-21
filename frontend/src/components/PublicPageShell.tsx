'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { api } from '@/lib/api';

interface PublicPageShellProps {
  title: string;
  subtitle?: string;
  badge?: string;
  pageKey?: string;
  hideStudentAuth?: boolean;
  children: React.ReactNode;
}

export function PublicPageShell({
  title,
  subtitle,
  badge,
  pageKey,
  hideStudentAuth = false,
  children,
}: PublicPageShellProps) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const [cmsTitle, setCmsTitle] = useState<string>('');
  const [cmsSubtitle, setCmsSubtitle] = useState<string>('');

  const resolvedKey =
    pageKey ||
    pathname
      .replace(/^\//, '')
      .split('/')[0]
      .replace(/-/g, '_');

  useEffect(() => {
    if (!resolvedKey) return;
    api
      .get('/sections/seo-pages/', { params: { page_key: resolvedKey, _t: Date.now() } })
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        const row = list[0];
        if (row?.h1) setCmsTitle(String(row.h1));
        if (row?.intro_paragraph) setCmsSubtitle(String(row.intro_paragraph));
      })
      .catch(() => {});
  }, [resolvedKey]);

  return (
    <div
      className="min-h-screen flex flex-col text-[#0b1e4d]"
      style={{
        backgroundColor: '#eef5ff',
        backgroundImage:
          'linear-gradient(180deg, #eef4fd 0%, #f8fbff 48%, #eaf2ff 100%)',
      }}
    >
      <SiteHeader hideStudentAuth={hideStudentAuth} />

      <header className="relative overflow-hidden bg-gradient-to-br from-[#eef4fd] via-[#f8fbff] to-[#e4efff] border-b border-[#bfdbfe] text-[#0b1e4d] py-4 sm:py-5">
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#3b82f6]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#0d9488]/10 blur-3xl" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3 py-1 text-xs font-bold text-[#0b1e4d] hover:border-[#1d4ed8] transition cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              {badge && (
                <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#bfdbfe] text-[#1d4ed8] text-xs font-extrabold uppercase tracking-wider shadow-2xs">
                  {badge}
                </span>
              )}
            </div>
            <h1
              className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#0b1e4d] leading-tight m-0"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              {cmsTitle || title}
            </h1>
            {(cmsSubtitle || subtitle) && (
              <p className="mt-1.5 text-[#334e7b] text-sm sm:text-base leading-relaxed mb-0">
                {cmsSubtitle || subtitle}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {[
              { label: 'Boarding Schools', href: '/boarding-schools' },
              { label: 'Colleges', href: '/colleges' },
              { label: 'Top Schools', href: '/top-schools' },
              { label: 'Compare', href: '/compare' },
              { label: 'Admissions', href: '/admissions' },
              { label: 'Blogs', href: '/blogs' },
            ].map((q) => (
              <Link
                key={q.href}
                href={q.href}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition no-underline ${
                  pathname === q.href
                    ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white shadow-xs'
                    : 'bg-white border-[#bfdbfe] text-[#0b1e4d] hover:border-[#1d4ed8]'
                }`}
              >
                {q.label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
