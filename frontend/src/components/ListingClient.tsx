'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, CollegeItem, BoardingSchoolItem } from '@/lib/api';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TicketCard } from '@/components/TicketCard';
import { SiteFooter } from '@/components/SiteFooter';
import { buildListingSEO } from '@/lib/seo';

export const ListingClient: React.FC<{
  mode?: 'colleges' | 'boarding_school';
  initialSeo?: { seo_title?: string; seo_description?: string } | null;
}> = ({ mode = 'colleges', initialSeo }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<(CollegeItem | BoardingSchoolItem)[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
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
  }>({});

  const section = mode === 'boarding_school' ? 'boarding_school' : searchParams.get('section') || '';
  const search = searchParams.get('search') || '';
  const state = searchParams.get('state') || '';
  const city = searchParams.get('city') || '';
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

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (val) next.set(key, val);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    const base = mode === 'boarding_school' ? '/boarding-schools' : '/colleges';
    router.push(`${base}?${next.toString()}`);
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
      className="min-h-screen bg-[#061329] text-[#e8f0fb]"
      style={{
        fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
        backgroundColor: '#061329',
        backgroundImage: [
          'radial-gradient(640px 460px at 8% 42%, rgba(56, 189, 248, 0.2), transparent 65%)',
          'radial-gradient(620px 440px at 88% 18%, rgba(37, 99, 235, 0.18), transparent 65%)',
          'radial-gradient(540px 420px at 55% 88%, rgba(20, 184, 166, 0.12), transparent 65%)',
          'linear-gradient(to right, rgba(96, 165, 250, 0.13) 1px, transparent 1px)',
          'linear-gradient(to bottom, rgba(96, 165, 250, 0.13) 1px, transparent 1px)',
          `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'%3E%3Cg fill='%237dd3fc' fill-opacity='0.38'%3E%3Ccircle cx='18' cy='28' r='1.3'/%3E%3Ccircle cx='74' cy='52' r='1'/%3E%3Ccircle cx='138' cy='24' r='1.5'/%3E%3Ccircle cx='192' cy='68' r='1.1'/%3E%3Ccircle cx='44' cy='112' r='1.6'/%3E%3Ccircle cx='108' cy='96' r='1'/%3E%3Ccircle cx='164' cy='128' r='1.4'/%3E%3Ccircle cx='206' cy='154' r='1.2'/%3E%3Ccircle cx='28' cy='178' r='1.1'/%3E%3Ccircle cx='88' cy='196' r='1.5'/%3E%3Ccircle cx='148' cy='182' r='1'/%3E%3Ccircle cx='198' cy='208' r='1.3'/%3E%3C/g%3E%3C/svg%3E")`,
          'linear-gradient(180deg, #071936 0%, #061329 52%, #040d1c 100%)',
        ].join(', '),
        backgroundSize: 'auto, auto, auto, 44px 44px, 44px 44px, 220px 220px, auto',
        backgroundAttachment: 'fixed',
      }}
    >
      <header className="nv" style={{ position: 'sticky', top: 0, zIndex: 40 }}>
        <Link className="logo shrink-0" href="/">
          <img className="lg-mark" src="/logo.png" alt="AdmissionQuest" width={83} height={42} />
          <span>
            Admission<b>Quest</b>
          </span>
        </Link>
        <div className="hidden sm:flex items-center gap-4">
          <Link href="/colleges?section=management" className="text-sm text-[#9db0ca] hover:text-[#35d0c0] whitespace-nowrap">
            Management
          </Link>
          <Link href="/colleges?section=engineering" className="text-sm text-[#9db0ca] hover:text-[#35d0c0] whitespace-nowrap">
            Engineering
          </Link>
          <Link href="/boarding-schools" className="text-sm text-[#9db0ca] hover:text-[#35d0c0] whitespace-nowrap">
            Boarding Schools
          </Link>
        </div>
        <Link href="/boarding-schools" className="sm:hidden text-xs font-medium text-[#35d0c0] whitespace-nowrap">
          Schools &rarr;
        </Link>
      </header>

      <main className="w-full px-3 sm:px-4 md:px-8 py-4 sm:py-6 md:py-8">
        <div className="max-w-[1440px] mx-auto space-y-4 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-xs">
            <Breadcrumbs items={breadcrumbItems} />
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#93c5fd]/75 bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] text-xs font-semibold text-white shadow-[0_4px_14px_rgba(37,99,235,0.45)] hover:brightness-110 transition cursor-pointer"
            >
              &larr; Back
            </button>
          </div>

          {/* PAGE HEADER WITH EXPANDABLE "MORE" DESCRIPTION */}
          <div className="flex flex-wrap items-end justify-between gap-2 sm:gap-4">
            <div className="space-y-1 flex-1 min-w-0">
              <h1
                className="text-base sm:text-xl md:text-2xl font-bold text-left leading-snug text-white xl:whitespace-nowrap xl:truncate"
                style={{ fontFamily: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif' }}
              >
                {dynamicSeo.title} ({count.toLocaleString('en-IN')})
              </h1>
              {(() => {
                const descText = initialSeo?.seo_description || dynamicSeo.description || '';
                const isLong = descText.length > 75;
                return (
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <p className="text-xs sm:text-sm leading-relaxed text-[#cfe0ff]/90">
                      {showFullDesc || !isLong ? descText : `${descText.slice(0, 75).trim()}…`}
                    </p>
                    {isLong && (
                      <button
                        type="button"
                        onClick={() => setShowFullDesc((v) => !v)}
                        className="text-[11px] sm:text-xs font-semibold text-[#35d0c0] hover:text-white transition cursor-pointer shrink-0"
                      >
                        {showFullDesc ? 'Less ▴' : 'More ▾'}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
            <span className="text-[11px] sm:text-xs text-[#cfe0ff]/80 tabular-nums shrink-0">
              Showing {items.length} of {count.toLocaleString('en-IN')} · Page {page} of {totalPages}
            </span>
          </div>

          {/* STICKY UPPER FILTER BAR — USER-FRIENDLY, MOBILE-RESPONSIVE PILL LAYOUT */}
          <div className="sticky top-[58px] sm:top-[62px] z-30 bg-[#061329]/88 backdrop-blur-md border-y border-[#3d7bff]/30 py-2.5 sm:py-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* Search pill */}
              <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-[190px] sm:max-w-[260px]">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => updateParam('search', e.target.value)}
                  placeholder="Search college or school..."
                  className="w-full bg-[#0a1d3d]/90 border border-[#3d7bff]/35 rounded-full px-3.5 py-1.5 text-xs sm:text-sm text-white placeholder-[#8cafeb]/70 outline-none focus:border-[#35d0c0]"
                />
              </div>

              {/* Mobile Filters Toggle Button */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0e2247] border border-[#3d7bff]/40 text-xs font-medium text-[#dbeafe] cursor-pointer"
              >
                <span>{mobileFiltersOpen ? 'Hide Filters ▴' : 'Filters ▾'}</span>
              </button>

              {/* Segmented Stream / Board pill buttons */}
              {mode !== 'boarding_school' ? (
                <div className="inline-flex items-center rounded-full bg-[#081733]/90 p-0.5 border border-[#3d7bff]/25">
                  {[
                    ['', 'All'],
                    ['engineering', 'Engineering'],
                    ['management', 'Management'],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateParam('section', val)}
                      className={`px-2.5 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                        section === val
                          ? 'bg-[#2563eb] text-white shadow-sm'
                          : 'text-[#b7ccf0] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : (
                facets.boards &&
                facets.boards.length > 0 && (
                  <div className="inline-flex flex-wrap items-center rounded-full bg-[#081733]/90 p-0.5 border border-[#3d7bff]/25">
                    <button
                      type="button"
                      onClick={() => updateParam('board', '')}
                      className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-medium transition cursor-pointer ${
                        !board ? 'bg-[#2563eb] text-white' : 'text-[#b7ccf0] hover:text-white'
                      }`}
                    >
                      All Boards
                    </button>
                    {facets.boards.slice(0, 5).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => updateParam('board', board === b ? '' : b)}
                        className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-medium transition cursor-pointer ${
                          board === b ? 'bg-[#2563eb] text-white' : 'text-[#b7ccf0] hover:text-white'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                )
              )}

              {/* Quick DB-backed dropdown pills — clean 2-col grid on mobile, inline on sm+ */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto sm:flex-1">
                {mode !== 'boarding_school' && facets.degrees && facets.degrees.length > 0 && (
                  <select
                    value={course}
                    onChange={(e) => updateParam('course', e.target.value)}
                    aria-label="Filter by Degree"
                    className="w-full sm:w-auto sm:max-w-[180px] truncate bg-[#0a1d3d] border border-[#3d7bff]/35 hover:border-[#35d0c0]/70 rounded-full px-3 py-1.5 text-[11px] sm:text-xs text-white outline-none cursor-pointer transition"
                  >
                    <option value="" className="bg-[#08162a] text-white">Degree: All</option>
                    {facets.degrees.map((d) => (
                      <option key={d} value={d} title={d} className="bg-[#08162a] text-white">
                        {shortOpt(d, 28)}
                      </option>
                    ))}
                  </select>
                )}

                {mode !== 'boarding_school' && facets.exams && facets.exams.length > 0 && (
                  <select
                    value={exam}
                    onChange={(e) => updateParam('exam', e.target.value)}
                    aria-label="Filter by Entrance Exam"
                    className="w-full sm:w-auto sm:max-w-[175px] truncate bg-[#0a1d3d] border border-[#3d7bff]/35 hover:border-[#35d0c0]/70 rounded-full px-3 py-1.5 text-[11px] sm:text-xs text-white outline-none cursor-pointer transition"
                  >
                    <option value="" className="bg-[#08162a] text-white">Exam: All</option>
                    {facets.exams.map((ex) => (
                      <option key={ex} value={ex} title={ex} className="bg-[#08162a] text-white">
                        {shortOpt(ex, 26)}
                      </option>
                    ))}
                  </select>
                )}

                {mode === 'boarding_school' && facets.gender_types && facets.gender_types.length > 0 && (
                  <select
                    value={gender}
                    onChange={(e) => updateParam('gender_type', e.target.value)}
                    aria-label="Filter by Gender"
                    className="w-full sm:w-auto sm:max-w-[155px] truncate bg-[#0a1d3d] border border-[#3d7bff]/35 hover:border-[#35d0c0]/70 rounded-full px-3 py-1.5 text-[11px] sm:text-xs text-white outline-none cursor-pointer transition"
                  >
                    <option value="" className="bg-[#08162a] text-white">Gender: All</option>
                    {facets.gender_types.map((g) => (
                      <option key={g} value={g} className="bg-[#08162a] text-white">
                        {g}
                      </option>
                    ))}
                  </select>
                )}

                {/* Sort selector pushed right on desktop */}
                <select
                  value={ordering}
                  onChange={(e) => updateParam('ordering', e.target.value)}
                  aria-label="Sort institutions"
                  className="col-span-2 sm:col-span-1 sm:ml-auto w-full sm:w-auto sm:max-w-[190px] truncate bg-[#0a1d3d] border border-[#3d7bff]/35 hover:border-[#35d0c0]/70 rounded-full px-3 py-1.5 text-[11px] sm:text-xs text-white outline-none cursor-pointer transition"
                >
                  <option value="" className="bg-[#08162a] text-white">Sort: Recommended</option>
                  <option value="name" className="bg-[#08162a] text-white">Sort: Name (A–Z)</option>
                  <option value="-rating" className="bg-[#08162a] text-white">Sort: Highest Rated</option>
                  {mode !== 'boarding_school' && (
                    <>
                      <option value="-highest_package_lpa" className="bg-[#08162a] text-white">Sort: Highest Package</option>
                      <option value="-average_package_lpa" className="bg-[#08162a] text-white">Sort: Average Package</option>
                    </>
                  )}
                  <option value="-established_year" className="bg-[#08162a] text-white">Sort: Newest Est.</option>
                </select>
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

          {/* 12-COLUMN GRID: 3-COL LEFT RAIL + 9-COL FULL-WIDTH RESULTS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT FILTER RAIL — CLEARLY VISIBLE, SLIDING STICKY, DATABASE-DRIVEN FACETS */}
            <aside
              className={`${
                mobileFiltersOpen ? 'block' : 'hidden'
              } lg:block lg:col-span-3 bg-[#06152d]/88 backdrop-blur-md border border-[#3d7bff]/35 rounded-xl p-4 lg:rounded-xl lg:px-5 lg:py-4 space-y-4 lg:sticky lg:top-[132px] lg:max-h-[calc(100vh-148px)] lg:overflow-y-auto shadow-[0_8px_28px_rgba(4,13,26,0.45)]`}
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
                    <option value="" className="bg-[#08162a]">All States ({facets.states.length})</option>
                    {facets.states.map((st) => (
                      <option key={st} value={st} className="bg-[#08162a]">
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
                    <option value="" className="bg-[#08162a]">All Cities ({facets.cities.length})</option>
                    {facets.cities.map((ct) => (
                      <option key={ct} value={ct} className="bg-[#08162a]">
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
                    <option value="" className="bg-[#08162a]">All Ownerships ({facets.ownerships.length})</option>
                    {facets.ownerships.map((own) => (
                      <option key={own} value={own} className="bg-[#08162a]">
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
                        <option value="" className="bg-[#08162a]">All Classes</option>
                        {facets.classes.map((cl) => (
                          <option key={cl} value={cl} className="bg-[#08162a]">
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
                    ['under_1l', 'Under ₹1 Lakh / yr'],
                    ['1_3l', '₹1L – ₹3L / yr'],
                    ['3l_plus', '₹3L+ / yr'],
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
                      className="rounded-2xl bg-[#08162a] border border-[#8cafeb]/15 p-5 space-y-4"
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
                <div className="empty">
                  No institutions match your filters yet.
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
                      establishedYear={item.established_year}
                      gradesOffered={item.grades_offered}
                      genderType={item.gender_type}
                      medium={item.medium_of_instruction}
                      shortDescription={item.short_description}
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
                      establishedYear={item.established_year}
                      accreditation={item.accreditation}
                      exams={item.exams}
                      highestPackageLpa={item.highest_package_lpa}
                      averagePackageLpa={item.average_package_lpa}
                      coursesCount={item.courses_count}
                      bestRank={item.best_rank}
                      shortDescription={item.short_description}
                    />
                  )
                )}
              </div>

              {/* PAGINATION */}
              <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateParam('page', String(page - 1))}
                  className="btn o disabled:opacity-40"
                >
                  &larr; Previous
                </button>
                {Array.from({ length: Math.min(7, totalPages) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => updateParam('page', String(p))}
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium tabular-nums ${
                      p === page ? 'bg-[#3d7bff] text-white' : 'bg-[#08162a] border border-[#8cafeb]/20 text-[#9db0ca]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => updateParam('page', String(page + 1))}
                  className="btn o disabled:opacity-40"
                >
                  Next →
                </button>
              </nav>
            </div>
          </div>
        </div>
      </main>

      {/* APPLY / ENQUIRY MODAL */}
      {enquiryTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#08162a] border border-[#8cafeb]/30 rounded-2xl p-6 max-w-md w-full space-y-4">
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

      <SiteFooter />
    </div>
  );
};

