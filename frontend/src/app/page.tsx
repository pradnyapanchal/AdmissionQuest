import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';
import { buildHreflang, fetchListingSEO, parseMetaRobots, SITE_URL } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await fetchListingSEO('home');
  const title = seo?.seo_title || 'AdmissionQuest – Find the right school or college';
  const description =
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

export default function Page() {
  return <HomeClient />;
}
