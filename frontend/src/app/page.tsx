import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';
import { buildHreflang, fetchListingSEO, parseMetaRobots, SITE_URL } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [seo, hp] = await Promise.all([
    fetchListingSEO('home'),
    fetchInitialHomeData(),
  ]);
  const sc = hp?.homepage?.content?.site_config || {};
  const title = sc.seo_title || seo?.seo_title || 'Find Top Boarding Schools & Colleges in India | AdmissionQuest.com';
  const description =
    sc.seo_description ||
    seo?.seo_description ||
    'Simplify your search with AdmissionQuest.com. Explore top boarding schools, engineering colleges, and management institutes in India. View fees, and academics, and apply online today.';
  const canonical = seo?.canonical_url || `${SITE_URL}/`;

  return {
    title,
    description,
    keywords:
      seo?.focus_keyword ||
      'AdmissionQuest.com, Admission Quest, boarding schools India, engineering colleges India, management colleges India, admissions India, online application India, best colleges India',
    robots: parseMetaRobots(seo?.meta_robots),
    alternates: {
      canonical,
      languages: buildHreflang('/', seo?.hreflang_tags),
    },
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

export const dynamic = 'force-dynamic';

async function fetchInitialHomeData() {
  const origin =
    process.env.NEXT_PUBLIC_API_ORIGIN ||
    (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://127.0.0.1:8000');
  try {
    const [hpRes, colRes, bsRes] = await Promise.allSettled([
      fetch(`${origin}/api/sections/homepage/`, { cache: 'no-store' }),
      fetch(`${origin}/api/colleges/?page_size=24`, { cache: 'no-store' }),
      fetch(`${origin}/api/boarding-schools/?page_size=12`, { cache: 'no-store' }),
    ]);
    const homepage = hpRes.status === 'fulfilled' && hpRes.value.ok ? await hpRes.value.json() : null;
    const colJson = colRes.status === 'fulfilled' && colRes.value.ok ? await colRes.value.json() : null;
    const bsJson = bsRes.status === 'fulfilled' && bsRes.value.ok ? await bsRes.value.json() : null;
    return {
      homepage,
      colleges: colJson?.results || (Array.isArray(colJson) ? colJson : []),
      schools: bsJson?.results || (Array.isArray(bsJson) ? bsJson : []),
    };
  } catch {
    return { homepage: null, colleges: [], schools: [] };
  }
}

export default async function Page() {
  const initial = await fetchInitialHomeData();
  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'AdmissionQuest',
        url: `${SITE_URL}/`,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/colleges?search={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_URL}/`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <HomeClient
        initialHomepage={initial.homepage}
        initialColleges={initial.colleges}
        initialSchools={initial.schools}
      />
    </>
  );
}
