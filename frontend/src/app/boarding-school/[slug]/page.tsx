import type { Metadata } from 'next';
import { ProfileClient } from '@/components/ProfileClient';
import { buildHreflang, buildInstitutionJsonLd, buildProfileSEO, fetchInstitutionSEO, parseMetaRobots, parseProfileSlug, SITE_URL } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const { slug } = parseProfileSlug(rawSlug);
  const data = await fetchInstitutionSEO('boarding_school', slug);
  const computed = buildProfileSEO('boarding_school', data);

  return {
    title: computed.title,
    description: computed.description,
    keywords: data?.focus_keyword || undefined,
    robots: parseMetaRobots(data?.meta_robots),
    alternates: {
      canonical: data?.canonical_url || `${SITE_URL}/boarding-school/${slug}`,
      languages: buildHreflang(`/boarding-school/${slug}`, data?.hreflang_tags),
    },
  };
}

export default async function BoardingSchoolProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const { slug, tab } = parseProfileSlug(rawSlug);
  const data = await fetchInstitutionSEO('boarding_school', slug);
  const jsonLd = buildInstitutionJsonLd('boarding_school', data, slug);
  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProfileClient kind="boarding_school" slug={slug} initialData={data} initialTab={tab} />
    </>
  );
}
