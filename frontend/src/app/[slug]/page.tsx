import React, { cache, Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ListingClient } from '@/components/ListingClient';
import {
  API_ORIGIN,
  buildListingJsonLd,
  fetchListingInitialData,
  findBundledLocationSEO,
  findBundledSEOBySlug,
  parseMetaRobots,
  SITE_URL,
} from '@/lib/seo';
import { AQCategory, getAdmissionQuestFaqs } from '@/lib/admissionquestTemplates';

export const revalidate = 60;

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NEXT_PUBLIC_API_ORIGIN ? `${process.env.NEXT_PUBLIC_API_ORIGIN.replace(/\/+$/, '')}/api` : '') ||
  `${API_ORIGIN}/api`
).replace(/\/+$/, '');

const INDIAN_STATES_SLUGS = new Set([
  'andhra-pradesh', 'arunachal-pradesh', 'assam', 'bihar', 'chhattisgarh', 'goa', 'gujarat',
  'haryana', 'himachal-pradesh', 'jharkhand', 'karnataka', 'kerala', 'madhya-pradesh',
  'maharashtra', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'odisha', 'punjab',
  'rajasthan', 'sikkim', 'tamil-nadu', 'telangana', 'tripura', 'uttar-pradesh',
  'uttarakhand', 'west-bengal', 'delhi', 'new-delhi', 'chandigarh', 'jammu-and-kashmir',
  'ladakh', 'puducherry', 'andaman-and-nicobar-islands', 'dadra-and-nagar-haveli', 'daman-and-diu',
  'lakshadweep',
]);

function resolveBuiltInListingSlug(slug: string) {
  const clean = decodeURIComponent(slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;

  const exactMap: Record<
    string,
    {
      institution_type: string;
      h1: string;
      seo_title: string;
      seo_description: string;
      state?: string;
      course?: string;
      board?: string;
      exam?: string;
      featured?: boolean;
    }
  > = {
    'featured-boarding-schools': {
      institution_type: 'boarding_school',
      featured: true,
      h1: 'Featured Boarding Schools in India',
      seo_title: 'Featured Boarding Schools in India 2026: Verified Admissions & Fees',
      seo_description:
        'Explore featured residential and boarding schools across India with verified fee structures, campus facilities, and admission timelines.',
    },
    'featured-management-colleges': {
      institution_type: 'management',
      featured: true,
      h1: 'Featured Management & MBA Colleges in India',
      seo_title: 'Featured Management & MBA Colleges in India 2026: Fees & Placements',
      seo_description:
        'Explore featured management and PGDM/MBA business schools across India with verified fee structures, cutoffs, and placement records.',
    },
    'featured-mba-colleges': {
      institution_type: 'management',
      featured: true,
      h1: 'Featured MBA & Management Colleges in India',
      seo_title: 'Featured MBA & Management Colleges in India 2026: Fees & Placements',
      seo_description:
        'Explore featured MBA and PGDM business schools across India with verified fee structures, cutoffs, and placement records.',
    },
    'featured-engineering-colleges': {
      institution_type: 'engineering',
      featured: true,
      h1: 'Featured Engineering Colleges in India',
      seo_title: 'Featured Engineering Colleges in India 2026: B.Tech Fees & Placements',
      seo_description:
        'Explore featured engineering colleges across India with verified B.Tech/M.Tech fee structures, cutoffs, and placement records.',
    },
    'gate-colleges': {
      institution_type: 'engineering',
      exam: 'GATE',
      h1: 'Top Engineering Colleges Accepting GATE',
      seo_title: 'Top GATE Accepting Colleges in India 2026: M.Tech Fees & Cutoffs',
      seo_description:
        'Compare verified M.Tech and engineering colleges accepting GATE scores across India.',
    },
    'bitsat-colleges': {
      institution_type: 'engineering',
      exam: 'BITSAT',
      h1: 'Top Engineering Colleges Accepting BITSAT',
      seo_title: 'Top BITSAT Accepting Colleges in India 2026: Fees & Cutoffs',
      seo_description:
        'Compare verified engineering campuses accepting BITSAT scores across India.',
    },
    'viteee-colleges': {
      institution_type: 'engineering',
      exam: 'VITEEE',
      h1: 'Top Engineering Colleges Accepting VITEEE',
      seo_title: 'Top VITEEE Accepting Colleges in India 2026: Fees & Cutoffs',
      seo_description:
        'Compare verified engineering campuses accepting VITEEE scores across India.',
    },
    'comedk-colleges': {
      institution_type: 'engineering',
      exam: 'COMEDK',
      h1: 'Top Engineering Colleges Accepting COMEDK',
      seo_title: 'Top COMEDK Accepting Colleges in India 2026: Fees & Cutoffs',
      seo_description:
        'Compare verified engineering colleges accepting COMEDK scores across India.',
    },
    'snap-colleges': {
      institution_type: 'management',
      exam: 'SNAP',
      h1: 'Top Management Colleges Accepting SNAP',
      seo_title: 'Top SNAP Accepting Colleges in India 2026: Fees & Placements',
      seo_description:
        'Compare verified MBA and PGDM colleges accepting SNAP scores across India.',
    },
    'nmat-colleges': {
      institution_type: 'management',
      exam: 'NMAT',
      h1: 'Top Management Colleges Accepting NMAT',
      seo_title: 'Top NMAT Accepting Colleges in India 2026: Fees & Placements',
      seo_description:
        'Compare verified MBA and PGDM colleges accepting NMAT scores across India.',
    },
    'gmat-colleges': {
      institution_type: 'management',
      exam: 'GMAT',
      h1: 'Top Management Colleges Accepting GMAT',
      seo_title: 'Top GMAT Accepting Colleges in India 2026: Fees & Placements',
      seo_description:
        'Compare verified MBA and PGDM colleges accepting GMAT scores across India.',
    },
    'engineering-colleges': {
      institution_type: 'engineering',
      h1: 'Best Engineering Colleges in India',
      seo_title: 'Build Your Engineering Dreams: AdmissionQuest.com',
      seo_description:
        "Ready to build the future? AdmissionQuest.com connects you with India's best engineering colleges, top entrance exams, verified fees, placements, and admission details.",
    },
    'btech-colleges': {
      institution_type: 'engineering',
      course: 'B.Tech',
      h1: 'Best B.Tech Colleges in India',
      seo_title: 'Best B.Tech Colleges in India 2026: Fees, Cutoffs & Placements',
      seo_description:
        'Explore top B.Tech colleges in India with verified tuition fees, accepted entrance exams, seat intake and placement records.',
    },
    'be-colleges': {
      institution_type: 'engineering',
      course: 'B.E.',
      h1: 'Best B.E. Engineering Colleges in India',
      seo_title: 'Best B.E. Colleges in India 2026: Fees, Cutoffs & Placements',
      seo_description:
        'Explore top Bachelor of Engineering (B.E.) colleges in India with verified tuition fees, accepted entrance exams and placements.',
    },
    'mtech-colleges': {
      institution_type: 'engineering',
      course: 'M.Tech',
      h1: 'Best M.Tech Colleges in India',
      seo_title: 'Best M.Tech Colleges in India 2026: Fees, GATE Cutoffs & Placements',
      seo_description:
        'Explore top M.Tech postgraduate engineering colleges in India with GATE cutoffs, fee structures and placement insights.',
    },
    'diploma-in-engineering-colleges': {
      institution_type: 'engineering',
      course: 'Diploma in Engineering',
      h1: 'Best Diploma in Engineering Colleges in India',
      seo_title: 'Best Diploma in Engineering Colleges in India 2026: Fees & Admissions',
      seo_description:
        'Explore top polytechnic and diploma engineering institutes in India with verified fees, specializations and admissions.',
    },
    'management-colleges': {
      institution_type: 'management',
      h1: 'Best Management & MBA Colleges in India',
      seo_title: 'Chart Your Management Course: AdmissionQuest.com',
      seo_description:
        "Stop overthinking your MBA. AdmissionQuest.com connects you with India's best management colleges, MBA/PGDM programs, fees, placements, and CAT/MAT/XAT cutoffs.",
    },
    'mba-colleges': {
      institution_type: 'management',
      course: 'MBA',
      h1: 'Best MBA Colleges in India',
      seo_title: 'Best MBA Colleges in India 2026: Fees, CAT Cutoffs & Placements',
      seo_description:
        'Discover top MBA colleges in India with verified fee breakdowns, accepted entrance exams and placement reports.',
    },
    'pgdm-colleges': {
      institution_type: 'management',
      course: 'PGDM',
      h1: 'Best PGDM Colleges in India',
      seo_title: 'Best PGDM Colleges in India 2026: Fees, Cutoffs & Placements',
      seo_description:
        'Compare AICTE-approved PGDM institutes in India by CAT/XAT/CMAT cutoffs, tuition fees and placement outcomes.',
    },
    'bba-colleges': {
      institution_type: 'management',
      course: 'BBA',
      h1: 'Best BBA Colleges in India',
      seo_title: 'Best BBA Colleges in India 2026: Fees, Eligibility & Placements',
      seo_description:
        'Compare undergraduate BBA colleges across India by annual tuition fees, specializations and campus facilities.',
    },
    'bbm-colleges': {
      institution_type: 'management',
      course: 'BBM',
      h1: 'Best BBM Colleges in India',
      seo_title: 'Best BBM Colleges in India 2026: Fees, Eligibility & Placements',
      seo_description:
        'Compare Bachelor of Business Management (BBM) colleges across India by annual tuition fees and placements.',
    },
    'executive-mba-colleges': {
      institution_type: 'management',
      course: 'Executive MBA',
      h1: 'Best Executive MBA Colleges in India',
      seo_title: 'Best Executive MBA Colleges in India 2026: Fees & Placements',
      seo_description:
        'Compare Executive MBA programmes in India by fees, eligibility, and career outcomes.',
    },
    'bca-colleges': {
      institution_type: 'engineering',
      course: 'BCA',
      h1: 'Best BCA Colleges in India',
      seo_title: 'Best BCA Colleges in India 2026: Fees, Eligibility & Placements',
      seo_description:
        'Explore top Bachelor of Computer Applications (BCA) colleges in India with verified fees and placements.',
    },
    'mca-colleges': {
      institution_type: 'engineering',
      course: 'MCA',
      h1: 'Best MCA Colleges in India',
      seo_title: 'Best MCA Colleges in India 2026: Fees, Entrance & Placements',
      seo_description:
        'Explore top Master of Computer Applications (MCA) colleges in India with verified fees and placements.',
    },
    'me-colleges': {
      institution_type: 'engineering',
      course: 'M.E.',
      h1: 'Best M.E. Engineering Colleges in India',
      seo_title: 'Best M.E. Colleges in India 2026: Fees, Cutoffs & Placements',
      seo_description:
        'Explore top Master of Engineering (M.E.) colleges in India with verified fees and placement records.',
    },
    'meng-colleges': {
      institution_type: 'engineering',
      course: 'M.Eng',
      h1: 'Best M.Eng Colleges in India',
      seo_title: 'Best M.Eng Colleges in India 2026: Fees & Admissions',
      seo_description:
        'Explore top M.Eng engineering colleges in India with verified fees and admissions.',
    },
    'cbse-boarding-schools': {
      institution_type: 'boarding_school',
      board: 'CBSE',
      h1: 'Best CBSE Boarding Schools in India',
      seo_title: 'Best CBSE Boarding Schools in India 2026: Fees & Admissions',
      seo_description:
        'Explore verified CBSE residential and day-cum-boarding schools across India with annual fees, hostel facilities and admissions.',
    },
    'icse-boarding-schools': {
      institution_type: 'boarding_school',
      board: 'ICSE',
      h1: 'Best ICSE Boarding Schools in India',
      seo_title: 'Best ICSE Boarding Schools in India 2026: Fees & Admissions',
      seo_description:
        'Explore verified ICSE residential and day-cum-boarding schools across India with annual fees, hostel facilities and admissions.',
    },
    'ib-boarding-schools': {
      institution_type: 'boarding_school',
      board: 'IB',
      h1: 'Best IB Boarding Schools in India',
      seo_title: 'Best IB Boarding Schools in India 2026: Fees & Admissions',
      seo_description:
        'Explore verified IB World residential schools across India with annual fees, campus life and admission timelines.',
    },
    'igcse-boarding-schools': {
      institution_type: 'boarding_school',
      board: 'IGCSE',
      h1: 'Best IGCSE Boarding Schools in India',
      seo_title: 'Best IGCSE Boarding Schools in India 2026: Fees & Admissions',
      seo_description:
        'Explore verified Cambridge IGCSE residential schools across India with annual fees, hostel facilities and admissions.',
    },
    'state-boarding-schools': {
      institution_type: 'boarding_school',
      board: 'State',
      h1: 'Best State Board Boarding Schools in India',
      seo_title: 'Best State Board Boarding Schools in India 2026: Fees & Admissions',
      seo_description:
        'Explore verified State Board residential schools across India with annual fees and campus facilities.',
    },
    'jee-main-colleges': {
      institution_type: 'engineering',
      exam: 'JEE Main',
      h1: 'Top Colleges Accepting JEE Main in India',
      seo_title: 'Top JEE Main Accepting Colleges in India 2026: Fees & Cutoffs',
      seo_description:
        'Compare verified engineering colleges accepting JEE Main scores across India by cutoffs, tuition fees and placements.',
    },
    'mht-cet-colleges': {
      institution_type: 'engineering',
      exam: 'MHT-CET',
      h1: 'Top Colleges Accepting MHT-CET',
      seo_title: 'Top MHT-CET Accepting Colleges 2026: Fees & Cutoffs',
      seo_description:
        'Compare verified engineering colleges accepting MHT-CET scores by tuition fees, cutoffs and placements.',
    },
    'cat-colleges': {
      institution_type: 'management',
      exam: 'CAT',
      h1: 'Top MBA & PGDM Colleges Accepting CAT in India',
      seo_title: 'Top CAT Accepting Colleges in India 2026: Fees & Cutoffs',
      seo_description:
        'Compare verified MBA and PGDM business schools accepting CAT scores by cutoffs, fee structure and placements.',
    },
    'cmat-colleges': {
      institution_type: 'management',
      exam: 'CMAT',
      h1: 'Top Management Colleges Accepting CMAT',
      seo_title: 'Top CMAT Accepting Colleges in India 2026: Fees & Placements',
      seo_description:
        'Compare verified MBA and PGDM colleges accepting CMAT scores across India.',
    },
    'xat-colleges': {
      institution_type: 'management',
      exam: 'XAT',
      h1: 'Top Management Colleges Accepting XAT',
      seo_title: 'Top XAT Accepting Colleges in India 2026: Fees & Placements',
      seo_description:
        'Compare verified MBA and PGDM colleges accepting XAT scores across India.',
    },
    'mat-colleges': {
      institution_type: 'management',
      exam: 'MAT',
      h1: 'Top Management Colleges Accepting MAT',
      seo_title: 'Top MAT Accepting Colleges in India 2026: Fees & Placements',
      seo_description:
        'Compare verified MBA and PGDM colleges accepting MAT scores across India.',
    },
  };
  if (exactMap[clean]) {
    return { page_key: clean, ...exactMap[clean] };
  }

  const locMatch = clean.match(
    /^(engineering-colleges?|engineering-college-available|management-colleges?|management-college-available|mba-colleges?|mba-college-available|boarding-schools?|boarding-school-available)-in-(.+)$/,
  );
  if (locMatch) {
    const [, prefix, rawLoc] = locMatch;
    const locName =
      rawLoc === 'delhi-ncr'
        ? 'Delhi'
        : rawLoc
            .split('-')
            .filter(Boolean)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
    const institution_type =
      prefix.startsWith('boarding-school')
        ? 'boarding_school'
        : prefix.startsWith('management-college') || prefix.startsWith('mba-college')
          ? 'management'
          : 'engineering';
    const label =
      institution_type === 'boarding_school'
        ? 'Boarding Schools'
        : institution_type === 'management'
          ? 'Management Colleges'
          : 'Engineering Colleges';
    const isState = INDIAN_STATES_SLUGS.has(rawLoc);
    const bundled = findBundledLocationSEO({
      mode: institution_type === 'boarding_school' ? 'boarding_school' : 'colleges',
      section: institution_type === 'boarding_school' ? '' : institution_type,
      state: isState ? locName : undefined,
      city: isState ? undefined : locName,
    });
    return {
      ...(bundled || {}),
      page_key: bundled?.page_key || clean,
      institution_type,
      ...(isState ? { state: bundled?.state || locName } : { city: bundled?.city || locName, state: bundled?.state || '' }),
      h1: bundled?.h1 || `Best ${label} in ${locName}`,
      seo_title: bundled?.seo_title || `Best ${label} in ${locName} for 2027-28 Session | AdmissionQuest`,
      seo_description:
        bundled?.seo_description ||
        (institution_type === 'boarding_school'
          ? `Find Complete list of Best Boarding Schools in ${locName}. Get detailed info on Boarding Admissions, Annual Fees, Address, Contact No., Latest News and Admission Updates for 2027 - 2028.`
          : `Find complete list of Best ${label} in ${locName}. Get detailed info on Admissions, Annual Fees, Address, Contact No., and Updates for 2027-28 Session.`),
    };
  }
  return null;
}

const resolveCustomLandingPage = cache(async function resolveCustomLandingPage(slug: string) {
  const clean = decodeURIComponent(slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;
  try {
    const res = await fetch(
      `${API_ORIGIN}/api/sections/seo-pages/resolve/?slug=${encodeURIComponent(clean)}`,
      { next: { revalidate: 60 } },
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.has_single && data?.page) return data.page;
    }
  } catch {
    // Fallback to built-in clean URLs below
  }
  return findBundledSEOBySlug(clean) || resolveBuiltInListingSlug(clean);
});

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
    keywords: page.full_meta_keywords || page.focus_keyword || undefined,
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
    board: page.board || undefined,
    course: page.course || undefined,
    exam: page.exam || undefined,
    featured: page.featured ? 'true' : undefined,
  });

  // If clean -in-<location> URL matched 0 results as a state, treat <location> as a city
  if (resolvedState && !resolvedCity && initialData.count === 0) {
    const cityAttempt = await fetchListingInitialData(mode, {
      section: defaultSection || undefined,
      city: resolvedState,
      board: page.board || undefined,
      course: page.course || undefined,
      exam: page.exam || undefined,
    });
    if (cityAttempt.count > 0) {
      resolvedCity = resolvedState;
      resolvedState = '';
      initialData = cityAttempt;
    }
  }
  const canonicalUrl = page.canonical_url || `${SITE_URL}/${encodeURIComponent(slug)}`;
  const faqCat: AQCategory =
    mode === 'boarding_school'
      ? 'boarding'
      : defaultSection === 'management'
        ? 'management'
        : defaultSection === 'engineering'
          ? 'engineering'
          : 'all';
  const jsonLd = buildListingJsonLd({
    mode,
    items: initialData.items,
    canonicalUrl,
    title: page.seo_title || page.h1 || 'AdmissionQuest',
    description: page.seo_description || undefined,
    faqs: getAdmissionQuestFaqs(faqCat, resolvedCity || resolvedState || 'India', initialData.count),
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
          defaultCourse={page.course || ''}
          defaultBoard={page.board || ''}
          defaultExam={page.exam || ''}
          defaultFeatured={Boolean(page.featured)}
          initialItems={initialData.items}
          initialCount={initialData.count}
          initialFacets={initialData.facets}
        />
      </Suspense>
    </>
  );
}
