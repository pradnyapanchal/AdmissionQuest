import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ListingClient } from '@/components/ListingClient';
import {
  API_ORIGIN,
  buildListingJsonLd,
  fetchListingInitialData,
  parseMetaRobots,
  SITE_URL,
} from '@/lib/seo';
import { getAdmissionQuestFaqs } from '@/lib/admissionquestTemplates';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function resolveBoardPageSeo(fullSlug: string) {
  try {
    const res = await fetch(
      `${API_ORIGIN}/api/sections/seo-pages/resolve/?slug=${encodeURIComponent(fullSlug)}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.has_single && data?.page ? data.page : null;
  } catch {
    return null;
  }
}

const BOARD_MAP: Record<string, string> = {
  cbse: 'CBSE',
  icse: 'ICSE',
  cisce: 'CISCE',
  ib: 'IB',
  'ib-board': 'IB Board',
  igcse: 'IGCSE',
  cambridge: 'Cambridge',
  'state-board': 'State Board',
  state: 'State Board',
  nios: 'NIOS',
  isc: 'ISC',
  finland: 'Finland',
};

function toTitleCase(slug: string): string {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function parseBoardLocation(boardParam: string, slugParam: string) {
  const boardKey = decodeURIComponent(boardParam || '').trim().toLowerCase();
  const board = BOARD_MAP[boardKey];
  if (!board) return null;

  const cleanSlug = decodeURIComponent(slugParam || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  const m = cleanSlug.match(/^boarding-schools?-(available-)?in-(.+)$/);
  if (!m) return null;

  const isState = Boolean(m[1]);
  const location = toTitleCase(m[2]);
  if (!location) return null;

  return {
    boardKey,
    board,
    cleanSlug,
    isState,
    location,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; subslug: string }>;
}): Promise<Metadata> {
  const { slug: board, subslug: slug } = await params;
  const parsed = parseBoardLocation(board, slug);
  if (!parsed) return { title: 'Page Not Found | AdmissionQuest' };

  const dbSeo = await resolveBoardPageSeo(`${parsed.boardKey}/${parsed.cleanSlug}`);
  const title = dbSeo?.seo_title || `Best ${parsed.board} Boarding Schools in ${parsed.location} for 2027 - 28 Session | AdmissionQuest`;
  const description =
    dbSeo?.seo_description ||
    `Find Complete list of Best ${parsed.board} Boarding Schools in ${parsed.location}. Get detailed info on Boarding Admissions, Annual Fees, Address, Contact No., Latest News and Admission Updates for 2027 - 2028.`;
  const canonical = dbSeo?.canonical_url || `${SITE_URL}/${parsed.boardKey}/${parsed.cleanSlug}`;

  return {
    title,
    description,
    keywords:
      dbSeo?.focus_keyword ||
      `${parsed.board} boarding schools in ${parsed.location}, best ${parsed.board} residential schools in ${parsed.location}, ${parsed.board} schools ${parsed.location} fees, AdmissionQuest`,
    robots: parseMetaRobots(dbSeo?.meta_robots || 'index, follow'),
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'AdmissionQuest',
      type: 'website',
    },
  };
}

export default async function BoardLocationPage({
  params,
}: {
  params: Promise<{ slug: string; subslug: string }>;
}) {
  const { slug: board, subslug: slug } = await params;
  const parsed = parseBoardLocation(board, slug);
  if (!parsed) notFound();

  let resolvedState = parsed.isState ? parsed.location : '';
  let resolvedCity = parsed.isState ? '' : parsed.location;

  const [dbSeo, initialDataResult] = await Promise.all([
    resolveBoardPageSeo(`${parsed.boardKey}/${parsed.cleanSlug}`),
    fetchListingInitialData('boarding_school', {
      board: parsed.board,
      state: resolvedState || undefined,
      city: resolvedCity || undefined,
    }),
  ]);
  let initialData = initialDataResult;

  // If city had 0 results on a non-state slug, also check if location is a state
  if (!parsed.isState && resolvedCity && initialData.count === 0) {
    const stateAttempt = await fetchListingInitialData('boarding_school', {
      board: parsed.board,
      state: resolvedCity,
    });
    if (stateAttempt.count > 0) {
      resolvedState = resolvedCity;
      resolvedCity = '';
      initialData = stateAttempt;
    }
  }

  const h1 = dbSeo?.h1 || `Best ${parsed.board} Boarding Schools in ${parsed.location}`;
  const seoTitle =
    dbSeo?.seo_title ||
    `Best ${parsed.board} Boarding Schools in ${parsed.location} for 2027 - 28 Session | AdmissionQuest`;
  const seoDescription =
    dbSeo?.seo_description ||
    `Find Complete list of Best ${parsed.board} Boarding Schools in ${parsed.location}. Get detailed info on Boarding Admissions, Annual Fees, Address, Contact No., Latest News and Admission Updates for 2027 - 2028.`;
  const canonicalUrl = dbSeo?.canonical_url || `${SITE_URL}/${parsed.boardKey}/${parsed.cleanSlug}`;

  const syntheticSeo = dbSeo || {
    page_key: `${parsed.boardKey}/${parsed.cleanSlug}`,
    url_path: `${parsed.boardKey}/${parsed.cleanSlug}`,
    institution_type: 'boarding_school',
    board_or_stream: parsed.board,
    state: resolvedState,
    city: resolvedCity,
    h1,
    seo_title: seoTitle,
    seo_description: seoDescription,
    overview_text: `AdmissionQuest lists ${initialData.count} verified ${parsed.board} affiliated boarding schools in ${parsed.location}. Compare annual residential fees, hostel and sports facilities, teacher-student ratio, academic curriculum, and 2027-28 admission dates before applying online.`,
    canonical_url: canonicalUrl,
  };

  const jsonLd = buildListingJsonLd({
    mode: 'boarding_school',
    items: initialData.items,
    canonicalUrl,
    title: seoTitle,
    description: seoDescription,
    faqs: getAdmissionQuestFaqs('boarding', parsed.location, initialData.count),
    breadcrumbs: [
      { name: 'Home', item: `${SITE_URL}/` },
      { name: `${parsed.board} Boarding Schools`, item: `${SITE_URL}/affiliated/${parsed.boardKey}/city` },
      { name: h1, item: canonicalUrl },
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
          initialSeo={syntheticSeo}
          landingSlug={`${parsed.boardKey}/${parsed.cleanSlug}`}
          defaultState={resolvedState}
          defaultCity={resolvedCity}
          defaultBoard={parsed.board}
          initialItems={initialData.items}
          initialCount={initialData.count}
          initialFacets={initialData.facets}
        />
      </Suspense>
    </>
  );
}
