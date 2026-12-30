import { cache } from 'react';
import type { Metadata } from 'next';
import bundledSeoPages from '@/data/seo_pages_867.json';
import { getCollegeBaseRoute, getInstitutionProfilePath } from '@/lib/institutionUrl';

export const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN ||
  (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://127.0.0.1:8002');
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === 'production' ? 'https://www.admissionquest.com' : 'http://127.0.0.1:3002');

const PROFILE_TABS = ['overview', 'courses', 'fees', 'admission', 'cutoffs', 'placements', 'rankings', 'scholarships', 'reviews', 'campus'] as const;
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

type BundledSeoEntry = {
  page_key: string;
  url_path: string;
  live_href?: string;
  status?: string;
  city?: string;
  state?: string;
  institution_type?: string;
  h1?: string;
  seo_title?: string;
  seo_description?: string;
  focus_keyword?: string;
  full_meta_keywords?: string;
  canonical_url?: string;
  meta_robots?: string;
};

const BUNDLED_BY_SLUG = new Map<string, BundledSeoEntry>();
const BUNDLED_BY_LOC = new Map<string, BundledSeoEntry>();

for (const entry of bundledSeoPages as BundledSeoEntry[]) {
  const pk = (entry.page_key || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  const up = (entry.url_path || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (pk) BUNDLED_BY_SLUG.set(pk, entry);
  if (up) BUNDLED_BY_SLUG.set(up, entry);

  const inst = (entry.institution_type || '').trim().toLowerCase();
  const st = (entry.state || '').trim().toLowerCase();
  const ct = (entry.city || '').trim().toLowerCase();
  if (inst && ct) {
    BUNDLED_BY_LOC.set(`${inst}|city|${ct}`, entry);
    if (st) BUNDLED_BY_LOC.set(`${inst}|${st}|${ct}`, entry);
  } else if (inst && st) {
    BUNDLED_BY_LOC.set(`${inst}|state|${st}`, entry);
  }
}

export const BUNDLED_CORE_SEO: Record<string, BundledSeoEntry> = {
  home: {
    page_key: 'home',
    url_path: '',
    h1: 'Find the Right Boarding School & College in India',
    seo_title: 'Find Top Boarding Schools & Colleges in India | AdmissionQuest.com',
    seo_description:
      'Simplify your search with AdmissionQuest.com. Explore top boarding schools, engineering colleges, and management institutes in India. View fees, and academics, and apply online today.',
    focus_keyword:
      'AdmissionQuest.com, Admission Quest, boarding schools India, engineering colleges India, management colleges India, admissions India, online application India, best colleges India',
    canonical_url: 'https://www.admissionquest.com/',
    meta_robots: 'index, follow',
  },
  engineering: {
    page_key: 'engineering',
    url_path: 'engineering-colleges',
    h1: 'Best Engineering Colleges in India',
    seo_title: 'Build Your Engineering Dreams: AdmissionQuest.com',
    seo_description:
      "Ready to build the future? AdmissionQuest.com connects you with India's best engineering colleges, top entrance exams, verified fees, placements, and admission details.",
    focus_keyword:
      'engineering colleges India, engineering entrance exams, best engineering colleges, B.Tech admissions India, JEE Main colleges, AdmissionQuest.com',
    canonical_url: 'https://www.admissionquest.com/engineering-colleges',
    meta_robots: 'index, follow',
  },
  management: {
    page_key: 'management',
    url_path: 'management-colleges',
    h1: 'Best Management & MBA Colleges in India',
    seo_title: 'Chart Your Management Course: AdmissionQuest.com',
    seo_description:
      "Stop overthinking your MBA. AdmissionQuest.com connects you with India's best management colleges, MBA/PGDM programs, fees, placements, and CAT/MAT/XAT cutoffs.",
    focus_keyword:
      'management colleges India, MBA programs India, PGDM colleges India, business administration India, CAT colleges, AdmissionQuest.com',
    canonical_url: 'https://www.admissionquest.com/management-colleges',
    meta_robots: 'index, follow',
  },
  boarding_school: {
    page_key: 'boarding_school',
    url_path: 'boarding-schools',
    h1: 'Best Boarding Schools in India',
    seo_title: 'Boarding School Matchmaking That Actually Feels Right | AdmissionQuest.com',
    seo_description:
      'Choosing a boarding school is a big decision. AdmissionQuest.com helps parents compare CBSE, ICSE, IB & IGCSE residential schools in India with verified fees, hostel life, and admissions.',
    focus_keyword:
      'AdmissionQuest.com boarding schools, boarding schools in India, CBSE boarding schools, ICSE boarding schools, IB boarding schools, residential schools India',
    canonical_url: 'https://www.admissionquest.com/boarding-schools',
    meta_robots: 'index, follow',
  },
  colleges: {
    page_key: 'colleges',
    url_path: 'colleges',
    h1: 'Explore Best Colleges & Institutes in India',
    seo_title: 'Top Engineering & Management Colleges in India | AdmissionQuest.com',
    seo_description:
      'Browse and filter verified engineering colleges, MBA/PGDM institutes, and residential boarding schools across India by state, city, fees, and entrance exams.',
    focus_keyword:
      'colleges in India, engineering colleges, management colleges, MBA colleges, B.Tech colleges, AdmissionQuest.com',
    canonical_url: 'https://www.admissionquest.com/colleges',
    meta_robots: 'index, follow',
  },
  about: {
    page_key: 'about',
    url_path: 'about',
    h1: 'About AdmissionQuest.com',
    seo_title: 'About AdmissionQuest.com | Your Trusted Partner for School and College Admissions',
    seo_description:
      'Discover how AdmissionQuest.com simplifies your search for top boarding schools, engineering, and management colleges in India. Get expert guidance and apply today.',
    focus_keyword:
      'AdmissionQuest.com, Admission Quest, educational admissions India, boarding schools India, engineering colleges India, management institutes India, student guidance India',
    canonical_url: 'https://www.admissionquest.com/about',
    meta_robots: 'index, follow',
  },
};

export function sanitizeSeoRecord<T extends Record<string, any> | null | undefined>(rec: T): T {
  if (!rec || typeof rec !== 'object') return rec;
  const loc = String(rec.city || rec.state || '').trim() || 'India';
  const copy: Record<string, any> = { ...rec };
  for (const k of ['seo_title', 'seo_description', 'focus_keyword', 'full_meta_keywords', 'intro_paragraph']) {
    if (typeof copy[k] === 'string' && copy[k].includes('name_of_state')) {
      copy[k] = copy[k].replace(/name_of_state/g, loc);
    }
  }
  if (typeof copy.h1 === 'string' && copy.h1.trim().toLowerCase().includes('thank you')) {
    copy.h1 = '';
  }
  return copy as T;
}

export function findBundledSEOBySlug(slug: string): BundledSeoEntry | null {
  const clean = decodeURIComponent(slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  return clean ? BUNDLED_BY_SLUG.get(clean) || null : null;
}

export function findBundledLocationSEO({
  mode,
  section,
  state,
  city,
}: {
  mode: 'colleges' | 'boarding_school';
  section?: string;
  state?: string;
  city?: string;
}): BundledSeoEntry | null {
  const inst =
    mode === 'boarding_school'
      ? 'boarding_school'
      : section === 'management'
        ? 'management'
        : section === 'engineering'
          ? 'engineering'
          : '';
  const normLoc = (s?: string) => {
    const raw = (s || '').trim().toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
    if (raw === 'delhi') return 'delhi ncr';
    return raw;
  };
  const st = normLoc(state);
  const ct = normLoc(city);
  const typesToCheck = inst ? [inst] : ['engineering', 'management'];

  for (const t of typesToCheck) {
    if (ct && st) {
      const m = BUNDLED_BY_LOC.get(`${t}|${st}|${ct}`);
      if (m) return m;
    }
    if (ct) {
      const m = BUNDLED_BY_LOC.get(`${t}|city|${ct}`);
      if (m) return m;
      if (ct === 'delhi ncr') {
        const m2 = BUNDLED_BY_LOC.get(`${t}|city|new delhi`) || BUNDLED_BY_LOC.get(`${t}|city|delhi`);
        if (m2) return m2;
      }
    }
    if (st) {
      const m = BUNDLED_BY_LOC.get(`${t}|state|${st}`);
      if (m) return m;
      if (st === 'delhi ncr') {
        const m2 = BUNDLED_BY_LOC.get(`${t}|state|new delhi`);
        if (m2) return m2;
      }
    }
  }
  return null;
}

export function getLocationHref({
  mode = 'colleges',
  section = '',
  state = '',
  city = '',
}: {
  mode?: 'colleges' | 'boarding_school';
  section?: string;
  state?: string;
  city?: string;
}): string {
  const match = findBundledLocationSEO({ mode, section, state, city });
  if (match?.url_path) return `/${match.url_path}`;
  const slug = toLocationSlug(city || state);
  if (!slug) {
    if (mode === 'boarding_school') return '/boarding-schools';
    if (section === 'engineering') return '/engineering-colleges';
    if (section === 'management') return '/management-colleges';
    return '/colleges';
  }
  if (city) {
    if (mode === 'boarding_school') return `/boarding-school-in-${slug}`;
    if (section === 'management') return `/management-college-in-${slug}`;
    if (section === 'engineering') return `/engineering-college-in-${slug}`;
    return `/city/${slug}`;
  }
  if (mode === 'boarding_school') return `/boarding-school-available-in-${slug}`;
  if (section === 'management') return `/management-college-available-in-${slug}`;
  if (section === 'engineering') return `/engineering-college-available-in-${slug}`;
  return `/colleges?state=${encodeURIComponent(state || slug)}`;
}

export const fetchListingSEO = cache(async function fetchListingSEO(pageKey: string) {
  try {
    const res = await fetch(`${API_ORIGIN}/api/sections/seo-pages/?page_key=${encodeURIComponent(pageKey)}`, {
      next: { revalidate: 60 },
    });
    if (res.ok) {
      const data = await res.json();
      const list = data?.results || data;
      if (Array.isArray(list) && list.length > 0) return sanitizeSeoRecord(list[0]);
    }
  } catch {
    // Fall back to bundled 867 SEO dataset
  }
  return findBundledSEOBySlug(pageKey) || BUNDLED_CORE_SEO[pageKey] || null;
});

function toLocationSlug(val?: string): string {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function fetchVendorSearchSEO(search: string) {
  const clean = String(search || '').trim();
  if (!clean) return null;
  try {
    const res = await fetch(`${API_ORIGIN}/api/sections/resolve-vendor-seo/?search=${encodeURIComponent(clean)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.found && data?.page ? data.page : null;
  } catch {
    return null;
  }
}

export async function fetchLocationListingSEO({
  mode,
  section,
  state,
  city,
  search,
}: {
  mode: 'colleges' | 'boarding_school';
  section?: string;
  state?: string;
  city?: string;
  search?: string;
}) {
  if (search && search.trim()) {
    const vendorSeo = await fetchVendorSearchSEO(search);
    if (vendorSeo) return vendorSeo;
  }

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

  const bundledLoc = findBundledLocationSEO({ mode, section, state, city });
  if (bundledLoc) return bundledLoc;

  return fetchListingSEO(defaultKey);
}

export const fetchInstitutionSEO = cache(async function fetchInstitutionSEO(
  kind: 'college' | 'boarding_school',
  slug: string,
) {
  try {
    const ep = kind === 'boarding_school' ? `/api/boarding-schools/${slug}/` : `/api/colleges/${slug}/`;
    const res = await fetch(`${API_ORIGIN}${ep}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
});

export function buildListingSEO({
  mode,
  section,
  state,
  city,
  degree,
  search,
  count = 0,
  seoOverride,
}: {
  mode: 'colleges' | 'boarding_school';
  section?: string;
  state?: string;
  city?: string;
  degree?: string;
  search?: string;
  count?: number;
  seoOverride?: { seo_title?: string; seo_description?: string; city?: string; state?: string; search_key?: string } | null;
}) {
  const cleanSearch = String(search || '').trim();
  if (cleanSearch) {
    if (seoOverride?.seo_title && seoOverride?.search_key && seoOverride.search_key.toLowerCase() === cleanSearch.toLowerCase()) {
      return {
        title: seoOverride.seo_title,
        description:
          seoOverride.seo_description ||
          'Explore verified colleges and boarding schools in India on AdmissionQuest.',
      };
    }
    const formattedSearch = cleanSearch
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    const kindLabel =
      mode === 'boarding_school'
        ? 'Boarding Schools'
        : section === 'engineering'
          ? 'Engineering Colleges'
          : section === 'management'
            ? 'Management Colleges'
            : 'Colleges';
    return {
      title: `${formattedSearch} — ${kindLabel} in India 2027-28 | AdmissionQuest`,
      description: `Explore ${formattedSearch} on AdmissionQuest. Compare verified fees, facilities, academics, admission dates, reviews, and apply online for 2027-28.`,
    };
  }

  const effectiveSeo =
    seoOverride ||
    (!degree ? findBundledLocationSEO({ mode, section, state, city }) : null) ||
    (!state && !city && !degree
      ? BUNDLED_CORE_SEO[mode === 'boarding_school' ? 'boarding_school' : section || 'colleges'] || null
      : null);

  if (effectiveSeo?.seo_title && !degree) {
    return {
      title: effectiveSeo.seo_title,
      description:
        effectiveSeo.seo_description ||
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
      title: `Best Boarding Schools in ${loc} for 2027-28 Session | AdmissionQuest`,
      description: `Find Complete list of Best Boarding Schools in ${loc}. Get detailed info on Boarding Admissions, Annual Fees, Address, Contact No., Latest News and Admission Updates for 2027 - 2028.`,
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
  const cityState = [data.city, data.state].filter(Boolean).join(', ');
  const defaultTitle =
    kind === 'boarding_school'
      ? `${data.name}${pop}, ${cityState || 'India'}: Fees 2026, Boards & Admissions`
      : `${data.name}${pop}, ${cityState || 'India'}: Fees 2026, Courses, Cutoffs & Placements`;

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

export function buildInstitutionJsonLd(kind: 'college' | 'boarding_school', data: any, slug: string, routeBase?: string) {
  if (!data) return null;
  const sameAs = [
    data.website,
    ...(data.social_links || []).map((s: any) => s.url).filter(Boolean),
  ].filter(Boolean);
  const collegePrefix = routeBase || getCollegeBaseRoute(data.sections);
  const profileUrl = `${SITE_URL}${kind === 'boarding_school' ? `/boarding-school/${slug}` : `${collegePrefix}/${slug}`}`;
  const isMgmt = collegePrefix === '/management-college';
  const parentName = kind === 'boarding_school' ? 'Boarding Schools' : isMgmt ? 'Management Colleges' : 'Engineering Colleges';
  const parentUrl = `${SITE_URL}/${kind === 'boarding_school' ? 'boarding-schools' : isMgmt ? 'management-colleges' : 'engineering-colleges'}`;
  const hasRating = Number(data.rating) > 0;
  const reviewCountVal = Math.max(1, Number(data.reviews_count || 0));
  const reviewsArr = Array.isArray(data.reviews_list)
    ? data.reviews_list
        .filter((rv: any) => rv && (rv.text || rv.review || rv.title))
        .slice(0, 5)
        .map((rv: any) => ({
          '@type': 'Review',
          author: { '@type': 'Person', name: rv.author || 'Verified Student / Parent' },
          reviewRating: {
            '@type': 'Rating',
            ratingValue: String(Number(rv.rating || data.rating || 4.5).toFixed(1)),
            bestRating: '5',
            worstRating: '1',
          },
          reviewBody: String(rv.text || rv.review || rv.title || '').slice(0, 500),
        }))
    : [];

  const faqsArr = Array.isArray(data.faqs)
    ? data.faqs
        .filter((f: any) => f && (f.question || f.q) && (f.answer || f.a))
        .slice(0, 15)
        .map((f: any) => ({
          '@type': 'Question',
          name: String(f.question || f.q).trim(),
          acceptedAnswer: {
            '@type': 'Answer',
            text: String(f.answer || f.a).trim(),
          },
        }))
    : [];

  const absMedia = (u?: string | null) => {
    if (!u) return undefined;
    if (u.startsWith('http://') || u.startsWith('https://')) return u;
    return `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`;
  };

  const courseNames =
    kind !== 'boarding_school' && Array.isArray(data.courses)
      ? data.courses.map((c: any) => c?.name || c?.degree).filter(Boolean).slice(0, 10)
      : Array.isArray(data.boards)
        ? data.boards.filter(Boolean).slice(0, 10)
        : [];
  const listEntries =
    courseNames.length > 0
      ? courseNames
      : [kind === 'boarding_school' ? `${data.name} Admissions & Fees` : `${data.name} Programs & Fees`];

  const minFee =
    Number(data.annual_fee_min_inr) ||
    Number(data.fees?.[0]?.annual_fee_min_inr) ||
    Number(data.fees?.[0]?.total_fee_min_inr) ||
    0;

  const graph: any[] = [
    {
      '@type': 'WebPage',
      name: `${data.name} — Fees, Admissions, Courses & Reviews`,
      description: data.short_description || data.description?.slice(0, 160) || `${data.name} in ${data.city}, ${data.state}`,
      url: profileUrl,
    },
    {
      '@type': 'Offer',
      name: `${data.name} — Admissions & Fee Structure`,
      url: profileUrl,
      price: String(minFee),
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      category: kind === 'boarding_school' ? 'Boarding School Admission' : 'College Admission',
    },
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
      legalName: data.name,
      alternateName: data.popular_name || undefined,
      ...(data.established_year ? { foundingDate: String(data.established_year) } : {}),
      url: profileUrl,
      logo: {
        '@type': 'ImageObject',
        url: absMedia(data.logo || data.logo_url) || `${SITE_URL}/logo.png`,
        width: 512,
        height: 512,
      },
      image: absMedia(data.cover_image || data.cover_image_url || data.logo || data.logo_url) || `${SITE_URL}/logo.png`,
      description:
        (data.description || data.short_description || '').trim() ||
        `${data.name} in ${[data.city, data.state].filter(Boolean).join(', ') || 'India'} — verified fees, admissions, courses, and campus details on AdmissionQuest.`,
      telephone: data.phone || '+91 98100 22001',
      email: data.email || 'admissions@admissionquest.com',
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: data.phone || '+91 98100 22001',
        email: data.email || 'admissions@admissionquest.com',
        contactType: 'admissions',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: data.address || data.locality || data.city || 'India',
        addressLocality: data.city || 'India',
        addressRegion: data.state || 'India',
        postalCode: data.pincode || String(data.address || '').match(/\b([1-9][0-9]{5})\b/)?.[1] || undefined,
        addressCountry: !data.country || data.country.toLowerCase() === 'india' ? 'IN' : data.country,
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
              reviewCount: reviewCountVal,
              bestRating: '5',
              worstRating: '1',
            },
          }
        : {}),
      ...(reviewsArr.length > 0 ? { review: reviewsArr } : {}),
      sameAs: sameAs.length > 0 ? sameAs : [profileUrl],
    },
    {
      '@type': 'ItemList',
      name: `${data.name} — Courses & Highlights`,
      url: profileUrl,
      itemListOrder: 'https://schema.org/ItemListOrderDescending',
      numberOfItems: listEntries.length,
      itemListElement: listEntries.map((entry: string, idx: number) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: String(entry),
        url: `${profileUrl}#highlight-${idx + 1}`,
      })),
    },
    {
      '@type': 'Place',
      name: `${data.name} Campus`,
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
    },
  ];

  if (faqsArr.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqsArr,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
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
      fetch(`${API_ORIGIN}${endpoint}?${params.toString()}`, { next: { revalidate: 60 } }),
      fetch(`${API_ORIGIN}${facetEp}?${facetParams.toString()}`, { next: { revalidate: 60 } }),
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

export function buildFaqJsonLd(faqs: { question?: string; q?: string; answer?: string; a?: string }[] = []) {
  const mainEntity = faqs
    .filter((f) => f && (f.question || f.q) && (f.answer || f.a))
    .slice(0, 20)
    .map((f) => ({
      '@type': 'Question',
      name: String(f.question || f.q).trim(),
      acceptedAnswer: {
        '@type': 'Answer',
        text: String(f.answer || f.a).trim(),
      },
    }));
  if (mainEntity.length === 0) return null;
  return {
    '@type': 'FAQPage',
    mainEntity,
  };
}

export function buildOrganizationAndWebsiteJsonLd({
  faqs = [],
  phone = '+91 98100 22001',
  email = 'admissions@admissionquest.com',
}: {
  faqs?: { question?: string; q?: string; answer?: string; a?: string }[];
  phone?: string;
  email?: string;
} = {}) {
  const graph: any[] = [
    {
      '@type': ['Organization', 'EducationalOrganization', 'LocalBusiness'],
      '@id': `${SITE_URL}/#organization`,
      name: 'AdmissionQuest',
      legalName: 'AdmissionQuest',
      alternateName: 'AdmissionQuest.com',
      foundingDate: '2024',
      sameAs: [`${SITE_URL}/`],
      numberOfEmployees: { '@type': 'QuantitativeValue', value: 25 },
      description:
        'India’s verified education discovery and admissions guidance platform for Boarding Schools, Engineering Colleges, and Management Institutes.',
      url: `${SITE_URL}/`,
      image: `${SITE_URL}/logo.png`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
        width: 512,
        height: 512,
      },
      telephone: phone,
      priceRange: '₹₹',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'AdmissionQuest Education Advisory Desk',
        addressLocality: 'New Delhi',
        addressRegion: 'Delhi',
        postalCode: '110001',
        addressCountry: 'IN',
      },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: phone,
        email,
        contactType: 'admissions support',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'AdmissionQuest',
      url: `${SITE_URL}/`,
      publisher: { '@id': `${SITE_URL}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/colleges?search={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_URL}/`,
        },
      ],
    },
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/#webpage`,
      name: 'AdmissionQuest — Boarding Schools, Engineering & Management Colleges in India',
      url: `${SITE_URL}/`,
      isPartOf: { '@id': `${SITE_URL}/#website` },
    },
    {
      '@type': 'Offer',
      name: 'Free 1-on-1 Admissions Counselling',
      url: `${SITE_URL}/counselling`,
      price: '0',
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    },
    {
      '@type': 'Place',
      name: 'India',
      address: { '@type': 'PostalAddress', addressCountry: 'IN' },
    },
    {
      '@type': 'ItemList',
      name: 'Explore Categories on AdmissionQuest',
      numberOfItems: 3,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Boarding Schools in India', url: `${SITE_URL}/boarding-schools` },
        { '@type': 'ListItem', position: 2, name: 'Engineering Colleges in India', url: `${SITE_URL}/engineering-colleges` },
        { '@type': 'ListItem', position: 3, name: 'Management Colleges in India', url: `${SITE_URL}/management-colleges` },
      ],
    },
  ];

  const faqNode = buildFaqJsonLd(faqs);
  if (faqNode) graph.push(faqNode);

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildAffiliatedJsonLd({
  boardLabel,
  scope,
  canonicalUrl,
  items,
}: {
  boardLabel: string;
  scope: 'state' | 'city';
  canonicalUrl: string;
  items: { name: string; slug: string }[];
}) {
  const scopeTitle = scope === 'state' ? 'State Wise' : 'City Wise';
  const title = `${scopeTitle} ${boardLabel} Boarding Schools in India`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Boarding Schools', item: `${SITE_URL}/boarding-schools` },
          { '@type': 'ListItem', position: 3, name: title, item: canonicalUrl },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: title,
        url: canonicalUrl,
        isPartOf: { '@type': 'WebSite', name: 'AdmissionQuest', url: `${SITE_URL}/` },
      },
      {
        '@type': 'ItemList',
        name: title,
        url: canonicalUrl,
        numberOfItems: items.length,
        itemListElement: items.slice(0, 30).map((it, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${boardLabel} Boarding Schools in ${it.name}`,
          url: `${SITE_URL}/${scope === 'state' ? 'boarding-school-available-in' : 'boarding-school-in'}-${it.slug}`,
        })),
      },
    ],
  };
}

export function buildListingJsonLd({
  mode,
  items,
  breadcrumbs,
  canonicalUrl,
  title,
  description,
  faqs = [],
}: {
  mode: 'colleges' | 'boarding_school';
  items: any[];
  breadcrumbs: { name: string; item: string }[];
  canonicalUrl: string;
  title: string;
  description?: string;
  faqs?: { question?: string; q?: string; answer?: string; a?: string }[];
}) {
  const absMedia = (u?: string | null) => {
    if (!u) return undefined;
    if (u.startsWith('http://') || u.startsWith('https://')) return u;
    return `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`;
  };
  const itemType = mode === 'boarding_school' ? 'School' : 'CollegeOrUniversity';

  const graph: any[] = [
    {
      '@type': ['Organization', 'EducationalOrganization', 'LocalBusiness'],
      '@id': `${SITE_URL}/#organization`,
      name: 'AdmissionQuest',
      legalName: 'AdmissionQuest',
      alternateName: 'AdmissionQuest.com',
      foundingDate: '2024',
      sameAs: [`${SITE_URL}/`],
      numberOfEmployees: { '@type': 'QuantitativeValue', value: 25 },
      description: 'Verified directory of Engineering Colleges, Management B-Schools, and Residential Boarding Schools across India.',
      url: `${SITE_URL}/`,
      image: `${SITE_URL}/logo.png`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
        width: 512,
        height: 512,
      },
      telephone: '+91 98100 22001',
      email: 'admissions@admissionquest.com',
      priceRange: '₹₹',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'AdmissionQuest Education Advisory Desk',
        addressLocality: 'New Delhi',
        addressRegion: 'Delhi',
        postalCode: '110001',
        addressCountry: 'IN',
      },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+91 98100 22001',
        email: 'admissions@admissionquest.com',
        contactType: 'admissions support',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'AdmissionQuest',
      url: `${SITE_URL}/`,
      publisher: { '@id': `${SITE_URL}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/colleges?search={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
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
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      name: title,
      ...(description ? { description } : {}),
      url: canonicalUrl,
    },
    {
      '@type': 'Offer',
      name: `${title} — Free Shortlisting & Counselling`,
      url: `${SITE_URL}/counselling`,
      price: '0',
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    },
    {
      '@type': 'Place',
      name: title,
      address: { '@type': 'PostalAddress', addressCountry: 'IN' },
    },
    {
      '@type': 'Article',
      headline: title,
      ...(description ? { description } : {}),
      url: canonicalUrl,
      image: `${SITE_URL}/logo.png`,
      mainEntityOfPage: { '@type': 'WebPage', '@id': `${canonicalUrl}#webpage` },
      author: { '@type': 'Organization', name: 'AdmissionQuest Editorial', url: `${SITE_URL}/` },
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'ItemList',
      name: title,
      url: canonicalUrl,
      itemListOrder: 'https://schema.org/ItemListOrderDescending',
      numberOfItems: items.length,
      itemListElement: items.slice(0, 25).map((it, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: it.name,
        url: `${SITE_URL}${getInstitutionProfilePath({ kind: mode === 'boarding_school' ? 'boarding_school' : 'college', sections: it.sections, slug: it.slug })}`,
      })),
    },
  ];

  const faqNode = buildFaqJsonLd(faqs);
  if (faqNode) graph.push(faqNode);

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildSimplePageJsonLd({
  title,
  description,
  path,
  breadcrumbName,
  pageType = 'WebPage',
  items,
}: {
  title: string;
  description: string;
  path: string;
  breadcrumbName?: string;
  pageType?: 'WebPage' | 'AboutPage' | 'CollectionPage' | 'FAQPage' | 'ContactPage';
  items?: Array<{ name: string; url: string }>;
}) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const pageUrl = `${SITE_URL}${cleanPath === '/' ? '' : cleanPath}`;
  const orgId = `${SITE_URL}/#organization`;
  const siteId = `${SITE_URL}/#website`;

  const graph: Record<string, any>[] = [
    {
      '@type': ['Organization', 'EducationalOrganization', 'LocalBusiness'],
      '@id': orgId,
      name: 'AdmissionQuest',
      legalName: 'AdmissionQuest',
      alternateName: 'AdmissionQuest.com',
      foundingDate: '2024',
      sameAs: [`${SITE_URL}/`],
      numberOfEmployees: { '@type': 'QuantitativeValue', value: 25 },
      description: 'Verified directory of Engineering Colleges, Management B-Schools, and Residential Boarding Schools across India.',
      url: `${SITE_URL}/`,
      image: `${SITE_URL}/logo.png`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
        width: 512,
        height: 512,
      },
      telephone: '+91 98100 22001',
      email: 'admissions@admissionquest.com',
      priceRange: '₹₹',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'AdmissionQuest Education Advisory Desk',
        addressLocality: 'New Delhi',
        addressRegion: 'Delhi',
        postalCode: '110001',
        addressCountry: 'IN',
      },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+91 98100 22001',
        email: 'admissions@admissionquest.com',
        contactType: 'admissions support',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': siteId,
      name: 'AdmissionQuest',
      url: `${SITE_URL}/`,
      publisher: { '@id': orgId },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/colleges?search={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': pageType,
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: title,
      description,
      isPartOf: { '@id': siteId },
      about: { '@id': orgId },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: breadcrumbName || title, item: pageUrl },
      ],
    },
  ];

  if (Array.isArray(items) && items.length > 0) {
    graph.push({
      '@type': 'ItemList',
      name: title,
      numberOfItems: items.length,
      itemListElement: items.slice(0, 25).map((it, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: it.name,
        url: it.url.startsWith('http') ? it.url : `${SITE_URL}${it.url.startsWith('/') ? '' : '/'}${it.url}`,
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
