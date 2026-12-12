import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ListingClient } from '@/components/ListingClient';
import { buildHreflang, buildListingSEO, fetchListingSEO, parseMetaRobots, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; city?: string; page?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const seo = await fetchListingSEO('boarding_school');
  const computed = buildListingSEO({
    mode: 'boarding_school',
    state: sp.state,
    city: sp.city,
    seoOverride: seo,
  });
  const pageNum = Number(sp.page || 1);
  const canonicalPath = pageNum > 1 ? `/boarding-schools?page=${pageNum}` : '/boarding-schools';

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

export default async function BoardingSchoolsPage() {
  const seo = await fetchListingSEO('boarding_school');

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#040d1a] text-[#e8f0fb] p-10">Loading...</div>}>
      <ListingClient mode="boarding_school" initialSeo={seo} />
    </Suspense>
  );
}
