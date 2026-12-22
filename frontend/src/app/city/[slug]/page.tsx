import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ListingClient } from '@/components/ListingClient';
import { buildListingJsonLd, buildListingSEO, fetchListingInitialData, SITE_URL } from '@/lib/seo';

export const revalidate = 60;

function formatCityFromSlug(slug: string): string {
  return decodeURIComponent(slug || '')
    .replace(/-/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cityName = formatCityFromSlug(slug);
  const seo = buildListingSEO({ mode: 'colleges', city: cityName });
  const canonical = `${SITE_URL}/city/${encodeURIComponent(slug)}`;
  return {
    title: `Educational Institutions in ${cityName} | AdmissionQuest`,
    description: seo.description,
    alternates: { canonical },
    openGraph: {
      title: `Educational Institutions in ${cityName} | AdmissionQuest`,
      description: seo.description,
      url: canonical,
      siteName: 'AdmissionQuest',
      type: 'website',
    },
  };
}

export default async function CityListingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cityName = formatCityFromSlug(slug);
  const seo = buildListingSEO({ mode: 'colleges', city: cityName });
  const initialData = await fetchListingInitialData('colleges', { city: cityName });
  const canonicalUrl = `${SITE_URL}/city/${encodeURIComponent(slug)}`;
  const jsonLd = buildListingJsonLd({
    mode: 'colleges',
    items: initialData.items,
    canonicalUrl,
    title: `Educational Institutions in ${cityName}`,
    description: seo.description,
    breadcrumbs: [
      { name: 'Home', item: `${SITE_URL}/` },
      { name: 'Cities', item: `${SITE_URL}/colleges` },
      { name: cityName, item: canonicalUrl },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense fallback={<div className="min-h-screen bg-[#f4f8ff] text-[#0e2140] p-10">Loading {cityName} institutions...</div>}>
        <ListingClient
          mode="colleges"
          defaultCity={cityName}
          initialSeo={{ city: cityName, h1: `Educational Institutions in ${cityName}`, seo_title: seo.title, seo_description: seo.description }}
          initialItems={initialData.items}
          initialCount={initialData.count}
          initialFacets={initialData.facets}
        />
      </Suspense>
    </>
  );
}
