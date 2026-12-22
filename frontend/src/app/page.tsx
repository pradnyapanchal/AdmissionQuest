import { cache } from 'react';
import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';
import { buildHreflang, buildOrganizationAndWebsiteJsonLd, BUNDLED_CORE_SEO, fetchListingSEO, parseMetaRobots, SITE_URL } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [seo, hp] = await Promise.all([
    fetchListingSEO('home'),
    fetchInitialHomeData(),
  ]);
  const sc = hp?.homepage?.content?.site_config || {};
  const isDefaultTitle = (t?: string) =>
    !t || t.trim() === 'AdmissionQuest – Find the right school or college' || t.trim() === 'AdmissionQuest';
  const title =
    (!isDefaultTitle(seo?.seo_title) ? seo?.seo_title : '') ||
    (!isDefaultTitle(sc.seo_title) ? sc.seo_title : '') ||
    BUNDLED_CORE_SEO.home.seo_title!;
  const description =
    seo?.seo_description ||
    sc.seo_description ||
    BUNDLED_CORE_SEO.home.seo_description!;
  const canonical = seo?.canonical_url || `${SITE_URL}/`;

  return {
    title,
    description,
    keywords:
      seo?.full_meta_keywords ||
      seo?.focus_keyword ||
      BUNDLED_CORE_SEO.home.full_meta_keywords ||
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

export const revalidate = 60;

const fetchInitialHomeData = cache(async function fetchInitialHomeData() {
  const origin =
    process.env.NEXT_PUBLIC_API_ORIGIN ||
    (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://127.0.0.1:8000');
  try {
    const [hpRes, colRes, bsRes, brdRes] = await Promise.allSettled([
      fetch(`${origin}/api/sections/homepage/`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) }),
      fetch(`${origin}/api/colleges/?page_size=24`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) }),
      fetch(`${origin}/api/boarding-schools/?page_size=12`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) }),
      fetch(`${origin}/api/boarding-schools/affiliated-summary/`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) }),
    ]);
    const homepage = hpRes.status === 'fulfilled' && hpRes.value.ok ? await hpRes.value.json() : null;
    const colJson = colRes.status === 'fulfilled' && colRes.value.ok ? await colRes.value.json() : null;
    const bsJson = bsRes.status === 'fulfilled' && bsRes.value.ok ? await bsRes.value.json() : null;
    const brdJson = brdRes.status === 'fulfilled' && brdRes.value.ok ? await brdRes.value.json() : null;
    return {
      homepage,
      colleges: colJson?.results || (Array.isArray(colJson) ? colJson : []),
      schools: bsJson?.results || (Array.isArray(bsJson) ? bsJson : []),
      boards: Array.isArray(brdJson?.boards) ? brdJson.boards : [],
    };
  } catch {
    return { homepage: null, colleges: [], schools: [], boards: [] };
  }
});

export default async function Page() {
  const initial = await fetchInitialHomeData();
  const rawFaqs = Array.isArray(initial.homepage?.faqs) ? initial.homepage.faqs : [];
  const defaultFaqs = [
    {
      question: 'How does AdmissionQuest help with Boarding School, Engineering, and Management admissions?',
      answer:
        'AdmissionQuest provides verified fee structures, board and entrance exam details, hostel and campus facilities, and free 1-on-1 admissions counselling across India.',
    },
    {
      question: 'Are the school and college fees on AdmissionQuest verified?',
      answer:
        'Yes. Every listed boarding school, B.Tech college, and MBA/PGDM institute profile is audited with transparent annual tuition, hostel, and admission fee breakdowns.',
    },
  ];
  const homeJsonLd = buildOrganizationAndWebsiteJsonLd({
    faqs: rawFaqs.length > 0 ? rawFaqs : defaultFaqs,
  });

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
        initialBoards={initial.boards}
      />
    </>
  );
}
