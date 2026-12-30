import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ListingClient } from '@/components/ListingClient';
import {
  buildHreflang,
  buildListingJsonLd,
  buildListingSEO,
  fetchListingInitialData,
  fetchLocationListingSEO,
  parseMetaRobots,
  SITE_URL,
} from '@/lib/seo';
import { AQCategory, getAdmissionQuestFaqs } from '@/lib/admissionquestTemplates';

export const revalidate = 60;

type BoardingSearchParams = {
  search?: string;
  state?: string;
  city?: string;
  board?: string;
  gender_type?: string;
  boarding_type?: string;
  grades?: string;
  max_fee?: string;
  budget?: string;
  ordering?: string;
  page?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<BoardingSearchParams>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const seo = await fetchLocationListingSEO({
    mode: 'boarding_school',
    state: sp.state,
    city: sp.city,
    search: sp.search,
  });
  const computed = buildListingSEO({
    mode: 'boarding_school',
    state: sp.state,
    city: sp.city,
    search: sp.search,
    seoOverride: seo,
  });
  const pageNum = Number(sp.page || 1);
  const canonicalPath = pageNum > 1 ? `/boarding-schools?page=${pageNum}` : '/boarding-schools';
  const canonical = seo?.canonical_url || `${SITE_URL}${canonicalPath}`;

  return {
    title: computed.title,
    description: computed.description,
    keywords: seo?.focus_keyword || undefined,
    robots: parseMetaRobots(seo?.meta_robots),
    alternates: {
      canonical,
      languages: buildHreflang(canonicalPath, seo?.hreflang_tags),
    },
    openGraph: {
      title: computed.title,
      description: computed.description,
      url: canonical,
      siteName: 'AdmissionQuest',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: computed.title,
      description: computed.description,
    },
  };
}

export default async function BoardingSchoolsPage({
  searchParams,
}: {
  searchParams: Promise<BoardingSearchParams>;
}) {
  const sp = await searchParams;
  const [seo, initialData] = await Promise.all([
    fetchLocationListingSEO({
      mode: 'boarding_school',
      state: sp.state,
      city: sp.city,
      search: sp.search,
    }),
    fetchListingInitialData('boarding_school', sp),
  ]);
  const computed = buildListingSEO({
    mode: 'boarding_school',
    state: sp.state,
    city: sp.city,
    search: sp.search,
    count: initialData.count,
    seoOverride: seo,
  });
  const canonicalUrl = seo?.canonical_url || `${SITE_URL}/boarding-schools`;
  const jsonLd = buildListingJsonLd({
    mode: 'boarding_school',
    items: initialData.items,
    canonicalUrl,
    title: computed.title,
    description: computed.description,
    faqs: getAdmissionQuestFaqs('boarding', sp.city || sp.state || 'India', initialData.count),
    breadcrumbs: [
      { name: 'Home', item: `${SITE_URL}/` },
      { name: 'Boarding Schools', item: canonicalUrl },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense fallback={<div className="min-h-screen bg-[#f4f8ff] text-[#0e2140] p-10">Loading...</div>}>
        <ListingClient
          mode="boarding_school"
          initialSeo={seo}
          initialItems={initialData.items}
          initialCount={initialData.count}
          initialFacets={initialData.facets}
        />
      </Suspense>
    </>
  );
}
