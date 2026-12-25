import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { resolveRedirectPath } from '@/lib/api';
import { getCollegeBaseRoute } from '@/lib/institutionUrl';
import { buildProfileSEO, fetchInstitutionSEO, parseProfileSlug, SITE_URL } from '@/lib/seo';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const { slug } = parseProfileSlug(rawSlug);
  const data = await fetchInstitutionSEO('college', slug);
  if (!data) {
    return {
      title: 'College Not Found | AdmissionQuest',
      robots: { index: false, follow: false },
    };
  }
  const canonicalBase = getCollegeBaseRoute(data.sections);
  const canonicalSlug = data.slug || slug;
  const computed = buildProfileSEO('college', data);
  return {
    title: computed.title,
    description: computed.description,
    alternates: { canonical: `${SITE_URL}${canonicalBase}/${canonicalSlug}` },
  };
}

export default async function LegacyCollegeRedirectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const { slug, tab } = parseProfileSlug(rawSlug);
  const data = await fetchInstitutionSEO('college', slug);
  if (data) {
    const targetBase = getCollegeBaseRoute(data.sections);
    const targetSlug = data.slug || slug;
    const tabSuffix = tab && tab !== 'overview' ? `-${tab}` : '';
    permanentRedirect(`${targetBase}/${targetSlug}${tabSuffix}`);
  }
  const redir = await resolveRedirectPath(`/college/${slug}`);
  if (redir.found && redir.new_path && redir.status_code !== 410) {
    redirect(redir.new_path);
  }
  notFound();
}
