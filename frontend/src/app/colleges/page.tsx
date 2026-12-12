import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ListingClient } from '@/components/ListingClient';
import { buildHreflang, buildListingSEO, fetchListingSEO, parseMetaRobots, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; state?: string; city?: string; course?: string; page?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const pageKey =
    sp.section === 'management' ? 'management' : sp.section === 'engineering' ? 'engineering' : 'colleges';
  const seo = await fetchListingSEO(pageKey);
  const computed = buildListingSEO({
    mode: 'colleges',
    section: sp.section,
    state: sp.state,
    city: sp.city,
    degree: sp.course,
    seoOverride: seo,
  });
  const pageNum = Number(sp.page || 1);
  const basePath = sp.section ? `/colleges?section=${sp.section}` : '/colleges';
  const canonicalPath = pageNum > 1 ? `${basePath}${basePath.includes('?') ? '&' : '?'}page=${pageNum}` : basePath;

  return {
    title: computed.title,
    description: computed.description,
    keywords: seo?.focus_keyword || undefined,
    robots: parseMetaRobots(seo?.meta_robots),
    alternates: {
      canonical: seo?.canonical_url || `${SITE_URL}${canonicalPath}`,
      languages: buildHreflang(canonicalPath, seo?.hreflang_tags),
    },
  };
}

export default async function CollegesPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const sp = await searchParams;
  const pageKey =
    sp.section === 'management' ? 'management' : sp.section === 'engineering' ? 'engineering' : 'colleges';
  const seo = await fetchListingSEO(pageKey);

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#040d1a] text-[#e8f0fb] p-10">Loading...</div>}>
      <ListingClient mode="colleges" initialSeo={seo} />
    </Suspense>
  );
}
