'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { getLocationHref } from '@/lib/seo';
import { api } from '@/lib/api';

interface SiteFooterProps {
  siteConfig?: {
    logo_url?: string;
    logo_name?: string;
    footer_desc?: string;
    footer_copyright?: string;
    social_facebook?: string;
    social_instagram?: string;
    social_linkedin?: string;
    social_youtube?: string;
    social_twitter?: string;
    social_whatsapp?: string;
    support_email?: string;
    support_phone?: string;
    office_address_1?: string;
    office_address_2?: string;
    office_address_icon_url?: string;
    footer_cities_sub?: string;
    footer_searches_heading?: string;
    footer_searches_sub?: string;
    theme?: {
      footerBg?: string;
      footerText?: string;
    };
  };
  places?: {
    cities?: Array<{ city: string; state?: string; total?: number }>;
    states?: Array<{ state: string; total?: number }>;
    cities_by_section?: Record<string, Array<{ city: string; state?: string; total?: number }>>;
    states_by_section?: Record<string, Array<{ state: string; total?: number }>>;
  };
  popularCourses?: Array<{ degree: string; stream?: string; total?: number }>;
}

const ThinArrow: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const DIRECTORY_ACCORDIONS = [
  {
    id: 'mgmt',
    title: 'Management Colleges (MBA / PGDM)',
    sub: 'Explore top B-Schools by city, state, UG/PG programs',
    links: [
      { label: 'All Management Colleges', href: '/management-colleges' },
      { label: 'MBA Programmes', href: '/mba-colleges' },
      { label: 'PGDM Institutes', href: '/pgdm-colleges' },
      { label: 'BBA Colleges', href: '/bba-colleges' },
      { label: 'Management in Maharashtra', href: '/management-colleges-in-maharashtra' },
      { label: 'Management in Karnataka', href: '/management-colleges-in-karnataka' },
    ],
  },
  {
    id: 'eng',
    title: 'Engineering Colleges (B.Tech / M.Tech)',
    sub: 'Browse IITs, NITs, and autonomous tech institutes',
    links: [
      { label: 'All Engineering Colleges', href: '/engineering-colleges' },
      { label: 'B.Tech Colleges', href: '/btech-colleges' },
      { label: 'M.Tech Programmes', href: '/mtech-colleges' },
      { label: 'Engineering in Maharashtra', href: '/engineering-colleges-in-maharashtra' },
      { label: 'Engineering in Karnataka', href: '/engineering-colleges-in-karnataka' },
      { label: 'Engineering in Tamil Nadu', href: '/engineering-colleges-in-tamil-nadu' },
    ],
  },
  {
    id: 'bs',
    title: 'Boarding Schools In India',
    sub: 'Residential CBSE, ICSE, IB & Cambridge campuses',
    links: [
      { label: 'All Boarding Schools', href: '/boarding-schools' },
      { label: 'CBSE Boarding Schools', href: '/cbse-boarding-schools' },
      { label: 'ICSE Boarding Schools', href: '/icse-boarding-schools' },
      { label: 'IB Boarding Schools', href: '/ib-boarding-schools' },
      { label: 'IGCSE Boarding Schools', href: '/igcse-boarding-schools' },
      { label: 'Boarding in Uttarakhand', href: '/boarding-schools-in-uttarakhand' },
    ],
  },
  {
    id: 'exams',
    title: 'Entrance Exams Directory',
    sub: 'CAT, JEE Main, MHT-CET, AISSEE, RIMC & cutoff guides',
    links: [
      { label: 'All Upcoming Entrance Exams', href: '/exams' },
      { label: 'All College Scholarships', href: '/scholarships' },
      { label: 'JEE Main Accepting Colleges', href: '/jee-main-colleges' },
      { label: 'CAT Accepting Colleges', href: '/cat-colleges' },
      { label: 'MHT-CET Accepting Colleges', href: '/mht-cet-colleges' },
      { label: 'Free Counselling', href: '/counselling' },
      { label: 'Pay Online', href: '/pay' },
    ],
  },
] as const;

const FOOTER_COLUMNS = [
  {
    title: 'Explore Boarding Schools By',
    links: [
      { label: 'State Wise CBSE Boarding Schools', href: '/affiliated/cbse/state' },
      { label: 'City Wise CBSE Boarding Schools', href: '/affiliated/cbse/city' },
      { label: 'State Wise IB Boarding Schools', href: '/affiliated/ib/state' },
      { label: 'City Wise IB Boarding Schools', href: '/affiliated/ib/city' },
      { label: 'State Wise ICSE Boarding Schools', href: '/affiliated/icse/state' },
      { label: 'City Wise ICSE Boarding Schools', href: '/affiliated/icse/city' },
      { label: 'State Wise IGCSE Boarding Schools', href: '/affiliated/igcse/state' },
      { label: 'City Wise IGCSE Boarding Schools', href: '/affiliated/igcse/city' },
      { label: 'State Wise State Board Schools', href: '/affiliated/state/state' },
      { label: 'City Wise State Board Schools', href: '/affiliated/state/city' },
    ],
  },
  {
    title: 'Boarding Schools',
    links: [
      { label: 'All Boarding Schools', href: '/boarding-schools' },
      { label: 'Dehradun Boarding Schools', href: '/boarding-schools-in-dehradun' },
      { label: 'Mussoorie Boarding Schools', href: '/boarding-schools-in-mussoorie' },
      { label: 'Ooty Boarding Schools', href: '/boarding-schools-in-ooty' },
      { label: 'Panchgani Boarding Schools', href: '/boarding-schools-in-panchgani' },
      { label: 'Shimla Boarding Schools', href: '/boarding-schools-in-shimla' },
      { label: 'Bangalore Boarding Schools', href: '/boarding-schools-in-bangalore' },
      { label: 'Nainital Boarding Schools', href: '/boarding-schools-in-nainital' },
      { label: 'Ajmer Boarding Schools', href: '/boarding-schools-in-ajmer' },
      { label: 'Jaipur Boarding Schools', href: '/boarding-schools-in-jaipur' },
      { label: 'Pune Boarding Schools', href: '/boarding-schools-in-pune' },
      { label: 'Mumbai Boarding Schools', href: '/boarding-schools-in-mumbai' },
    ],
  },
  {
    title: 'Management MBA',
    links: [
      { label: 'All Management Colleges', href: '/management-colleges' },
      { label: 'Top Boarding Schools', href: '/top-schools' },
      { label: 'MBA Colleges in India', href: '/mba-colleges' },
      { label: 'PGDM Colleges in India', href: '/pgdm-colleges' },
      { label: 'BBA Colleges in India', href: '/bba-colleges' },
      { label: 'Management Colleges in Pune', href: '/management-college-in-pune' },
      { label: 'Management Colleges in Mumbai', href: '/management-college-in-mumbai' },
      { label: 'Management Colleges in Delhi', href: '/management-college-available-in-delhi' },
      { label: 'Management Colleges in Bengaluru', href: '/management-college-in-bengaluru' },
      { label: 'Management Colleges in Hyderabad', href: '/management-college-in-hyderabad' },
      { label: 'Management Colleges in Chennai', href: '/management-college-in-chennai' },
      { label: 'Management Colleges in Kolkata', href: '/management-college-in-kolkata' },
    ],
  },
  {
    title: 'Engineering Colleges',
    links: [
      { label: 'Maharashtra (MHT-CET)', href: '/engineering-college-available-in-maharashtra' },
      { label: 'Karnataka (KEA)', href: '/engineering-college-available-in-karnataka' },
      { label: 'Delhi (JAC)', href: '/engineering-college-available-in-delhi' },
      { label: 'Tamil Nadu (TNEA)', href: '/engineering-college-available-in-tamil-nadu' },
      { label: 'Uttar Pradesh (UPTAC)', href: '/engineering-college-available-in-uttar-pradesh' },
      { label: 'Telangana (TS-EAMCET)', href: '/engineering-college-available-in-telangana' },
      { label: 'West Bengal (WBJEE)', href: '/engineering-college-available-in-west-bengal' },
      { label: 'Uttarakhand (UTU)', href: '/engineering-college-available-in-uttarakhand' },
      { label: 'Rajasthan (REAP)', href: '/engineering-college-available-in-rajasthan' },
      { label: 'Gujarat (ACPC)', href: '/engineering-college-available-in-gujarat' },
      { label: 'Madhya Pradesh (DTE)', href: '/engineering-college-available-in-madhya-pradesh' },
      { label: 'Haryana (HSTES)', href: '/engineering-college-available-in-haryana' },
    ],
  },
  {
    title: 'Student Tools',
    links: [
      { label: 'All Engineering Colleges', href: '/engineering-colleges' },
      { label: 'B.Tech Colleges in India', href: '/btech-colleges' },
      { label: 'M.Tech Colleges in India', href: '/mtech-colleges' },
      { label: 'Upcoming Entrance Exams', href: '/exams' },
      { label: 'Compare Institutions', href: '/compare' },
      { label: 'All Boarding Schools', href: '/boarding-schools' },
      { label: 'Scholarship Finder', href: '/scholarships' },
      { label: 'Education Blogs & Articles', href: '/blogs' },
      { label: 'Admissions Guides', href: '/guides' },
      { label: 'Free Counselling', href: '/counselling' },
      { label: 'Pay Online', href: '/pay' },
    ],
  },
  {
    title: 'Company & Ethics',
    links: [
      { label: 'About AdmissionQuest', href: '/about' },
      { label: 'Careers & Mentors', href: '/careers' },
      { label: 'Press & Media Coverage', href: '/blogs' },
      { label: 'List Your Institute', href: '/institution/register' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Refund Policy', href: '/refund' },
      { label: 'Student Grievance Cell', href: '/faq' },
      { label: 'Editorial Board Connect', href: '/counselling' },
    ],
  },
] as const;

type CityTabKey = 'management' | 'engineering' | 'boarding_school';
type SearchTabKey = 'courses' | 'management' | 'engineering' | 'boarding';

const CITY_TABS: Array<{ key: CityTabKey; label: string; color: string; heading: string; sub: string }> = [
  {
    key: 'management',
    label: 'Management',
    color: '#1e3a8a',
    heading: 'Popular Management College Cities',
    sub: 'Explore verified MBA, PGDM & BBA colleges across top Indian education hubs.',
  },
  {
    key: 'engineering',
    label: 'Engineering',
    color: '#115e59',
    heading: 'Popular Engineering College Cities',
    sub: 'Compare B.Tech, B.E. & diploma colleges by city, cutoffs and fees.',
  },
  {
    key: 'boarding_school',
    label: 'Boarding Schools',
    color: '#3730a3',
    heading: 'Popular Boarding School Cities',
    sub: 'Discover verified residential schools across India by city and board.',
  },
];

const SEARCH_TABS: Array<{ key: SearchTabKey; badge: string; label: string; color: string }> = [
  { key: 'courses', badge: 'DEG', label: 'Popular Courses', color: '#1e3a8a' },
  { key: 'management', badge: 'MBA', label: 'Management Searches', color: '#115e59' },
  { key: 'engineering', badge: 'ENG', label: 'Engineering Searches', color: '#3730a3' },
  { key: 'boarding', badge: 'SCH', label: 'Boarding Searches', color: '#075985' },
];

const COURSE_SLUG_MAP: Record<string, string> = {
  mba: '/mba-colleges',
  pgdm: '/pgdm-colleges',
  bba: '/bba-colleges',
  bbm: '/bbm-colleges',
  'executive mba': '/executive-mba-colleges',
  'b.tech': '/btech-colleges',
  btech: '/btech-colleges',
  'b.e.': '/be-colleges',
  be: '/be-colleges',
  'm.tech': '/mtech-colleges',
  mtech: '/mtech-colleges',
  'm.e.': '/me-colleges',
  me: '/me-colleges',
  'm.eng': '/meng-colleges',
  meng: '/meng-colleges',
  'diploma in engineering': '/diploma-in-engineering-colleges',
  bca: '/bca-colleges',
  mca: '/mca-colleges',
};

function getCourseSlugHref(degree: string): string | null {
  const key = String(degree || '').trim().toLowerCase();
  return COURSE_SLUG_MAP[key] || null;
}

let cachedFooterPlacesPromise: Promise<{ places?: any; popularCourses?: any[] }> | null = null;

function fetchFooterMetaOnce() {
  if (!cachedFooterPlacesPromise) {
    cachedFooterPlacesPromise = api
      .get('/sections/homepage/')
      .then((res) => ({
        places: res.data?.places,
        popularCourses: Array.isArray(res.data?.popular_courses) ? res.data.popular_courses : [],
      }))
      .catch(() => ({}));
  }
  return cachedFooterPlacesPromise;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ siteConfig, places, popularCourses }) => {
  const [openDirId, setOpenDirId] = useState<string | null>(null);
  const [cityTab, setCityTab] = useState<CityTabKey>('management');
  const [citiesExpanded, setCitiesExpanded] = useState(false);
  const [searchTab, setSearchTab] = useState<SearchTabKey>('courses');
  const [searchesExpanded, setSearchesExpanded] = useState(false);
  const [fetchedPlaces, setFetchedPlaces] = useState<SiteFooterProps['places'] | undefined>(undefined);
  const [fetchedCourses, setFetchedCourses] = useState<SiteFooterProps['popularCourses'] | undefined>(undefined);

  useEffect(() => {
    if (places?.cities?.length && popularCourses?.length) return;
    let active = true;
    fetchFooterMetaOnce().then((meta) => {
      if (!active) return;
      if (!places?.cities?.length && meta.places) setFetchedPlaces(meta.places);
      if (!popularCourses?.length && meta.popularCourses?.length) setFetchedCourses(meta.popularCourses);
    });
    return () => {
      active = false;
    };
  }, [places, popularCourses]);

  const effectivePlaces = places?.cities?.length ? places : fetchedPlaces;
  const effectiveCourses = popularCourses?.length ? popularCourses : fetchedCourses;

  const logoUrl = siteConfig?.logo_url || '/logo.webp';
  const logoName = siteConfig?.logo_name || 'AdmissionQuest';
  const footerDesc =
    siteConfig?.footer_desc ||
    'Verified fees, cutoffs, placements, and admission guidance across Engineering Colleges, Management Colleges, and Boarding Schools in India.';
  const footerCopyright =
    siteConfig?.footer_copyright || `© ${new Date().getFullYear()} AdmissionQuest. All rights reserved.`;
  const supportEmail = siteConfig?.support_email || 'info@admissionquest.com';
  const supportPhone = siteConfig?.support_phone || '';
  const addr1 = siteConfig?.office_address_1 || 'AdmissionQuest Education Advisory';
  const addr2 = siteConfig?.office_address_2 || 'India — Pan-India Admissions Desk';

  const extractCities = (arr?: Array<{ city: string; total?: number }>) => {
    const raw = (arr || [])
      .filter((c) => String(c.city || '').trim() && (c.total === undefined || Number(c.total) > 0))
      .map((c) => String(c.city || '').trim());
    return Array.from(new Set(raw));
  };

  const extractStates = (arr?: Array<{ state: string; total?: number }>) => {
    const raw = (arr || [])
      .filter((s) => String(s.state || '').trim() && (s.total === undefined || Number(s.total) > 0))
      .map((s) => String(s.state || '').trim());
    return Array.from(new Set(raw));
  };

  const dbCitiesOverall = useMemo(() => extractCities(effectivePlaces?.cities), [effectivePlaces]);

  const dbCitiesForTab = useMemo(() => {
    const bySec = effectivePlaces?.cities_by_section?.[cityTab];
    if (Array.isArray(bySec)) return extractCities(bySec);
    return dbCitiesOverall;
  }, [effectivePlaces, cityTab, dbCitiesOverall]);

  const dbCourses = useMemo(() => {
    const raw = (effectiveCourses || [])
      .filter((c) => {
        const deg = String(c.degree || '').trim();
        return Boolean(deg && getCourseSlugHref(deg) && (c.total === undefined || Number(c.total) > 0));
      })
      .map((c) => String(c.degree || '').trim());
    return Array.from(new Set(raw));
  }, [effectiveCourses]);

  const activeCityTab = CITY_TABS.find((t) => t.key === cityTab) || CITY_TABS[0];

  const searchItems = useMemo(() => {
    const mgmtCities = extractCities(effectivePlaces?.cities_by_section?.management || effectivePlaces?.cities);
    const mgmtStates = extractStates(effectivePlaces?.states_by_section?.management || effectivePlaces?.states);
    const engCities = extractCities(effectivePlaces?.cities_by_section?.engineering || effectivePlaces?.cities);
    const engStates = extractStates(effectivePlaces?.states_by_section?.engineering || effectivePlaces?.states);
    const bsCities = extractCities(effectivePlaces?.cities_by_section?.boarding_school);
    const bsStates = extractStates(effectivePlaces?.states_by_section?.boarding_school);

    if (searchTab === 'courses') {
      const courseLinks = dbCourses
        .map((deg) => {
          const href = getCourseSlugHref(deg);
          return href ? { label: `${deg} Colleges in India`, href } : null;
        })
        .filter((x): x is { label: string; href: string } => Boolean(x));
      return [
        ...courseLinks,
        ...dbCitiesOverall.slice(0, 20).map((city) => ({
          label: `Top Colleges in ${city}`,
          href: getLocationHref({ mode: 'colleges', city }),
        })),
      ];
    }
    if (searchTab === 'management') {
      return [
        ...mgmtCities.map((city) => ({
          label: `MBA / Management Colleges in ${city}`,
          href: getLocationHref({ mode: 'colleges', section: 'management', city }),
        })),
        ...mgmtStates.map((st) => ({
          label: `Management Colleges in ${st}`,
          href: getLocationHref({ mode: 'colleges', section: 'management', state: st }),
        })),
      ];
    }
    if (searchTab === 'engineering') {
      return [
        ...engCities.map((city) => ({
          label: `Engineering / B.Tech Colleges in ${city}`,
          href: getLocationHref({ mode: 'colleges', section: 'engineering', city }),
        })),
        ...engStates.map((st) => ({
          label: `Engineering Colleges in ${st}`,
          href: getLocationHref({ mode: 'colleges', section: 'engineering', state: st }),
        })),
      ];
    }
    return [
      ...bsCities.map((city) => ({
        label: `Boarding Schools in ${city}`,
        href: getLocationHref({ mode: 'boarding_school', city }),
      })),
      ...bsStates.map((st) => ({
        label: `Boarding Schools in ${st}`,
        href: getLocationHref({ mode: 'boarding_school', state: st }),
      })),
    ];
  }, [searchTab, effectivePlaces, dbCitiesOverall, dbCourses]);

  const visibleCities = citiesExpanded ? dbCitiesForTab : dbCitiesForTab.slice(0, 10);
  const visibleSearches = searchesExpanded ? searchItems : searchItems.slice(0, 10);

  const socials = [
    { key: 'Facebook', url: siteConfig?.social_facebook, short: 'f' },
    { key: 'Instagram', url: siteConfig?.social_instagram, short: 'ig' },
    { key: 'LinkedIn', url: siteConfig?.social_linkedin, short: 'in' },
    { key: 'YouTube', url: siteConfig?.social_youtube, short: 'yt' },
    { key: 'X', url: siteConfig?.social_twitter, short: 'x' },
    { key: 'WhatsApp', url: siteConfig?.social_whatsapp, short: 'wa' },
  ].filter((s) => Boolean(s.url && String(s.url).trim()));

  return (
    <footer
      id="footer"
      className="bg-gradient-to-b from-[#0a1d52] to-[#051238] text-white pt-14 pb-8 px-4 md:px-8 border-t border-white/10"
      style={{
        background: siteConfig?.theme?.footerBg && siteConfig.theme.footerBg !== '#081734' ? siteConfig.theme.footerBg : undefined,
        color: siteConfig?.theme?.footerText && siteConfig.theme.footerText !== '#e8f0fb' ? siteConfig.theme.footerText : undefined,
      }}
    >
      <div className="max-w-[1360px] mx-auto">
        {/* Top 4 Expandable Directory Accordions (AdmissionQuest Theme) */}
        <div className="mb-10 space-y-2.5">
          {DIRECTORY_ACCORDIONS.map((acc) => {
            const isOpen = openDirId === acc.id;
            return (
              <div
                key={acc.id}
                className="rounded-2xl border border-white/15 bg-white/[0.04] hover:border-[#60a5fa]/45 transition overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenDirId((prev) => (prev === acc.id ? null : acc.id))}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm sm:text-[15px] font-bold text-white">{acc.title}</div>
                    <div className="text-xs text-white/70 truncate">{acc.sub}</div>
                  </div>
                  <span className="text-white/80 text-sm font-bold shrink-0">
                    {isOpen ? '▴' : '▾'}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-1 border-t border-white/10 flex flex-wrap gap-2">
                    {acc.links.map((lk) => (
                      <Link
                        key={lk.label}
                        href={lk.href}
                        className="px-3 py-1.5 rounded-full border border-white/20 bg-white/5 hover:bg-[#2563eb] hover:border-[#2563eb] text-xs font-semibold text-white/90 hover:text-white transition no-underline"
                      >
                        {lk.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Main Grid: Brand + Contact Card (Left) & 6 Navigation Columns (Right) */}
        <div className="grid gap-10 lg:grid-cols-[minmax(250px,300px)_1fr] xl:gap-12">
          <div className="lg:border-r lg:border-white/10 lg:pr-10 flex flex-col items-center sm:items-start text-center sm:text-left">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <img
                src={logoUrl === '/logo.png' ? '/logo.webp' : logoUrl}
                alt=""
                width={200}
                height={101}
                loading="lazy"
                className="h-9 w-auto max-w-[150px] object-contain"
              />
              <span className="text-xl font-bold tracking-tight text-white">
                {logoName === 'AdmissionQuest' ? (
                  <>
                    Admission<span className="text-[#60a5fa]">Quest</span>
                  </>
                ) : (
                  logoName.slice(0, 26)
                )}
              </span>
            </Link>
            <p className="mt-3 text-[0.88rem] leading-relaxed text-white/80 max-w-sm">
              {footerDesc}
            </p>

            <ul className="mt-6 space-y-3.5 text-[0.8rem] leading-snug text-left w-full max-w-xs sm:max-w-none">
              <li className="flex gap-3 items-start">
                <span className="mt-0.5 shrink-0 text-[#60a5fa]" aria-hidden="true">
                  {siteConfig?.office_address_icon_url ? (
                    <img src={siteConfig.office_address_icon_url} alt="" className="h-4 w-4 object-contain" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
                      <circle cx="12" cy="10" r="2.5" />
                    </svg>
                  )}
                </span>
                <div>
                  <span className="font-semibold text-white/95">Office address</span>
                  <p className="text-white/75 mt-0.5">
                    {addr1}
                    {addr2 ? (
                      <>
                        <br />
                        {addr2}
                      </>
                    ) : null}
                  </p>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span className="shrink-0 text-[#60a5fa]" aria-hidden="true">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </span>
                <a href={`mailto:${supportEmail}`} className="py-1 inline-block text-white/85 hover:text-[#38bdf8] transition truncate">
                  {supportEmail}
                </a>
              </li>
              {supportPhone.trim() ? (
                <li className="flex items-center gap-3">
                  <span className="shrink-0 text-[#60a5fa]" aria-hidden="true">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92Z" />
                    </svg>
                  </span>
                  <a href={`tel:${supportPhone.replace(/\s+/g, '')}`} className="py-1 inline-block text-white/85 hover:text-[#38bdf8] transition">
                    {supportPhone}
                  </a>
                </li>
              ) : null}
            </ul>

            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap justify-center sm:justify-start gap-2.5">
                {socials.map((s) => (
                  <li key={s.key}>
                    <a
                      href={String(s.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.key}
                      className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/5 text-xs font-bold uppercase text-white/90 transition duration-200 hover:-translate-y-0.5 hover:border-[#60a5fa] hover:bg-white/15"
                    >
                      {s.short}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-label="Footer navigation" className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-x-5 gap-y-8 lg:pl-2">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="min-w-0">
                <h3 className="text-[0.8rem] font-bold uppercase tracking-wider text-[#93c5fd]">{col.title}</h3>
                <span className="mt-2 block h-[2.5px] w-[28px] rounded-full bg-[#f97316]" />
                <ul className="mt-3.5 space-y-1.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="group flex w-fit max-w-full min-h-[26px] py-1 items-center gap-1.5 text-[0.76rem] leading-snug text-white/85 transition hover:text-[#7dd3fc] no-underline"
                      >
                        <span>{l.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Section 2: Popular Cities by Category (Gurukul Gateway FooterCities Pattern) */}
        <div className="mt-12 border-t border-white/10 pt-8">
          <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-center gap-3.5">
              <span
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/5"
                aria-hidden="true"
              >
                <span
                  className="grid h-7 w-7 place-items-center rounded-full border-2 border-white/90 text-[0.65rem] font-bold"
                  style={{ background: activeCityTab.color }}
                >
                  AQ
                </span>
              </span>
              <div>
                <h3 className="text-[1.05rem] font-bold leading-tight tracking-tight text-white">
                  {activeCityTab.heading}
                </h3>
                <p className="mt-1 text-[0.82rem] text-white/75">{siteConfig?.footer_cities_sub || activeCityTab.sub}</p>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Institution category cities"
              className="grid grid-cols-3 sm:flex w-full sm:w-auto items-center gap-1 sm:gap-1.5 rounded-2xl sm:rounded-full border border-white/15 bg-white/5 p-1 sm:p-1.5"
            >
              {CITY_TABS.map((t) => {
                const selected = t.key === cityTab;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setCityTab(t.key)}
                    className={`flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-full px-2 sm:px-3.5 py-2 text-[0.72rem] sm:text-[0.8rem] font-semibold transition duration-200 whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-[#1d4ed8] text-white shadow-md shadow-blue-600/30'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span
                      className="hidden sm:inline-block h-2.5 w-2.5 rounded-full border border-white/80"
                      style={{ background: t.color }}
                    />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <ul className="mt-5 flex flex-wrap gap-2">
            {visibleCities.map((city) => {
              const href = getLocationHref({
                mode: cityTab === 'boarding_school' ? 'boarding_school' : 'colleges',
                section: cityTab === 'boarding_school' ? '' : cityTab,
                city,
              });
              return (
                <li key={`${cityTab}-${city}`} className="inline-flex">
                  <Link
                    href={href}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-[0.78rem] font-semibold text-white/90 transition duration-200 hover:-translate-y-0.5 hover:border-[#7dd3fc] hover:text-[#7dd3fc]"
                  >
                    <span>{city}</span>
                    <ThinArrow className="h-3 w-3 opacity-70 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
          </ul>

          {dbCitiesForTab.length > 10 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.76rem] text-white/75">
                Showing <b className="text-white/95">{visibleCities.length}</b> of{' '}
                <b className="text-white/95">{dbCitiesForTab.length}</b> cities
              </p>
              <button
                type="button"
                onClick={() => setCitiesExpanded((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-[#60a5fa]/60 px-4 py-1.5 text-[0.78rem] font-semibold text-[#93c5fd] transition hover:bg-[#1d4ed8] hover:text-white cursor-pointer"
              >
                {citiesExpanded ? 'Show fewer cities ↑' : `Load more cities (${dbCitiesForTab.length} options) ↓`}
              </button>
            </div>
          )}
        </div>

        {/* Section 3: Popular Searches Below Footer (Gurukul Gateway FooterSearches Pattern) */}
        <div className="mt-10 border-t border-white/10 pt-8">
          <div className="flex items-center gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/5" aria-hidden="true">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" fill="#38bdf8" />
                <circle cx="11" cy="11" r="4.2" stroke="#081a44" strokeWidth="2" />
                <path d="m14.2 14.2 3.8 3.8" stroke="#081a44" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <h3 className="text-[1.05rem] font-bold leading-tight tracking-tight text-white">
                {siteConfig?.footer_searches_heading || 'Popular AdmissionQuest searches'}
              </h3>
              <p className="mt-1 text-[0.82rem] text-white/75">
                {siteConfig?.footer_searches_sub || 'Quick links to verified colleges, courses, and residential boarding schools from our database.'}
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Popular search categories"
            className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-white/15 bg-white/5 p-1.5 lg:grid-cols-4 lg:rounded-full"
          >
            {SEARCH_TABS.map((t) => {
              const selected = t.key === searchTab;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setSearchTab(t.key);
                    setSearchesExpanded(false);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl lg:rounded-full px-3 py-2 text-[0.78rem] sm:text-[0.84rem] font-semibold transition duration-200 min-h-[42px] cursor-pointer ${
                    selected
                      ? 'bg-[#1d4ed8] text-white shadow-md shadow-blue-600/30'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-white/90 text-[0.55rem] font-bold text-white"
                    style={{ background: t.color }}
                  >
                    {t.badge}
                  </span>
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          <ul className="mt-5 flex flex-wrap gap-2">
            {visibleSearches.map((item) => (
              <li key={item.label} className="inline-flex">
                <Link
                  href={item.href}
                  className="group inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-[0.78rem] font-semibold text-white/90 transition duration-200 hover:-translate-y-0.5 hover:border-[#7dd3fc] hover:text-[#7dd3fc]"
                >
                  <span>{item.label}</span>
                  <ThinArrow className="h-3 w-3 opacity-70 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>

          {searchItems.length > 10 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.76rem] text-white/75">
                Showing <b className="text-white/95">{visibleSearches.length}</b> of{' '}
                <b className="text-white/95">{searchItems.length}</b> searches
              </p>
              <button
                type="button"
                onClick={() => setSearchesExpanded((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-[#60a5fa]/60 px-4 py-1.5 text-[0.78rem] font-semibold text-[#93c5fd] transition hover:bg-[#1d4ed8] hover:text-white cursor-pointer"
              >
                {searchesExpanded ? 'Show fewer searches ↑' : `Load more searches (${searchItems.length} options) ↓`}
              </button>
            </div>
          )}
        </div>

        {/* Bottom Copyright & Legal Links */}
        <div className="mt-10 flex flex-col items-center sm:items-start md:flex-row md:items-center justify-between gap-4 border-t border-white/10 pt-6 text-[0.76rem] text-white/75 text-center sm:text-left">
          <p>{footerCopyright}</p>
          <ul className="flex flex-wrap items-center justify-center">
            <li className="border-r border-white/20 px-3.5 first:pl-0">
              <Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link>
            </li>
            <li className="border-r border-white/20 px-3.5">
              <Link href="/terms" className="hover:text-white transition">Terms of Use</Link>
            </li>
            <li className="px-3.5">
              <Link href="/refund" className="hover:text-white transition">Refund Policy</Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
};
