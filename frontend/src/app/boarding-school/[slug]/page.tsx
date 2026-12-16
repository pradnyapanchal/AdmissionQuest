import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ProfileClient } from '@/components/ProfileClient';
import { resolveRedirectPath } from '@/lib/api';
import { buildHreflang, buildInstitutionJsonLd, buildProfileSEO, fetchInstitutionSEO, parseMetaRobots, parseProfileSlug, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const { slug } = parseProfileSlug(rawSlug);
  const data = await fetchInstitutionSEO('boarding_school', slug);
  if (!data) {
    return {
      title: 'Boarding School Not Found | AdmissionQuest',
      robots: { index: false, follow: false },
    };
  }
  const computed = buildProfileSEO('boarding_school', data);
  const canonical = data?.canonical_url || `${SITE_URL}/boarding-school/${slug}`;

  return {
    title: computed.title,
    description: computed.description,
    keywords: data?.focus_keyword || undefined,
    robots: parseMetaRobots(data?.meta_robots),
    alternates: {
      canonical,
      languages: buildHreflang(`/boarding-school/${slug}`, data?.hreflang_tags),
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

export default async function BoardingSchoolProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const { slug, tab } = parseProfileSlug(rawSlug);
  const data = await fetchInstitutionSEO('boarding_school', slug);
  if (!data) {
    const redir = await resolveRedirectPath(`/boarding-school/${slug}`);
    if (redir.found && redir.new_path && redir.status_code !== 410) {
      redirect(redir.new_path);
    }
    notFound();
  }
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
