import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';
import { buildHreflang, fetchListingSEO, parseMetaRobots, SITE_URL } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [seo, hp] = await Promise.all([
    fetchListingSEO('home'),
    fetchInitialHomeData(),
  ]);
  const sc = hp?.homepage?.content?.site_config || {};
  const title = sc.seo_title || seo?.seo_title || 'AdmissionQuest – Find the right school or college';
  const description =
    sc.seo_description ||
    seo?.seo_description ||
    'Compare verified fees, admission dates and rankings across management, engineering colleges and boarding schools in India.';
  const canonical = seo?.canonical_url || `${SITE_URL}/`;

  return {
    title,
    description,
    keywords: seo?.focus_keyword || undefined,
    robots: parseMetaRobots(seo?.meta_robots),
    alternates: {
      canonical,
      languages: buildHreflang('/', seo?.hreflang_tags),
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
      fetch(`${origin}/api/sections/homepage/`, { next: { revalidate: 60 } }),
      fetch(`${origin}/api/colleges/?page_size=24`, { next: { revalidate: 60 } }),
      fetch(`${origin}/api/boarding-schools/?page_size=12`, { next: { revalidate: 60 } }),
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
  return (
    <HomeClient
      initialHomepage={initial.homepage}
      initialColleges={initial.colleges}
      initialSchools={initial.schools}
    />
  );
}
