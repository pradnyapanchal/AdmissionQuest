import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { ProfileClient } from '@/components/ProfileClient';
import { resolveRedirectPath } from '@/lib/api';
import { getCollegeBaseRoute } from '@/lib/institutionUrl';
import { buildHreflang, buildInstitutionJsonLd, buildProfileSEO, fetchInstitutionSEO, parseMetaRobots, parseProfileSlug, SITE_URL } from '@/lib/seo';

export async function generateCollegeStreamMetadata(
  rawSlug: string,
  expectedStream: 'engineering' | 'management',
): Promise<Metadata> {
  const { slug } = parseProfileSlug(rawSlug);
  const data = await fetchInstitutionSEO('college', slug);
  if (!data) {
    return {
      title: 'College Not Found | AdmissionQuest',
      robots: { index: false, follow: false },
    };
  }
  const canonicalSlug = data.slug || slug;
  const canonicalBase = getCollegeBaseRoute(data.sections);
  const routeBase = expectedStream === 'management' ? '/management-college' : '/engineering-college';
  const computed = buildProfileSEO('college', data);
  const canonical = data?.canonical_url || `${SITE_URL}${canonicalBase}/${canonicalSlug}`;

  return {
    title: computed.title,
    description: computed.description,
    keywords: data?.focus_keyword || undefined,
    robots: parseMetaRobots(data?.meta_robots),
    alternates: {
      canonical,
      languages: buildHreflang(`${routeBase}/${canonicalSlug}`, data?.hreflang_tags),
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

export async function renderCollegeStreamPage(
  rawSlug: string,
  expectedStream: 'engineering' | 'management',
) {
  const { slug, tab } = parseProfileSlug(rawSlug);
  const routeBase = expectedStream === 'management' ? '/management-college' : '/engineering-college';
  const data = await fetchInstitutionSEO('college', slug);
  if (!data) {
    const redir =
      (await resolveRedirectPath(`${routeBase}/${slug}`)).found
        ? await resolveRedirectPath(`${routeBase}/${slug}`)
        : await resolveRedirectPath(`/college/${slug}`);
    if (redir.found && redir.new_path && redir.status_code !== 410) {
      redirect(redir.new_path);
    }
    notFound();
  }

  const canonicalSlug = data.slug || slug;
  const canonicalBase = getCollegeBaseRoute(data.sections);
  const tabSuffix = tab && tab !== 'overview' ? `-${tab}` : '';

  if (canonicalSlug !== slug) {
    permanentRedirect(`${routeBase}/${canonicalSlug}${tabSuffix}`);
  }

  const secs = Array.isArray(data.sections) ? data.sections.map((s: string) => String(s).toLowerCase()) : [];
  const hasEng = secs.some((s: string) => s.includes('engineering'));
  const hasMgmt = secs.some((s: string) => s.includes('management'));
  if (expectedStream === 'engineering' && !hasEng && hasMgmt) {
    permanentRedirect(`/management-college/${canonicalSlug}${tabSuffix}`);
  }
  if (expectedStream === 'management' && !hasMgmt && hasEng) {
    permanentRedirect(`/engineering-college/${canonicalSlug}${tabSuffix}`);
  }

  const jsonLd = buildInstitutionJsonLd('college', data, canonicalSlug, canonicalBase);
  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProfileClient
        kind="college"
        slug={canonicalSlug}
        initialData={data}
        initialTab={tab}
        routeBase={`${routeBase}/${canonicalSlug}`}
      />
    </>
  );
}
