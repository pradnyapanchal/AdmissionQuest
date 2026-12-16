'use client';

import React, { useEffect, useState } from 'react';
import CategoryContactBar from '@/components/CategoryContactBar';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, CollegeItem, BoardingSchoolItem } from '@/lib/api';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TicketCard } from '@/components/TicketCard';
import { FeaturedListingCarousel } from '@/components/FeaturedListingCarousel';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { BelowListingSeoBlock } from '@/components/BelowListingSeoBlock';
import { buildListingSEO } from '@/lib/seo';
import { DEFAULT_FEE_TIERS, fetchFeeTiers, type FeeTierOption } from '@/lib/feeTiers';
import '@/styles/listing-light-theme.css';

export const ListingClient: React.FC<{
  mode?: 'colleges' | 'boarding_school';
  initialSeo?: any | null;
  landingSlug?: string;
  defaultSection?: string;
  defaultState?: string;
  defaultCity?: string;
  initialItems?: (CollegeItem | BoardingSchoolItem)[];
  initialCount?: number;
  initialFacets?: any;
}> = ({
  mode = 'colleges',
  initialSeo,
  landingSlug = '',
  defaultSection = '',
  defaultState = '',
  defaultCity = '',
  initialItems = [],
  initialCount = 0,
  initialFacets = {},
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<(CollegeItem | BoardingSchoolItem)[]>(initialItems);
  const [count, setCount] = useState(initialCount);
  const [loading, setLoading] = useState(initialItems.length === 0);
  const initialMountRef = React.useRef(initialItems.length > 0);
  const [error, setError] = useState('');
  const [savedIds, setSavedIds] = useState<Record<number, boolean>>({});
  const [enquiryTarget, setEnquiryTarget] = useState<string | null>(null);
  const [enquiryForm, setEnquiryForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [enquiryStatus, setEnquiryStatus] = useState('');
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const shortOpt = (s: string, max = 28) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  const [facets, setFacets] = useState<{
    sections?: string[];
    states?: string[];
    cities?: string[];
    ownerships?: string[];
    accreditations?: string[];
    degrees?: string[];
    exams?: string[];
    gender_types?: string[];
    boarding_types?: string[];
    classes?: string[];
    boards?: string[];
  }>(initialFacets || {});
  const [feeTiers, setFeeTiers] = useState<FeeTierOption[]>(DEFAULT_FEE_TIERS);
  useEffect(() => {
    document.body.classList.add('aq-listing-light');
    if (typeof window !== 'undefined' && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    return () => {
      document.body.classList.remove('aq-listing-light');
    };
  }, []);

  useEffect(() => {
    fetchFeeTiers().then(setFeeTiers);
  }, []);

  const section = mode === 'boarding_school' ? 'boarding_school' : (searchParams.get('section') || defaultSection || '');
  const search = searchParams.get('search') || '';
  const state = searchParams.get('state') || defaultState || '';
  const city = searchParams.get('city') || defaultCity || '';
  const ownership = searchParams.get('ownership') || '';
  const course = searchParams.get('course') || '';
  const specialty = searchParams.get('specialty') || '';
  const exam = searchParams.get('exam') || '';
  const accreditation = searchParams.get('accreditation') || '';
  const board = searchParams.get('board') || '';
  const gender = searchParams.get('gender_type') || searchParams.get('gender') || '';
  const boardingType = searchParams.get('boarding_type') || '';
  const grades = searchParams.get('grades') || '';
  const maxFee = searchParams.get('max_fee') || '';
  const budget = searchParams.get('budget') || '';
  const ordering = searchParams.get('ordering') || '';
  const page = Number(searchParams.get('page') || 1);
  const totalPages = Math.max(1, Math.ceil(count / 20));

  useEffect(() => {
    const facetEp = mode === 'boarding_school' ? '/boarding-schools/facets/' : '/colleges/facets/';
    const fp = new URLSearchParams();
    if (section && mode !== 'boarding_school') fp.set('section', section);
    if (state) fp.set('state', state);
    api
      .get(`${facetEp}?${fp.toString()}`)
      .then((res) => setFacets(res.data || {}))
      .catch(() => setFacets({}));
  }, [mode, section, state]);

  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    setLoading(true);
    setError('');
    const endpoint = mode === 'boarding_school' ? '/boarding-schools/' : '/colleges/';
    const params = new URLSearchParams();
    if (section && mode !== 'boarding_school') params.set('section', section);
    if (search) params.set('search', search);
    if (state) params.set('state', state);
    if (city) params.set('city', city);
    if (ownership) params.set('ownership', ownership);
    if (course) params.set('course', course);
    if (specialty) params.set('specialty', specialty);
    if (exam) params.set('exam', exam);
    if (accreditation) params.set('accreditation', accreditation);
    if (board) params.set('board', board);
    if (gender) params.set('gender_type', gender);
    if (boardingType) params.set('boarding_type', boardingType);
    if (grades) params.set('grades', grades);
    if (maxFee) params.set('max_fee', maxFee);
    if (budget) params.set('budget', budget);
    if (ordering) params.set('ordering', ordering);
    params.set('page', String(page));

    api
      .get(`${endpoint}?${params.toString()}`)
      .then((res) => {
        const list = res.data?.results || res.data || [];
        setItems(Array.isArray(list) ? list : []);
        setCount(res.data?.count ?? (Array.isArray(list) ? list.length : 0));
      })
      .catch(() => setError('Failed to load institutions from PostgreSQL API.'))
      .finally(() => setLoading(false));
  }, [
    mode,
    section,
    search,
    state,
    city,
    ownership,
    course,
    specialty,
    exam,
    accreditation,
    board,
    gender,
    boardingType,
    grades,
    maxFee,
    budget,
    ordering,
    page,
  ]);

  const buildParamHref = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (val) next.set(key, val);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    const base = mode === 'boarding_school' ? '/boarding-schools' : '/colleges';
    const qs = next.toString();
    return qs ? `${base}?${qs}` : base;
  };

  const updateParam = (key: string, val: string) => {
    router.push(buildParamHref(key, val));
  };

  const clearAllFilters = () => {
    const base = mode === 'boarding_school' ? '/boarding-schools' : '/colleges';
    router.push(section && mode !== 'boarding_school' ? `${base}?section=${section}` : base);
  };

  const activeFilters: [string, string][] = [
    ['search', search],
    ['state', state],
    ['city', city],
    ['ownership', ownership],
    ['course', course],
    ['specialty', specialty],
    ['exam', exam],
    ['board', board],
    ['gender_type', gender],
    ['boarding_type', boardingType],
    ['grades', grades],
    ['max_fee', maxFee ? `Up to ₹${Math.round(Number(maxFee) / 100000)}L/yr` : ''],
    ['budget', budget],
  ].filter(([, v]) => Boolean(v)) as [string, string][];

  const dynamicSeo = buildListingSEO({
    mode,
    section,
    state,
    city,
    degree: course,
    count,
    seoOverride: initialSeo,
  });

  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    ...(mode === 'boarding_school'
      ? [{ label: 'Boarding Schools', href: state || city ? '/boarding-schools' : undefined }]
      : [
          {
            label:
              section === 'management'
                ? 'Management Colleges'
                : section === 'engineering'
                  ? 'Engineering Colleges'
                  : 'All Colleges',
            href: state || city ? `/colleges${section ? `?section=${section}` : ''}` : undefined,
          },
        ]),
    ...(state ? [{ label: state, href: city ? `${mode === 'boarding_school' ? '/boarding-schools' : '/colleges'}?state=${encodeURIComponent(state)}` : undefined }] : []),
    ...(city ? [{ label: city }] : []),
  ];

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryStatus('Sending...');
    try {
      await api.post('/counselling-leads/', {
        name: enquiryForm.name,
        phone: enquiryForm.phone,
        email: enquiryForm.email,
        category: `${mode === 'boarding_school' ? 'Boarding School' : section || 'College'} — ${enquiryTarget}`,
        message: enquiryForm.message || `Enquiry for ${enquiryTarget}`,
      });
      setEnquiryStatus('Thank you! Our counsellor will reach out shortly.');
      setEnquiryForm({ name: '', phone: '', email: '', message: '' });
    } catch {
      setEnquiryStatus('Please enter a valid name and 10-digit phone number.');
    }
  };

  return (
    <div
      className="aq-listing-root min-h-screen text-[#0e2140]"
      style={{
        fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
        backgroundColor: '#eef5ff',
        backgroundImage: [
          'linear-gradient(180deg, rgba(236, 244, 255, 0.54) 0%, rgba(242, 247, 255, 0.44) 45%, rgba(232, 242, 255, 0.58) 100%)',
          "url('/hero/choose-path-crystal-bg.jpg')",
        ].join(', '),
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed',
      }}
    >
      <SiteHeader />

      <main className="w-full min-h-[82vh] px-3 sm:px-4 md:px-8 pt-6 sm:pt-8 pb-8">
        <div className="w-full space-y-4 sm:space-y-5">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-xs pt-1">
            <Breadcrumbs items={breadcrumbItems} />
            <div className="flex flex-wrap items-center gap-2">
              <CategoryContactBar
                category={mode === 'boarding_school' ? 'boarding' : section === 'management' ? 'management' : 'engineering'}
                state={state}
                city={city}
                placement="listing"
              />
              <button
                type="button"
                onClick={() => router.back()}
                aria-label="Go back"
                title="Go back"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#93c5fd]/75 bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] text-sm font-bold text-white shadow-[0_4px_14px_rgba(37,99,235,0.45)] hover:brightness-110 transition cursor-pointer"
              >
                &larr;
              </button>
            </div>
          </div>

          {/* CENTERED EDITORIAL LISTING HEADER WITH CURVED DECORATIVE ACCENT & SEO DESCRIPTION */}
          <div className="aq-listing-hero-head text-center max-w-4xl mx-auto pt-1 pb-2 space-y-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/85 border border-[#2563eb]/20 shadow-sm text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">
              <span>{mode === 'boarding_school' ? 'Residential Schools Directory' : section ? `${section} Directory` : 'Verified Institutions Directory'}</span>
              <span className="text-[#93c5fd]">•</span>
              <span className="tabular-nums text-[#0f766e]">{count.toLocaleString('en-IN')} Listed</span>
            </div>
            <h1
              className="text-2xl sm:text-3xl md:text-[2.35rem] font-semibold leading-tight text-[#0b2249] tracking-tight"
              style={{ fontFamily: "'Fraunces', Georgia, serif" }}
            >
              {(() => {
                const rawTitle = (dynamicSeo.title || '').replace(/\s*[|\-–]\s*AdmissionQuest\s*$/i, '').trim();
                if (!city && !state && !course) {
                  if (mode === 'boarding_school') return 'Best Boarding Schools in India';
                  if (section === 'engineering') return 'Best Engineering Colleges in India';
                  if (section === 'management') return 'Best Management & MBA Colleges in India';
                  return 'Explore Top Colleges & Institutes in India';
                }
                return rawTitle || 'Explore Top Colleges & Boarding Schools';
              })()}
            </h1>
            <svg className="mx-auto w-44 h-3" viewBox="0 0 180 12" fill="none" aria-hidden="true">
              <path d="M4 9 C54 2, 126 2, 176 9" stroke="url(#aqListHeadCurve)" strokeWidth="2.8" strokeLinecap="round" />
              <defs>
                <linearGradient id="aqListHeadCurve" x1="0" y1="0" x2="180" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#1d4ed8" />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity="0.45" />
                </linearGradient>
              </defs>
            </svg>
            {(() => {
              const fallbackDesc =
                mode === 'boarding_school'
                  ? 'Compare verified CBSE, ICSE, IB and IGCSE residential schools across India by annual fees, hostel life, sports infrastructure and admissions.'
                  : section === 'engineering'
                    ? 'Compare verified B.Tech, B.E. and M.Tech engineering colleges across India by JEE Main and state CET cutoffs, tuition fees, placements and campus facilities.'
                    : section === 'management'
                      ? 'Compare verified MBA, PGDM and BBA business schools across India by CAT, XAT and CMAT cutoffs, fee structure, placements and rankings.'
                      : 'Compare verified engineering, management and residential institutions across India by fees, entrance exams, placements and student reviews.';
              const descText =
                !city && !state && !course
                  ? fallbackDesc
                  : initialSeo?.seo_description || dynamicSeo.description || fallbackDesc;
              const isLong = descText.length > 165;
              return (
                <div className="max-w-2xl mx-auto">
                  <p className="text-xs sm:text-sm leading-relaxed text-[#36507a]">
                    {showFullDesc || !isLong ? descText : `${descText.slice(0, 165).trim()}…`}
                    {isLong && (
                      <button
                        type="button"
                        onClick={() => setShowFullDesc((v) => !v)}
                        className="ml-1.5 text-xs font-semibold text-[#1d4ed8] hover:text-[#0b2249] transition cursor-pointer"
                      >
                        {showFullDesc ? 'Show less ▴' : 'Read more ▾'}
                      </button>
                    )}
                  </p>
                </div>
              );
            })()}
            <div className="text-[11px] font-medium text-[#4d6288] tabular-nums">
              Showing {items.length} of {count.toLocaleString('en-IN')} · Page {page} of {totalPages}
            </div>
            <CategoryContactBar
              category={mode === 'boarding_school' ? 'boarding' : section === 'management' ? 'management' : 'engineering'}
              state={state}
              city={city}
              placement="mobile_sticky"
            />
          </div>

          {/* STICKY UPPER FILTER BAR — USER-FRIENDLY, MOBILE-RESPONSIVE PILL LAYOUT */}
          <div className="sticky top-[58px] sm:top-[64px] z-30 rounded-2xl bg-white/95 backdrop-blur-md border border-[#bfdbfe] shadow-[0_8px_24px_-12px_rgba(11,30,77,0.22)] px-3 sm:px-4 py-2.5 sm:py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              {/* Enhanced Search Pill with High-Contrast Search Button */}
              <form
                onSubmit={(e) => e.preventDefault()}
                className="relative flex flex-nowrap items-center flex-1 min-w-[220px] sm:max-w-[440px] rounded-full bg-[#f8fbff] border border-[#93c5fd] shadow-xs focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#2563eb]/20 transition"
              >
                <svg viewBox="0 0 24 24" className="ml-3.5 w-4 h-4 text-[#1d4ed8] shrink-0 fill-none stroke-current" strokeWidth="2.2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => updateParam('search', e.target.value)}
                  placeholder={mode === 'boarding_school' ? 'Search boarding school, board, or city...' : 'Search college, course, exam, or city...'}
                  className="w-full min-w-0 bg-transparent rounded-full pl-2.5 pr-1.5 py-2 text-xs sm:text-sm text-[#0b2249] placeholder-[#64748b] outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => updateParam('search', '')}
                    aria-label="Clear search"
                    className="mr-1 px-2 py-1 text-xs font-bold text-[#64748b] hover:text-[#0b1e4d] cursor-pointer"
                  >
                    ✕
                  </button>
                )}
                <button
                  type="submit"
                  style={{ background: 'linear-gradient(135deg, #1d4ed8, #0b1e4d)', color: '#ffffff' }}
                  className="mr-1 shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold shadow-sm hover:brightness-110 transition cursor-pointer"
                >
                  <span>Search</span>
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                {/* Sidebar Filters Toggle Button (Open/Close) */}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  style={{ background: '#0b1e4d', color: '#ffffff' }}
                  className="lg:hidden shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer shadow-xs"
                >
                  <span>{mobileFiltersOpen ? 'Close ✕' : 'Filters ▾'}</span>
                </button>

                {/* Segmented Stream / Board crawlable links */}
                {mode !== 'boarding_school' ? (
                  <div className="inline-flex items-center rounded-full bg-[#eff6ff] p-1 border border-[#bfdbfe]">
                    {[
                      ['', 'All'],
                      ['engineering', 'Engineering'],
                      ['management', 'Management'],
                    ].map(([val, label]) => (
                      <Link
                        key={val}
                        href={buildParamHref('section', val)}
                        className={`px-3 sm:px-4 py-1 rounded-full text-xs font-bold transition cursor-pointer whitespace-nowrap no-underline ${
                          section === val
                            ? 'bg-[#1d4ed8] text-white shadow-sm'
                            : 'text-[#1e3a8a] hover:bg-white/80'
                        }`}
                      >
                        {label}
                      </Link>
                    ))}
                    <Link
                      href="/boarding-schools"
                      className="hidden sm:inline-flex px-3.5 py-1 rounded-full text-xs font-bold text-[#0d9488] hover:bg-white/80 transition whitespace-nowrap no-underline"
                    >
                      Boarding Schools
                    </Link>
                  </div>
                ) : (
                facets.boards &&
                facets.boards.length > 0 && (
                  <div className="inline-flex flex-wrap items-center rounded-full bg-[#eff6ff] p-1 border border-[#bfdbfe]">
                    <Link
                      href={buildParamHref('board', '')}
                      className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer no-underline ${
                        !board ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#1e3a8a] hover:bg-white/80'
                      }`}
                    >
                      All Boards
                    </Link>
                    {facets.boards.slice(0, 5).map((b) => (
                      <Link
                        key={b}
                        href={buildParamHref('board', board === b ? '' : b)}
                        className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer no-underline ${
                          board === b ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#1e3a8a] hover:bg-white/80'
                        }`}
                      >
                        {b}
                      </Link>
                    ))}
                  </div>
                )
              )}

                {/* Gender filter pill for boarding schools only */}
                {mode === 'boarding_school' && facets.gender_types && facets.gender_types.length > 0 && (
                  <select
                    value={gender}
                    onChange={(e) => updateParam('gender_type', e.target.value)}
                    aria-label="Filter by Gender"
                    className="w-full sm:w-auto sm:max-w-[155px] truncate bg-[#0b1e4d] border border-[#1d4ed8]/40 rounded-full px-3 py-1.5 text-xs font-semibold text-white outline-none cursor-pointer transition"
                  >
                    <option value="" className="bg-[#10284f] text-white">Gender: All</option>
                    {facets.gender_types.map((g) => (
                      <option key={g} value={g} className="bg-[#10284f] text-white">
                        {g}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {activeFilters.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#8cafeb]/15">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#9db0ca]">Active Filters:</span>
                  {activeFilters.map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => updateParam(k, '')}
                      className="px-2.5 py-0.5 rounded-full bg-[#3d7bff]/25 text-[#dbeafe] hover:bg-[#3d7bff]/40 cursor-pointer"
                    >
                      {v} ×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs text-[#35d0c0] hover:underline font-medium cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>

          {/* FEATURED INSTITUTIONS / BOARDING SCHOOLS SHOWCASE CAROUSEL */}
          <FeaturedListingCarousel
            mode={mode}
            section={section}
            state={state}
            city={city}
          />

          {/* 12-COLUMN GRID: 3-COL LEFT RAIL + 9-COL FULL-WIDTH RESULTS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* MOBILE BOTTOM DRAWER BACKDROP */}
            {mobileFiltersOpen && (
              <div
                className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
                onClick={() => setMobileFiltersOpen(false)}
                aria-hidden="true"
              />
            )}
            {/* LEFT FILTER RAIL (SIDEBAR ON DESKTOP, BOTTOM DRAWER ON MOBILE) */}
            <aside
              className={`${
                mobileFiltersOpen
                  ? 'fixed inset-x-0 bottom-0 z-50 max-h-[82vh] overflow-y-auto rounded-t-3xl lg:static lg:max-h-[calc(100vh-148px)]'
                  : 'hidden'
              } lg:block lg:col-span-3 bg-[#0f264c]/95 lg:bg-[#0f264c]/88 backdrop-blur-md border border-[#3d7bff]/35 rounded-xl p-4 lg:rounded-xl lg:px-5 lg:py-4 space-y-4 lg:sticky lg:top-[132px] lg:max-h-[calc(100vh-148px)] lg:overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shadow-[0_8px_28px_rgba(4,13,26,0.45)]`}
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#3d7bff]/20">
                <h2 className="text-[17px] font-semibold border-l-4 border-[#35d0c0] pl-3">Filters</h2>
                {activeFilters.length > 0 && (
                  <button type="button" onClick={clearAllFilters} className="text-xs text-[#35d0c0] hover:underline cursor-pointer">
                    Reset
                  </button>
                )}
              </div>

              {/* STATES FROM DB */}
              {facets.states && facets.states.length > 0 && (
                <div className="border-b border-[#3d7bff]/15 pb-3">
                  <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-1.5">State</label>
                  <select
                    value={state}
                    onChange={(e) => {
                      const next = new URLSearchParams(searchParams.toString());
                      if (e.target.value) next.set('state', e.target.value);
                      else next.delete('state');
                      next.delete('city');
                      next.set('page', '1');
                      router.push(`${mode === 'boarding_school' ? '/boarding-schools' : '/colleges'}?${next.toString()}`);
                    }}
                    className="w-full bg-transparent border-b border-[#8cafeb]/30 py-1.5 text-sm text-white outline-none focus:border-[#35d0c0] cursor-pointer"
                  >
                    <option value="" className="bg-[#10284f]">All States ({facets.states.length})</option>
                    {facets.states.map((st) => (
                      <option key={st} value={st} className="bg-[#10284f]">
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* CITIES FROM DB */}
              {facets.cities && facets.cities.length > 0 && (
                <div className="border-b border-[#3d7bff]/15 pb-3">
                  <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-1.5">City</label>
                  <select
                    value={city}
                    onChange={(e) => updateParam('city', e.target.value)}
                    className="w-full bg-transparent border-b border-[#8cafeb]/30 py-1.5 text-sm text-white outline-none focus:border-[#35d0c0] cursor-pointer"
                  >
                    <option value="" className="bg-[#10284f]">All Cities ({facets.cities.length})</option>
                    {facets.cities.map((ct) => (
                      <option key={ct} value={ct} className="bg-[#10284f]">
                        {ct}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* OWNERSHIP DROPDOWN FROM DB */}
              {facets.ownerships && facets.ownerships.length > 0 && (
                <div className="border-b border-[#3d7bff]/15 pb-3">
                  <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-1.5">Ownership</label>
                  <select
                    value={ownership}
                    onChange={(e) => updateParam('ownership', e.target.value)}
                    aria-label="Filter by Ownership"
                    className="w-full bg-transparent border-b border-[#8cafeb]/30 py-1.5 text-sm text-white outline-none focus:border-[#35d0c0] cursor-pointer"
                  >
                    <option value="" className="bg-[#10284f]">All Ownerships ({facets.ownerships.length})</option>
                    {facets.ownerships.map((own) => (
                      <option key={own} value={own} className="bg-[#10284f]">
                        {own}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* BOARDING SCHOOL DB-DRIVEN FILTERS: GENDER, CLASSES, BOARDING TYPE */}
              {mode === 'boarding_school' && (
                <>
                  {facets.gender_types && facets.gender_types.length > 0 && (
                    <div className="border-b border-[#3d7bff]/15 pb-3">
                      <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-2">Gender</label>
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                        {facets.gender_types.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => updateParam('gender_type', gender === g ? '' : g)}
                            className={`py-0.5 border-b-2 transition cursor-pointer ${
                              gender === g
                                ? 'border-[#35d0c0] text-[#35d0c0] font-semibold'
                                : 'border-transparent text-[#b7ccf0] hover:text-white'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {facets.classes && facets.classes.length > 0 && (
                    <div className="border-b border-[#3d7bff]/15 pb-3">
                      <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-1.5">Classes / Grades</label>
                      <select
                        value={grades}
                        onChange={(e) => updateParam('grades', e.target.value)}
                        className="w-full bg-transparent border-b border-[#8cafeb]/30 py-1.5 text-sm text-white outline-none focus:border-[#35d0c0] cursor-pointer"
                      >
                        <option value="" className="bg-[#10284f]">All Classes</option>
                        {facets.classes.map((cl) => (
                          <option key={cl} value={cl} className="bg-[#10284f]">
                            {cl}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {facets.boarding_types && facets.boarding_types.length > 0 && (
                    <div className="border-b border-[#3d7bff]/15 pb-3">
                      <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-2">Boarding Type</label>
                      <div className="flex flex-col gap-1 text-sm">
                        {facets.boarding_types.map((bt) => (
                          <button
                            key={bt}
                            type="button"
                            onClick={() => updateParam('boarding_type', boardingType === bt ? '' : bt)}
                            className={`text-left py-1 pl-2 border-l-2 transition cursor-pointer ${
                              boardingType === bt ? 'border-[#35d0c0] text-white font-medium' : 'border-transparent text-[#9db0ca] hover:text-white'
                            }`}
                          >
                            {bt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* COLLEGE DB-DRIVEN FILTERS: SPECIALIZATION, MAX FEE (Accreditation removed) */}
              {mode !== 'boarding_school' && (
                <>
                  <div className="border-b border-[#3d7bff]/15 pb-3">
                    <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-1.5">Specialization</label>
                    <input
                      type="text"
                      value={specialty}
                      onChange={(e) => updateParam('specialty', e.target.value)}
                      placeholder="e.g. AI, Finance, Mechanical"
                      className="w-full bg-transparent border-b border-[#8cafeb]/30 py-1.5 text-sm text-white placeholder-[#8cafeb]/60 outline-none focus:border-[#35d0c0]"
                    />
                  </div>

                  <div className="border-b border-[#3d7bff]/15 pb-3">
                    <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-2">
                      Max Annual Fee: {maxFee ? `₹${(Number(maxFee) / 100000).toFixed(1)}L` : 'Any'}
                    </label>
                    <input
                      type="range"
                      min={50000}
                      max={1000000}
                      step={50000}
                      value={maxFee || 1000000}
                      onChange={(e) => updateParam('max_fee', e.target.value === '1000000' ? '' : e.target.value)}
                      className="w-full accent-[#35d0c0]"
                    />
                    <div className="flex justify-between text-[11px] text-[#9db0ca] mt-1">
                      <span>₹50K</span>
                      <span>₹5L</span>
                      <span>₹10L+</span>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#9db0ca] mb-2">Budget Bracket</label>
                <div className="flex flex-col gap-1 text-sm">
                  {[
                    ['', 'All Budgets'],
                    ...feeTiers.map((t) => [t.slug, t.label]),
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateParam('budget', val)}
                      className={`text-left py-1 pl-2 border-l-2 transition cursor-pointer ${
                        budget === val ? 'border-[#35d0c0] text-white font-medium' : 'border-transparent text-[#9db0ca] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* RIGHT RESULTS LIST (9 COLS, FULL REMAINING WIDTH) */}
            <div className="lg:col-span-9 space-y-4">
              {loading && (
                <div className="gr animate-pulse" aria-label="Loading institutions">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-[#10284f] border border-[#8cafeb]/15 p-5 space-y-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-xl bg-[#102647] shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-3/4 rounded bg-[#102647]" />
                          <div className="h-3 w-1/2 rounded bg-[#0e203c]" />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="h-5 w-20 rounded-full bg-[#102647]" />
                        <div className="h-5 w-24 rounded-full bg-[#102647]" />
                      </div>
                      <div className="h-10 w-full rounded-xl bg-[#0e203c]" />
                    </div>
                  ))}
                </div>
              )}
              {error && <div className="empty text-red-400">{error}</div>}
              {!loading && !error && items.length === 0 && (
                <div className="rounded-2xl bg-white/92 backdrop-blur-md border border-[#2563eb]/20 p-8 text-center shadow-sm space-y-3">
                  <p className="text-base font-semibold text-[#0b2249]">
                    No institutions match your current filters.
                  </p>
                  <p className="text-xs sm:text-sm text-[#4d6288]">
                    Try clearing one or more filters to explore all verified campuses in our database.
                  </p>
                  {activeFilters.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#2563eb] to-[#173a96] text-white text-xs font-semibold shadow-sm hover:brightness-110 transition cursor-pointer"
                    >
                      Reset all filters
                    </button>
                  )}
                </div>
              )}

              <div className="gr listing-one-col">
                {items.map((item: any) =>
                  mode === 'boarding_school' ? (
                    <TicketCard
                      key={item.id}
                      id={item.id}
                      slug={item.slug}
                      name={item.name}
                      city={item.city}
                      state={item.state}
                      badge={item.boarding_type || 'Boarding'}
                      chips={item.boards?.length ? item.boards : [item.gender_type || 'Co-ed']}
                      feeText={
                        item.annual_fee_min_inr ? `₹${(item.annual_fee_min_inr / 100000).toFixed(1)}L / yr` : undefined
                      }
                      href={`/boarding-school/${item.slug}`}
                      imageUrl={item.cover_image || item.cover_image_url}
                      imageAlt={item.image_alt_text}
                      rating={item.rating}
                      viewCount={typeof item.view_count === 'number' ? item.view_count : typeof item.views === 'number' ? item.views : null}
                      establishedYear={item.established_year}
                      gradesOffered={item.grades_offered}
                      genderType={item.gender_type}
                      medium={item.medium_of_instruction}
                      shortDescription={item.short_description}
                      isVerified={item.is_verified === true}
                    />
                  ) : (
                    <TicketCard
                      key={item.id}
                      id={item.id}
                      slug={item.slug}
                      name={item.name}
                      city={item.city}
                      state={item.state}
                      badge={item.ownership || 'College'}
                      chips={item.top_courses?.length ? item.top_courses : item.sections || ['College']}
                      feeText={item.min_fee_inr ? `₹${(item.min_fee_inr / 100000).toFixed(1)}L / yr` : undefined}
                      href={`/college/${item.slug}`}
                      imageUrl={item.cover_image || item.cover_image_url}
                      imageAlt={item.image_alt_text}
                      rating={item.rating}
                      viewCount={typeof item.view_count === 'number' ? item.view_count : typeof item.views === 'number' ? item.views : null}
                      establishedYear={item.established_year}
                      accreditation={item.accreditation}
                      exams={item.exams}
                      highestPackageLpa={item.highest_package_lpa}
                      averagePackageLpa={item.average_package_lpa}
                      coursesCount={item.courses_count}
                      bestRank={item.best_rank}
                      shortDescription={item.short_description}
                      isVerified={item.is_verified === true}
                    />
                  )
                )}
              </div>

              {/* CRAWLABLE PAGINATION */}
              <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2 pt-6">
                {page > 1 ? (
                  <Link href={buildParamHref('page', String(page - 1))} className="btn o no-underline">
                    &larr; Previous
                  </Link>
                ) : (
                  <span className="btn o opacity-40 pointer-events-none" aria-disabled="true">
                    &larr; Previous
                  </span>
                )}
                {Array.from({ length: Math.min(7, totalPages) }, (_, i) => i + 1).map((p) => (
                  <Link
                    key={p}
                    href={buildParamHref('page', String(p))}
                    aria-current={p === page ? 'page' : undefined}
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium tabular-nums no-underline ${
                      p === page ? 'bg-[#3d7bff] text-white' : 'bg-[#10284f] border border-[#8cafeb]/20 text-[#9db0ca] hover:text-white'
                    }`}
                  >
                    {p}
                  </Link>
                ))}
                {page < totalPages ? (
                  <Link href={buildParamHref('page', String(page + 1))} className="btn o no-underline">
                    Next →
                  </Link>
                ) : (
                  <span className="btn o opacity-40 pointer-events-none" aria-disabled="true">
                    Next →
                  </span>
                )}
              </nav>
            </div>
          </div>
        </div>
      </main>

      {/* APPLY / ENQUIRY MODAL */}
      {enquiryTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#10284f] border border-[#8cafeb]/30 rounded-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-white">Request Callback / Apply</h3>
                <p className="text-xs text-[#35d0c0]">{enquiryTarget}</p>
              </div>
              <button type="button" onClick={() => setEnquiryTarget(null)} className="text-[#9db0ca] hover:text-white">
                ✕
              </button>
            </div>
            <form onSubmit={handleEnquirySubmit} className="space-y-3">
              <input
                required
                placeholder="Your Full Name *"
                value={enquiryForm.name}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, name: e.target.value })}
                className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
              />
              <input
                required
                placeholder="10-Digit Phone Number *"
                value={enquiryForm.phone}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={enquiryForm.email}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, email: e.target.value })}
                className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
              />
              <textarea
                placeholder="Questions about fees, cutoffs, or hostel..."
                value={enquiryForm.message}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })}
                className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white h-20"
              />
              {enquiryStatus && <p className="text-xs text-[#35d0c0]">{enquiryStatus}</p>}
              <button type="submit" className="btn w-full justify-center">
                Submit Enquiry →
              </button>
            </form>
          </div>
        </div>
      )}

      <BelowListingSeoBlock
        pageKey={mode === 'boarding_school' ? 'boarding_school' : (section || 'colleges')}
        state={state}
        city={city}
        landingSlug={landingSlug}
        initialSeo={initialSeo}
      />
      <SiteFooter />
    </div>
  );
};

