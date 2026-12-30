import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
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

type CollegesSearchParams = {
  section?: string;
  search?: string;
  state?: string;
  city?: string;
  ownership?: string;
  course?: string;
  specialty?: string;
  exam?: string;
  accreditation?: string;
  max_fee?: string;
  budget?: string;
  ordering?: string;
  page?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<CollegesSearchParams>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const seo = await fetchLocationListingSEO({
    mode: 'colleges',
    section: sp.section,
    state: sp.state,
    city: sp.city,
    search: sp.search,
  });
  const computed = buildListingSEO({
    mode: 'colleges',
    section: sp.section,
    state: sp.state,
    city: sp.city,
    degree: sp.course,
    search: sp.search,
    seoOverride: seo,
  });
  const pageNum = Number(sp.page || 1);
  const basePath = sp.section ? `/colleges?section=${sp.section}` : '/colleges';
  const canonicalPath = pageNum > 1 ? `${basePath}${basePath.includes('?') ? '&' : '?'}page=${pageNum}` : basePath;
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

export default async function CollegesPage({
  searchParams,
}: {
  searchParams: Promise<CollegesSearchParams>;
}) {
  const sp = await searchParams;
  if (
    sp.course &&
    !sp.city &&
    !sp.state &&
    !sp.search &&
    !sp.ownership &&
    !sp.exam &&
    !sp.budget &&
    !sp.max_fee &&
    !sp.page
  ) {
    const courseSlugMap: Record<string, string> = {
      mba: '/mba-colleges',
      pgdm: '/pgdm-colleges',
      bba: '/bba-colleges',
      bbm: '/bbm-colleges',
      'executive mba': '/executive-mba-colleges',
      'b.tech': '/btech-colleges',
      btech: '/btech-colleges',
      'b.e.': '/be-colleges',
      be: '/be-colleges',
      'm.tech': '/mtech-colleges',
      mtech: '/mtech-colleges',
      'm.e.': '/me-colleges',
      me: '/me-colleges',
      'm.eng': '/meng-colleges',
      meng: '/meng-colleges',
      'diploma in engineering': '/diploma-in-engineering-colleges',
      bca: '/bca-colleges',
      mca: '/mca-colleges',
    };
    const cleanTarget = courseSlugMap[String(sp.course).trim().toLowerCase()];
    if (cleanTarget) {
      redirect(cleanTarget);
    }
  }
  const [seo, initialData] = await Promise.all([
    fetchLocationListingSEO({
      mode: 'colleges',
      section: sp.section,
      state: sp.state,
      city: sp.city,
      search: sp.search,
    }),
    fetchListingInitialData('colleges', sp),
  ]);
  const computed = buildListingSEO({
    mode: 'colleges',
    section: sp.section,
    state: sp.state,
    city: sp.city,
    degree: sp.course,
    search: sp.search,
    count: initialData.count,
    seoOverride: seo,
  });
  const basePath = sp.section ? `/colleges?section=${sp.section}` : '/colleges';
  const canonicalUrl = seo?.canonical_url || `${SITE_URL}${basePath}`;
  const faqCat: AQCategory =
    sp.section === 'management' ? 'management' : sp.section === 'engineering' ? 'engineering' : 'all';
  const jsonLd = buildListingJsonLd({
    mode: 'colleges',
    items: initialData.items,
    canonicalUrl,
    title: computed.title,
    description: computed.description,
    faqs: getAdmissionQuestFaqs(faqCat, sp.city || sp.state || 'India', initialData.count),
    breadcrumbs: [
      { name: 'Home', item: `${SITE_URL}/` },
      {
        name:
          sp.section === 'management'
            ? 'Management Colleges'
            : sp.section === 'engineering'
              ? 'Engineering Colleges'
              : 'All Colleges',
        item: canonicalUrl,
      },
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
          mode="colleges"
          initialSeo={seo}
          initialItems={initialData.items}
          initialCount={initialData.count}
          initialFacets={initialData.facets}
        />
      </Suspense>
    </>
  );
}
