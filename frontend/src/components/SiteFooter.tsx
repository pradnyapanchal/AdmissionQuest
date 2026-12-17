'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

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
  };
  places?: {
    cities?: Array<{ city: string; state?: string; total?: number }>;
    states?: Array<{ state: string; total?: number }>;
  };
  popularCourses?: Array<{ degree: string; stream?: string; total?: number }>;
}

const ThinArrow: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const FOOTER_COLUMNS = [
  {
    title: 'Explore Categories',
    links: [
      { label: 'Engineering Colleges', href: '/engineering-colleges' },
      { label: 'Management Colleges', href: '/management-colleges' },
      { label: 'Boarding Schools', href: '/boarding-schools' },
      { label: 'Top Ranked Lists', href: '/top-schools' },
      { label: 'Compare Institutions', href: '/compare' },
    ],
  },
  {
    title: 'Admissions Guide',
    links: [
      { label: 'Admissions Overview', href: '/admissions' },
      { label: 'Entrance Exams', href: '/#exams' },
      { label: 'Scholarships', href: '/#scholarships' },
      { label: 'Free Counselling', href: '/counselling' },
      { label: 'Enquire Now', href: '/enquire' },
    ],
  },
  {
    title: 'Resources & About',
    links: [
      { label: 'Blogs & Articles', href: '/blogs' },
      { label: 'Parent & Student Guides', href: '/guides' },
      { label: 'Videos & Webinars', href: '/videos' },
      { label: 'FAQs', href: '/faq' },
      { label: 'About AdmissionQuest', href: '/about' },
    ],
  },
  {
    title: 'Portals & Partners',
    links: [
      { label: 'Student / Parent Login', href: '/login' },
      { label: 'Create Student Account', href: '/register' },
      { label: 'Institution Owner Login', href: '/owner/login' },
      { label: 'Register Institution', href: '/institution/register' },
      { label: 'List Your School', href: '/list-your-school' },
    ],
  },
] as const;

type CityTabKey = 'management' | 'engineering' | 'boarding_school';
type SearchTabKey = 'courses' | 'management' | 'engineering' | 'boarding';

const CITY_TABS: Array<{ key: CityTabKey; label: string; color: string; heading: string; sub: string }> = [
  {
    key: 'management',
    label: 'Management',
    color: '#2563eb',
    heading: 'Popular Management College Cities',
    sub: 'Explore verified MBA, PGDM & BBA colleges across top Indian education hubs.',
  },
  {
    key: 'engineering',
    label: 'Engineering',
    color: '#0d9488',
    heading: 'Popular Engineering College Cities',
    sub: 'Compare B.Tech, B.E. & diploma colleges by city, cutoffs and fees.',
  },
  {
    key: 'boarding_school',
    label: 'Boarding Schools',
    color: '#4f46e5',
    heading: 'Popular Boarding School Cities',
    sub: 'Discover verified residential schools across India by city and board.',
  },
];

const SEARCH_TABS: Array<{ key: SearchTabKey; badge: string; label: string; color: string }> = [
  { key: 'courses', badge: 'DEG', label: 'Popular Courses', color: '#2563eb' },
  { key: 'management', badge: 'MBA', label: 'Management Searches', color: '#0d9488' },
  { key: 'engineering', badge: 'ENG', label: 'Engineering Searches', color: '#4f46e5' },
  { key: 'boarding', badge: 'SCH', label: 'Boarding Searches', color: '#0284c7' },
];

const DEFAULT_CITIES = [
  'Mumbai', 'Bengaluru', 'Pune', 'New Delhi', 'Hyderabad', 'Chennai',
  'Kolkata', 'Jaipur', 'Noida', 'Greater Noida', 'Lucknow', 'Indore',
  'Dehradun', 'Bhopal', 'Ahmedabad', 'Chandigarh',
];

const DEFAULT_COURSES = [
  'MBA', 'B.Tech', 'PGDM', 'BBA', 'M.Tech', 'B.E.', 'Diploma in Engineering', 'BCA',
];

export const SiteFooter: React.FC<SiteFooterProps> = ({ siteConfig, places, popularCourses }) => {
  const [cityTab, setCityTab] = useState<CityTabKey>('management');
  const [citiesExpanded, setCitiesExpanded] = useState(false);
  const [searchTab, setSearchTab] = useState<SearchTabKey>('courses');
  const [searchesExpanded, setSearchesExpanded] = useState(false);

  const logoUrl = siteConfig?.logo_url || '/logo.png';
  const logoName = siteConfig?.logo_name || 'AdmissionQuest';
  const footerDesc =
    siteConfig?.footer_desc ||
    'Verified fees, cutoffs, placements, and admission guidance across Engineering Colleges, Management Colleges, and Boarding Schools in India.';
  const footerCopyright =
    siteConfig?.footer_copyright || `© ${new Date().getFullYear()} AdmissionQuest. All rights reserved.`;
  const supportEmail = siteConfig?.support_email || 'admissions@admissionquest.in';
  const supportPhone = siteConfig?.support_phone || '+91 98100 00000';
  const addr1 = siteConfig?.office_address_1 || 'AdmissionQuest Education Advisory';
  const addr2 = siteConfig?.office_address_2 || 'India — Pan-India Admissions Desk';

  const dbCities = useMemo(() => {
    const raw = (places?.cities || [])
      .map((c) => String(c.city || '').trim())
      .filter(Boolean);
    const unique = Array.from(new Set(raw));
    return unique.length >= 6 ? unique : Array.from(new Set([...unique, ...DEFAULT_CITIES]));
  }, [places]);

  const dbStates = useMemo(() => {
    const raw = (places?.states || [])
      .map((s) => String(s.state || '').trim())
      .filter(Boolean);
    return Array.from(new Set(raw));
  }, [places]);

  const dbCourses = useMemo(() => {
    const raw = (popularCourses || [])
      .map((c) => String(c.degree || '').trim())
      .filter(Boolean);
    const unique = Array.from(new Set(raw));
    return unique.length >= 4 ? unique : Array.from(new Set([...unique, ...DEFAULT_COURSES]));
  }, [popularCourses]);

  const activeCityTab = CITY_TABS.find((t) => t.key === cityTab) || CITY_TABS[0];

  const searchItems = useMemo(() => {
    const topCities = dbCities.slice(0, 12);
    const topStates = dbStates.slice(0, 6);
    if (searchTab === 'courses') {
      return [
        ...dbCourses.map((deg) => ({
          label: `${deg} Colleges in India`,
          href: `/colleges?course=${encodeURIComponent(deg)}`,
        })),
        ...topCities.slice(0, 6).map((city) => ({
          label: `Top Colleges in ${city}`,
          href: `/colleges?city=${encodeURIComponent(city)}`,
        })),
      ];
    }
    if (searchTab === 'management') {
      return [
        ...topCities.map((city) => ({
          label: `MBA / Management Colleges in ${city}`,
          href: `/management-colleges?city=${encodeURIComponent(city)}`,
        })),
        ...topStates.map((st) => ({
          label: `Management Colleges in ${st}`,
          href: `/management-colleges?state=${encodeURIComponent(st)}`,
        })),
      ];
    }
    if (searchTab === 'engineering') {
      return [
        ...topCities.map((city) => ({
          label: `Engineering / B.Tech Colleges in ${city}`,
          href: `/engineering-colleges?city=${encodeURIComponent(city)}`,
        })),
        ...topStates.map((st) => ({
          label: `Engineering Colleges in ${st}`,
          href: `/engineering-colleges?state=${encodeURIComponent(st)}`,
        })),
      ];
    }
    return [
      ...topCities.map((city) => ({
        label: `Boarding Schools in ${city}`,
        href: `/boarding-schools?city=${encodeURIComponent(city)}`,
      })),
      ...topStates.map((st) => ({
        label: `Boarding Schools in ${st}`,
        href: `/boarding-schools?state=${encodeURIComponent(st)}`,
      })),
    ];
  }, [searchTab, dbCities, dbStates, dbCourses]);

  const visibleCities = citiesExpanded ? dbCities : dbCities.slice(0, 10);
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
    >
      <div className="max-w-[1360px] mx-auto">
        {/* Top Main Grid: Brand + Contact (Left) & 4 Navigation Columns (Right) — Gurukul Gateway Structure */}
        <div className="grid gap-10 lg:grid-cols-[minmax(280px,360px)_1fr] xl:gap-14">
          <div className="lg:border-r lg:border-white/10 lg:pr-10 flex flex-col items-center sm:items-start text-center sm:text-left">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <img
                src={logoUrl}
                alt={logoName}
                width={80}
                height={40}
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
                <a href={`mailto:${supportEmail}`} className="text-white/85 hover:text-[#38bdf8] transition truncate">
                  {supportEmail}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="shrink-0 text-[#60a5fa]" aria-hidden="true">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92Z" />
                  </svg>
                </span>
                <a href={`tel:${supportPhone.replace(/\s+/g, '')}`} className="text-white/85 hover:text-[#38bdf8] transition">
                  {supportPhone}
                </a>
              </li>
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

          <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-5 gap-y-8 sm:gap-x-8 lg:grid-cols-4 lg:pl-2">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="min-w-0">
                <h3 className="text-[0.95rem] font-bold tracking-tight text-white">{col.title}</h3>
                <span className="mt-2.5 block h-[3px] w-[34px] rounded-full bg-[#3b82f6]" />
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="group flex w-fit max-w-full items-center gap-2 text-[0.8rem] leading-snug text-white/85 transition hover:text-[#7dd3fc]"
                      >
                        <span className="truncate">{l.label}</span>
                        <span className="shrink-0 text-white/50 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#7dd3fc]">
                          <ThinArrow className="h-3 w-3" />
                        </span>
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
                <p className="mt-1 text-[0.82rem] text-white/75">{activeCityTab.sub}</p>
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
                        ? 'bg-[#2f63e8] text-white shadow-md shadow-blue-600/30'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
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
              const href =
                cityTab === 'boarding_school'
                  ? `/boarding-schools?city=${encodeURIComponent(city)}`
                  : cityTab === 'engineering'
                    ? `/engineering-colleges?city=${encodeURIComponent(city)}`
                    : `/management-colleges?city=${encodeURIComponent(city)}`;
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

          {dbCities.length > 10 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.76rem] text-white/60">
                Showing <b className="text-white/90">{visibleCities.length}</b> of{' '}
                <b className="text-white/90">{dbCities.length}</b> cities
              </p>
              <button
                type="button"
                onClick={() => setCitiesExpanded((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-[#60a5fa]/60 px-4 py-1.5 text-[0.78rem] font-semibold text-[#93c5fd] transition hover:bg-[#2f63e8] hover:text-white cursor-pointer"
              >
                {citiesExpanded ? 'Show fewer cities ↑' : `View all cities (${dbCities.length} options) ↓`}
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
                Popular AdmissionQuest searches
              </h3>
              <p className="mt-1 text-[0.82rem] text-white/75">
                Quick links to verified colleges, courses, and residential boarding schools from our database.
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
                      ? 'bg-[#2f63e8] text-white shadow-md shadow-blue-600/30'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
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
              <p className="text-[0.76rem] text-white/60">
                Showing <b className="text-white/90">{visibleSearches.length}</b> of{' '}
                <b className="text-white/90">{searchItems.length}</b> searches
              </p>
              <button
                type="button"
                onClick={() => setSearchesExpanded((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-[#60a5fa]/60 px-4 py-1.5 text-[0.78rem] font-semibold text-[#93c5fd] transition hover:bg-[#2f63e8] hover:text-white cursor-pointer"
              >
                {searchesExpanded ? 'Show fewer searches ↑' : `View all searches (${searchItems.length} options) ↓`}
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
