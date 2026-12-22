'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { api } from '@/lib/api';
import { SITE_URL } from '@/lib/seo';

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
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'auto';
    }
  }, [pathname]);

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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': ['Organization', 'EducationalOrganization'],
                '@id': `${SITE_URL}/#organization`,
                name: 'AdmissionQuest',
                url: `${SITE_URL}/`,
                logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
              },
              {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                name: 'AdmissionQuest',
                url: `${SITE_URL}/`,
                publisher: { '@id': `${SITE_URL}/#organization` },
                potentialAction: {
                  '@type': 'SearchAction',
                  target: `${SITE_URL}/colleges?search={search_term_string}`,
                  'query-input': 'required name=search_term_string',
                },
              },
              {
                '@type': 'WebPage',
                name: cmsTitle || title,
                description: cmsSubtitle || subtitle || '',
                url: `${SITE_URL}${pathname}`,
                isPartOf: { '@id': `${SITE_URL}/#website` },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
                  { '@type': 'ListItem', position: 2, name: cmsTitle || title, item: `${SITE_URL}${pathname}` },
                ],
              },
            ],
          }),
        }}
      />
      <SiteHeader hideStudentAuth={hideStudentAuth} />

      <header className="relative overflow-hidden bg-gradient-to-br from-[#eef4fd] via-[#f8fbff] to-[#e4efff] border-b border-[#bfdbfe] text-[#0b1e4d] py-5 sm:py-6">
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#3b82f6]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#0d9488]/10 blur-3xl" />
        <div className="w-full px-4 sm:px-6 lg:px-10 relative z-10">
          <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0b1e4d] hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition cursor-pointer shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            {badge && (
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-[11px] font-extrabold uppercase tracking-[0.12em] shadow-2xs">
                {badge}
              </span>
            )}
          </div>
          <div className="border-l-4 border-[#1d4ed8] pl-4">
            <h1
              className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-[#0b1e4d] leading-tight m-0"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              {cmsTitle || title}
            </h1>
            {(cmsSubtitle || subtitle) && (
              <p className="mt-1.5 text-[#334e7b] max-w-3xl text-sm sm:text-[16px] leading-relaxed mb-0">
                {cmsSubtitle || subtitle}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-[68vh] w-full px-4 sm:px-6 lg:px-10 py-5 sm:py-6">
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
