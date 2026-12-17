import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ListingClient } from '@/components/ListingClient';
import {
  buildListingJsonLd,
  fetchListingInitialData,
  parseMetaRobots,
  SITE_URL,
} from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'https://admissionquest-backend.onrender.com/api'
).replace(/\/+$/, '');

function resolveBuiltInListingSlug(slug: string) {
  const clean = decodeURIComponent(slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;

  const exactMap: Record<string, { institution_type: string; h1: string; seo_title: string; seo_description: string; state?: string }> = {
    'engineering-colleges': {
      institution_type: 'engineering',
      h1: 'Best Engineering Colleges in India',
      seo_title: 'Best Engineering Colleges in India 2026: Fees, Cutoffs & Placements',
      seo_description:
        'Compare verified B.Tech, B.E. and M.Tech engineering colleges across India by JEE Main and state CET cutoffs, tuition fees, placements and campus facilities.',
    },
    'btech-colleges': {
      institution_type: 'engineering',
      h1: 'Best B.Tech Colleges in India',
      seo_title: 'Best B.Tech Colleges in India 2026: Fees, Cutoffs & Placements',
      seo_description:
        'Explore top B.Tech colleges in India with verified tuition fees, accepted entrance exams, seat intake and placement records.',
    },
    'management-colleges': {
      institution_type: 'management',
      h1: 'Best Management & MBA Colleges in India',
      seo_title: 'Best Management & MBA Colleges in India 2026: Fees, Cutoffs & Placements',
      seo_description:
        'Compare verified MBA, PGDM and BBA business schools across India by CAT, XAT and CMAT cutoffs, fee structure, placements and rankings.',
    },
    'mba-colleges': {
      institution_type: 'management',
      h1: 'Best MBA & PGDM Colleges in India',
      seo_title: 'Best MBA & PGDM Colleges in India 2026: Fees, Cutoffs & Placements',
      seo_description:
        'Discover top MBA and PGDM colleges in India with verified fee breakdowns, accepted entrance exams and placement reports.',
    },
  };
  if (exactMap[clean]) {
    return { page_key: clean, ...exactMap[clean] };
  }

  const stateMatch = clean.match(/^(engineering-colleges|management-colleges|boarding-schools)-in-(.+)$/);
  if (stateMatch) {
    const [, prefix, rawState] = stateMatch;
    const stateName = rawState
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    const institution_type =
      prefix === 'boarding-schools'
        ? 'boarding_school'
        : prefix === 'management-colleges'
          ? 'management'
          : 'engineering';
    const label =
      institution_type === 'boarding_school'
        ? 'Boarding Schools'
        : institution_type === 'management'
          ? 'Management Colleges'
          : 'Engineering Colleges';
    return {
      page_key: clean,
      institution_type,
      state: stateName,
      h1: `Best ${label} in ${stateName}`,
      seo_title: `Top ${label} in ${stateName} 2026: Fees, Rankings & Admission`,
      seo_description: `Compare verified ${label.toLowerCase()} in ${stateName} by fees, entrance exams, placements and campus facilities.`,
    };
  }
  return null;
}

async function resolveCustomLandingPage(slug: string) {
  const clean = decodeURIComponent(slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;
  try {
    const res = await fetch(
      `${API_BASE}/sections/seo-pages/resolve/?slug=${encodeURIComponent(clean)}&_t=${Date.now()}`,
      { cache: 'no-store' },
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.has_single && data?.page) return data.page;
    }
  } catch {
    // Fallback to built-in clean URLs below
  }
  return resolveBuiltInListingSlug(clean);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await resolveCustomLandingPage(slug);
  if (!page) return { title: 'Page Not Found | AdmissionQuest' };
  const title = page.seo_title || page.h1 || `${page.page_key} | AdmissionQuest`;
  const description = page.seo_description || page.intro_paragraph?.slice(0, 160) || 'Compare verified institutions on AdmissionQuest.';
  const canonical = page.canonical_url || `${SITE_URL}/${encodeURIComponent(slug)}`;
  return {
    title,
    description,
    keywords: page.focus_keyword || undefined,
    robots: page.no_index ? { index: false, follow: true } : parseMetaRobots(page.meta_robots),
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'AdmissionQuest',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function DynamicLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await resolveCustomLandingPage(slug);
  if (!page) notFound();

  const isBoarding = page.institution_type === 'boarding_school' || page.page_key === 'boarding_school';
  const mode = isBoarding ? 'boarding_school' : 'colleges';
  const defaultSection =
    page.institution_type === 'management'
      ? 'management'
      : page.institution_type === 'engineering'
        ? 'engineering'
        : '';

  let resolvedState = page.state || '';
  let resolvedCity = page.city || '';
  let initialData = await fetchListingInitialData(mode, {
    section: defaultSection || undefined,
    state: resolvedState || undefined,
    city: resolvedCity || undefined,
  });

  // If clean -in-<location> URL matched 0 results as a state, treat <location> as a city
  if (resolvedState && !resolvedCity && initialData.count === 0) {
    const cityAttempt = await fetchListingInitialData(mode, {
      section: defaultSection || undefined,
      city: resolvedState,
    });
    if (cityAttempt.count > 0) {
      resolvedCity = resolvedState;
      resolvedState = '';
      initialData = cityAttempt;
    }
  }
  const canonicalUrl = page.canonical_url || `${SITE_URL}/${encodeURIComponent(slug)}`;
  const jsonLd = buildListingJsonLd({
    mode,
    items: initialData.items,
    canonicalUrl,
    title: page.seo_title || page.h1 || 'AdmissionQuest',
    breadcrumbs: [
      { name: 'Home', item: `${SITE_URL}/` },
      { name: page.h1 || page.page_key || slug, item: canonicalUrl },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense fallback={<div className="min-h-screen bg-[#f4f8ff] text-[#0e2140] p-10">Loading landing page...</div>}>
        <ListingClient
          mode={mode}
          initialSeo={page}
          landingSlug={slug}
          defaultSection={defaultSection}
          defaultState={resolvedState}
          defaultCity={resolvedCity}
          initialItems={initialData.items}
          initialCount={initialData.count}
          initialFacets={initialData.facets}
        />
      </Suspense>
    </>
  );
}
