import type { Metadata } from 'next';
import { AboutClient } from '@/components/AboutClient';
import { buildSimplePageJsonLd, SITE_URL } from '@/lib/seo';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'About AdmissionQuest – Verified Boarding Schools & Colleges in India',
  description:
    'Learn how AdmissionQuest helps students and parents compare verified Engineering Colleges, Management B-Schools, and Residential Boarding Schools across India.',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/about` },
};

async function fetchAboutSSR() {
  const origin =
    process.env.NEXT_PUBLIC_API_ORIGIN ||
    (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://127.0.0.1:8000');
  try {
    const [stRes, edRes] = await Promise.allSettled([
      fetch(`${origin}/api/sections/about-stats/`, { next: { revalidate: 60 } }),
      fetch(`${origin}/api/sections/editorial-content/`, { next: { revalidate: 60 } }),
    ]);
    const stats = stRes.status === 'fulfilled' && stRes.value.ok ? await stRes.value.json() : null;
    const edRaw = edRes.status === 'fulfilled' && edRes.value.ok ? await edRes.value.json() : null;
    const list = Array.isArray(edRaw) ? edRaw : edRaw?.results || [];
    const cfgRow = list.find((x: any) => x.slug === 'about-us-page-config');
    let cfg: Record<string, any> | null = null;
    if (cfgRow?.body) {
      try {
        cfg = JSON.parse(cfgRow.body);
      } catch {}
    }
    const entries = list.filter(
      (x: any) =>
        x.is_published !== false &&
        x.slug !== 'about-us-page-config' &&
        (x.kind === 'our_story' || x.kind === 'why_us')
    );
    return { stats, cfg, entries };
  } catch {
    return { stats: null, cfg: null, entries: [] };
  }
}

export default async function AboutPage() {
  const { stats, cfg, entries } = await fetchAboutSSR();
  const jsonLd = buildSimplePageJsonLd({
    title: 'About AdmissionQuest – Verified Boarding Schools & Colleges in India',
    description:
      'Learn how AdmissionQuest helps students and parents compare verified Engineering Colleges, Management B-Schools, and Residential Boarding Schools across India.',
    path: '/about',
    breadcrumbName: 'About Us',
    pageType: 'AboutPage',
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <AboutClient initialStats={stats} initialCfg={cfg} initialEntries={entries} />
    </>
  );
}
