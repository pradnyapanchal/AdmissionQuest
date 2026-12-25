import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { ProfileClient } from '@/components/ProfileClient';
import { resolveRedirectPath } from '@/lib/api';
import { buildHreflang, buildInstitutionJsonLd, buildProfileSEO, fetchInstitutionSEO, parseMetaRobots, parseProfileSlug, SITE_URL } from '@/lib/seo';

export const revalidate = 60;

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
  const canonicalSlug = data.slug || slug;
  const computed = buildProfileSEO('boarding_school', data);
  const canonical = data?.canonical_url || `${SITE_URL}/boarding-school/${canonicalSlug}`;

  return {
    title: computed.title,
    description: computed.description,
    keywords: data?.focus_keyword || undefined,
    robots: parseMetaRobots(data?.meta_robots),
    alternates: {
      canonical,
      languages: buildHreflang(`/boarding-school/${canonicalSlug}`, data?.hreflang_tags),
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
  const canonicalSlug = data.slug || slug;
  if (canonicalSlug !== slug) {
    const tabSuffix = tab && tab !== 'overview' ? `-${tab}` : '';
    permanentRedirect(`/boarding-school/${canonicalSlug}${tabSuffix}`);
  }
  const jsonLd = buildInstitutionJsonLd('boarding_school', data, canonicalSlug);
  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProfileClient
        kind="boarding_school"
        slug={canonicalSlug}
        initialData={data}
        initialTab={tab}
        routeBase={`/boarding-school/${canonicalSlug}`}
      />
    </>
  );
}
