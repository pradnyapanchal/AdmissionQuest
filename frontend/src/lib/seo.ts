import type { Metadata } from 'next';

export const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN ||
  (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://127.0.0.1:8000');
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3000';

const PROFILE_TABS = ['overview', 'courses', 'fees', 'admission', 'cutoffs', 'placements', 'rankings', 'campus'] as const;
export type ProfileTabKey = (typeof PROFILE_TABS)[number];

export function parseProfileSlug(rawSlug: string): { slug: string; tab: ProfileTabKey } {
  for (const tab of PROFILE_TABS) {
    const suffix = `-${tab}`;
    if (rawSlug.endsWith(suffix) && rawSlug.length > suffix.length) {
      return { slug: rawSlug.slice(0, -suffix.length), tab };
    }
  }
  return { slug: rawSlug, tab: 'overview' };
}

export function parseMetaRobots(robotsStr?: string): Metadata['robots'] {
  const val = (robotsStr || 'index, follow').toLowerCase();
  return {
    index: !val.includes('noindex'),
    follow: !val.includes('nofollow'),
  };
}

export function buildHreflang(path: string, customTags?: { lang: string; url: string }[]) {
  const languages: Record<string, string> = {
    'en-IN': `${SITE_URL}${path}`,
    'x-default': `${SITE_URL}${path}`,
  };
  if (Array.isArray(customTags)) {
    for (const t of customTags) {
      if (t.lang && t.url) languages[t.lang] = t.url;
    }
  }
  return languages;
}

export async function fetchListingSEO(pageKey: string) {
  try {
    const res = await fetch(`${API_ORIGIN}/api/sections/seo-pages/?page_key=${encodeURIComponent(pageKey)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    const list = data?.results || data;
    return Array.isArray(list) && list.length > 0 ? list[0] : null;
  } catch {
    return null;
  }
}

function toLocationSlug(val?: string): string {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function fetchLocationListingSEO({
  mode,
  section,
  state,
  city,
}: {
  mode: 'colleges' | 'boarding_school';
  section?: string;
  state?: string;
  city?: string;
}) {
  const defaultKey =
    mode === 'boarding_school'
      ? 'boarding_school'
      : section === 'management'
        ? 'management'
        : section === 'engineering'
          ? 'engineering'
          : 'colleges';

  const prefix =
    mode === 'boarding_school'
      ? 'boarding-school'
      : section === 'management'
        ? 'management-college'
        : section === 'engineering'
          ? 'engineering-college'
          : '';

  if (prefix) {
    const citySlug = toLocationSlug(city);
    if (citySlug) {
      const matched = await fetchListingSEO(`${prefix}-in-${citySlug}`);
      if (matched) return matched;
    }
    const stateSlug = toLocationSlug(state);
    if (stateSlug) {
      const matched = await fetchListingSEO(`${prefix}-available-in-${stateSlug}`);
      if (matched) return matched;
    }
  }

  return fetchListingSEO(defaultKey);
}

export async function fetchInstitutionSEO(kind: 'college' | 'boarding_school', slug: string) {
  try {
    const ep = kind === 'boarding_school' ? `/api/boarding-schools/${slug}/` : `/api/colleges/${slug}/`;
    const res = await fetch(`${API_ORIGIN}${ep}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function buildListingSEO({
  mode,
  section,
  state,
  city,
  degree,
  count = 0,
  seoOverride,
}: {
  mode: 'colleges' | 'boarding_school';
  section?: string;
  state?: string;
  city?: string;
  degree?: string;
  count?: number;
  seoOverride?: { seo_title?: string; seo_description?: string; city?: string; state?: string } | null;
}) {
  const isLocationMatch = Boolean(seoOverride?.city || seoOverride?.state);
  if (seoOverride?.seo_title && ((!state && !city && !degree) || (isLocationMatch && !degree))) {
    return {
      title: seoOverride.seo_title,
      description:
        seoOverride.seo_description ||
        'Explore verified colleges and boarding schools in India on AdmissionQuest.',
    };
  }

  const countStr = count > 0 ? count.toLocaleString('en-IN') : '3,289';
  const secLabel =
    mode === 'boarding_school'
      ? 'Boarding Schools'
      : section === 'engineering'
        ? 'Engineering'
        : section === 'management'
          ? 'Management'
          : 'Engineering & Management';

  if (mode === 'boarding_school') {
    const loc = city && state ? `${city}, ${state}` : city || state || 'India';
    return {
      title: `Best Boarding Schools in ${loc} 2026: Fees, Boards & Facilities`.slice(0, 68),
      description: `Discover ${count > 0 ? count : 'verified'} boarding schools in ${loc}. Compare CBSE, ICSE, IB & IGCSE boards, annual fees, hostel facilities, and admissions.`.slice(
        0,
        160
      ),
    };
  }

  if (degree && state) {
    return {
      title: `Best ${degree} Colleges in ${state} 2026: Fees, Eligibility & Exams`.slice(0, 68),
      description: `List of ${count > 0 ? count : ''} ${degree} colleges in ${state} with annual/total fees, accepted entrance exams, seat intake, cutoffs, and placement records.`.slice(
        0,
        160
      ),
    };
  }

  if (city && state) {
    return {
      title: `Best ${secLabel} Colleges in ${city}, ${state} 2026: Fees & Cutoffs`.slice(0, 68),
      description: `Compare ${count > 0 ? count : ''} ${secLabel} colleges in ${city}. View B.Tech/MBA/PGDM fee structure, eligibility, highest & average packages, and rankings.`.slice(
        0,
        160
      ),
    };
  }

  if (state) {
    return {
      title: `Best ${secLabel} Colleges in ${state} 2026: Fees, Ranking & Admission`.slice(0, 68),
      description: `Find ${count > 0 ? count : ''} ${secLabel} colleges in ${state}. Check fees, JEE/CAT/state cutoffs, placements, scholarships, and campus facilities.`.slice(
        0,
        160
      ),
    };
  }

  return {
    title: `Best ${secLabel} Colleges in India 2026: Fees, Cutoffs & Placements`.slice(0, 68),
    description: `Explore ${countStr}+ verified ${secLabel} colleges in India. Compare courses, annual & total fees, entrance exams, cutoffs, and placement packages.`.slice(
      0,
      160
    ),
  };
}

export function buildProfileSEO(kind: 'college' | 'boarding_school', data: any) {
  if (!data) {
    return {
      title: kind === 'boarding_school' ? 'Boarding School Profile | AdmissionQuest' : 'College Profile | AdmissionQuest',
      description: 'Explore verified fees, courses, cutoffs, placements and campus facilities on AdmissionQuest.',
    };
  }
  const pop = data.popular_name ? ` (${data.popular_name})` : '';
  const defaultTitle =
    kind === 'boarding_school'
      ? `${data.name}${pop}, ${data.city}: Fees 2026, Boards & Admissions`
      : `${data.name}${pop}, ${data.city}: Fees 2026, Courses, Cutoffs & Placements`;

  const streams = (data.streams || data.sections || []).join(', ') || (kind === 'boarding_school' ? 'Boarding' : 'Degree');
  const exams =
    (data.entrance_exams || [])
      .map((e: any) => e.exam)
      .filter(Boolean)
      .slice(0, 3)
      .join('/') || 'entrance';
  const pkg = data.highest_package_lpa ? `, ${data.highest_package_lpa} LPA highest package` : '';

  const defaultDesc =
    kind === 'boarding_school'
      ? `${data.name}, ${data.city} (${data.state}) — Check 2026 annual fees, ${(data.boards || []).join('/')} boards, hostel facilities, and admissions.`
      : `${data.name}, ${data.city} (${data.state}) — Check 2026 courses (${streams}), annual & total fees, ${exams} cutoffs${pkg}, scholarships, and campus facilities.`;

  return {
    title: data.seo_title || defaultTitle,
    description: data.seo_description || defaultDesc.slice(0, 160),
  };
}

export function buildInstitutionJsonLd(kind: 'college' | 'boarding_school', data: any, slug: string) {
  if (!data) return null;
  const sameAs = [
    data.website,
    ...(data.social_links || []).map((s: any) => s.url).filter(Boolean),
  ].filter(Boolean);
  const profileUrl = `${SITE_URL}/${kind === 'boarding_school' ? 'boarding-school' : 'college'}/${slug}`;
  const parentName = kind === 'boarding_school' ? 'Boarding Schools' : 'Colleges';
  const parentUrl = `${SITE_URL}/${kind === 'boarding_school' ? 'boarding-schools' : 'colleges'}`;
  const hasRating = Number(data.rating) > 0 && Number(data.reviews_count) > 0;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: parentName, item: parentUrl },
          { '@type': 'ListItem', position: 3, name: data.name, item: profileUrl },
        ],
      },
      {
        '@type': kind === 'boarding_school' ? 'School' : 'CollegeOrUniversity',
        name: data.name,
        alternateName: data.popular_name || undefined,
        url: profileUrl,
        logo: data.logo || data.logo_url || undefined,
        image: data.cover_image || data.cover_image_url || undefined,
        description: data.description || data.short_description || undefined,
        telephone: data.phone || undefined,
        email: data.email || undefined,
        address: {
          '@type': 'PostalAddress',
          streetAddress: data.address || data.locality || undefined,
          addressLocality: data.city,
          addressRegion: data.state,
          postalCode: data.pincode || undefined,
          addressCountry: data.country || 'IN',
        },
        ...(data.latitude && data.longitude
          ? {
              geo: {
                '@type': 'GeoCoordinates',
                latitude: data.latitude,
                longitude: data.longitude,
              },
            }
          : {}),
        ...(hasRating
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(data.rating).toFixed(1),
                reviewCount: Number(data.reviews_count),
              },
            }
          : {}),
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
    ],
  };
}

export async function fetchListingInitialData(
  mode: 'colleges' | 'boarding_school',
  filters: Record<string, string | undefined> = {}
) {
  const endpoint = mode === 'boarding_school' ? '/api/boarding-schools/' : '/api/colleges/';
  const facetEp = mode === 'boarding_school' ? '/api/boarding-schools/facets/' : '/api/colleges/facets/';
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v && !(mode === 'boarding_school' && k === 'section')) {
      params.set(k, v);
    }
  }
  if (!params.get('page')) params.set('page', '1');

  const facetParams = new URLSearchParams();
  if (mode !== 'boarding_school' && filters.section) facetParams.set('section', filters.section);
  if (filters.state) facetParams.set('state', filters.state);

  try {
    const [listRes, facetRes] = await Promise.allSettled([
      fetch(`${API_ORIGIN}${endpoint}?${params.toString()}`, { cache: 'no-store' }),
      fetch(`${API_ORIGIN}${facetEp}?${facetParams.toString()}`, { cache: 'no-store' }),
    ]);
    const listJson = listRes.status === 'fulfilled' && listRes.value.ok ? await listRes.value.json() : null;
    const facetJson = facetRes.status === 'fulfilled' && facetRes.value.ok ? await facetRes.value.json() : {};
    const items = listJson?.results || (Array.isArray(listJson) ? listJson : []);
    const count = listJson?.count ?? (Array.isArray(items) ? items.length : 0);
    return { items: Array.isArray(items) ? items : [], count, facets: facetJson || {} };
  } catch {
    return { items: [], count: 0, facets: {} };
  }
}

export function buildListingJsonLd({
  mode,
  items,
  breadcrumbs,
  canonicalUrl,
  title,
}: {
  mode: 'colleges' | 'boarding_school';
  items: any[];
  breadcrumbs: { name: string; item: string }[];
  canonicalUrl: string;
  title: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.name,
          item: b.item,
        })),
      },
      {
        '@type': 'ItemList',
        name: title,
        url: canonicalUrl,
        numberOfItems: items.length,
        itemListElement: items.slice(0, 20).map((it, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: it.name,
          url: `${SITE_URL}/${mode === 'boarding_school' ? 'boarding-school' : 'college'}/${it.slug}`,
        })),
      },
    ],
  };
}
