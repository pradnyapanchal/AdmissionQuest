import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ListingClient } from '@/components/ListingClient';
import { SITE_URL, parseMetaRobots } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'https://admissionquest-backend.onrender.com/api'
).replace(/\/+$/, '');

async function resolveCustomLandingPage(slug: string) {
  const clean = decodeURIComponent(slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;
  try {
    const res = await fetch(
      `${API_BASE}/sections/seo-pages/resolve/?slug=${encodeURIComponent(clean)}&_t=${Date.now()}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.has_single || !data?.page) return null;
    return data.page;
  } catch {
    return null;
  }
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
  const defaultSection =
    page.institution_type === 'management'
      ? 'management'
      : page.institution_type === 'engineering'
        ? 'engineering'
        : '';

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#040d1a] text-[#e8f0fb] p-10">Loading landing page...</div>}>
      <ListingClient
        mode={isBoarding ? 'boarding_school' : 'colleges'}
        initialSeo={page}
        landingSlug={slug}
        defaultSection={defaultSection}
        defaultState={page.state || ''}
        defaultCity={page.city || ''}
      />
    </Suspense>
  );
}
