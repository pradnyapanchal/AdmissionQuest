'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, CollegeItem, BoardingSchoolItem } from '@/lib/api';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TicketCard } from '@/components/TicketCard';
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
  const gender = searchParams.get('gender') || '';
  const boardingType = searchParams.get('boarding_type') || '';
  const maxFee = searchParams.get('max_fee') || '';
  const budget = searchParams.get('budget') || '';
  const ordering = searchParams.get('ordering') || '';
  const page = Number(searchParams.get('page') || 1);
  const totalPages = Math.max(1, Math.ceil(count / 20));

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
    if (gender) params.set('gender', gender);
    if (boardingType) params.set('boarding_type', boardingType);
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
    ['accreditation', accreditation],
    ['board', board],
    ['gender', gender],
    ['boarding_type', boardingType],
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
      className="min-h-screen bg-[#040d1a] text-[#e8f0fb]"
      style={{
        backgroundImage:
          'linear-gradient(180deg, rgba(4, 13, 26, 0.72) 0%, rgba(7, 20, 44, 0.86) 55%, rgba(4, 13, 26, 0.94) 100%), url(/listing-bg.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed',
      }}
    >
      <header className="nv" style={{ position: 'sticky', top: 0, zIndex: 40 }}>
        <Link className="logo" href="/">
          <img className="lg-mark" src="/logo.png" alt="AdmissionQuest" width={83} height={42} />
          <span>
            Admission<b>Quest</b>
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/colleges?section=management" className="text-sm text-[#9db0ca] hover:text-[#35d0c0]">
            Management
          </Link>
          <Link href="/colleges?section=engineering" className="text-sm text-[#9db0ca] hover:text-[#35d0c0]">
            Engineering
          </Link>
          <Link href="/boarding-schools" className="text-sm text-[#9db0ca] hover:text-[#35d0c0]">
            Boarding Schools
          </Link>
        </div>
      </header>

      <main className="w-full px-4 md:px-8 py-8">
        <div className="max-w-[1440px] mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Breadcrumbs items={breadcrumbItems} />
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#8cafeb]/25 bg-[#08162a] text-xs font-semibold text-[#dbe7ff] hover:border-[#3d7bff] transition cursor-pointer"
            >
              &larr; Back
            </button>
          </div>

          {/* PAGE HEADER */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className="text-xl md:text-2xl font-bold text-left leading-tight text-white xl:whitespace-nowrap xl:truncate">
                {dynamicSeo.title} ({count.toLocaleString('en-IN')})
              </h1>
              <p className="text-sm leading-relaxed text-[#9db0ca]">
                {initialSeo?.seo_description || dynamicSeo.description}
              </p>
            </div>
            <span className="text-xs md:text-sm text-[#9db0ca] tabular-nums shrink-0">
              Showing {items.length} of {count.toLocaleString('en-IN')} · Page {page} of {totalPages}
            </span>
          </div>

          {/* STICKY FULL-WIDTH TOP FILTER BAR */}
          <div className="sticky top-[62px] z-30 bg-[#07152e]/82 backdrop-blur-md border-y border-[#3d7bff]/28 py-3 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              <input
                type="search"
                value={search}
                onChange={(e) => updateParam('search', e.target.value)}
                placeholder="Search by Name..."
                className="col-span-2 sm:col-span-2 lg:col-span-1 bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#35d0c0]"
              />
              <input
                type="text"
                value={state}
                onChange={(e) => updateParam('state', e.target.value)}
                placeholder="State (e.g. Karnataka)"
                className="bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#35d0c0]"
              />
              <input
                type="text"
                value={city}
                onChange={(e) => updateParam('city', e.target.value)}
                placeholder="City (e.g. Bengaluru)"
                className="bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#35d0c0]"
              />
              <select
                value={ownership}
                onChange={(e) => updateParam('ownership', e.target.value)}
                className="bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none"
              >
                <option value="">Ownership</option>
                <option value="Private">Private</option>
                <option value="Public">Public / Govt</option>
              </select>

              {mode === 'boarding_school' ? (
                <>
                  <select
                    value={board}
                    onChange={(e) => updateParam('board', e.target.value)}
                    className="bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="">Board</option>
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="IB">IB</option>
                    <option value="IGCSE">IGCSE</option>
                  </select>
                  <select
                    value={gender}
                    onChange={(e) => updateParam('gender', e.target.value)}
                    className="bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="">Gender</option>
                    <option value="Co-ed">Co-ed</option>
                    <option value="Boys">Boys</option>
                    <option value="Girls">Girls</option>
                  </select>
                </>
              ) : (
                <>
                  <input
                    type="text"
                    value={course}
                    onChange={(e) => updateParam('course', e.target.value)}
                    placeholder="Degree (B.Tech, MBA)"
                    className="bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                  <input
                    type="text"
                    value={exam}
                    onChange={(e) => updateParam('exam', e.target.value)}
                    placeholder="Exam (JEE, CAT, KCET)"
                    className="bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </>
              )}

              <select
                value={ordering}
                onChange={(e) => updateParam('ordering', e.target.value)}
                className="bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white outline-none"
              >
                <option value="">Sort: Recommended</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="-rating">Sort: Highest Rated</option>
                {mode !== 'boarding_school' && (
                  <>
                    <option value="-highest_package_lpa">Sort: Highest Package</option>
                    <option value="-average_package_lpa">Sort: Average Package</option>
                  </>
                )}
                <option value="-established_year">Sort: Newest Est.</option>
              </select>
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
                      className="px-2.5 py-1 rounded-full bg-[#3d7bff]/20 border border-[#3d7bff]/40 text-[#cfe0ff] hover:bg-[#3d7bff]/35"
                    >
                      {v} ×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs text-[#35d0c0] hover:underline font-medium"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>

          {/* 12-COLUMN GRID: 3-COL LEFT RAIL + 9-COL FULL-WIDTH RESULTS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT FILTER RAIL */}
            <aside className="lg:col-span-3 lg:border-r lg:border-[#3d7bff]/22 lg:pr-6 py-2 space-y-5 bg-transparent lg:sticky lg:top-[160px]">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-semibold border-l-4 border-[#35d0c0] pl-3">Filters</h2>
                {activeFilters.length > 0 && (
                  <button type="button" onClick={clearAllFilters} className="text-xs text-[#35d0c0] hover:underline">
                    Reset
                  </button>
                )}
              </div>

              {mode !== 'boarding_school' && (
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#9db0ca] mb-2">Stream / Section</label>
                  <div className="flex flex-col gap-1.5 text-sm">
                    {[
                      ['', 'All Colleges'],
                      ['engineering', 'Engineering'],
                      ['management', 'Management'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateParam('section', val)}
                        className={`text-left px-3 py-1.5 rounded-lg border ${
                          section === val
                            ? 'bg-[#3d7bff]/20 border-[#3d7bff] text-white'
                            : 'bg-[#040d1a]/60 border-[#8cafeb]/15 text-[#9db0ca] hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#9db0ca] mb-2">
                  {mode === 'boarding_school' ? 'Boarding Type' : 'Specialization / Specialty'}
                </label>
                {mode === 'boarding_school' ? (
                  <select
                    value={boardingType}
                    onChange={(e) => updateParam('boarding_type', e.target.value)}
                    className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
                  >
                    <option value="">All Types</option>
                    <option value="Full Boarding">Full Boarding</option>
                    <option value="Day Boarding">Day Boarding</option>
                    <option value="Weekly Boarding">Weekly Boarding</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={specialty}
                    onChange={(e) => updateParam('specialty', e.target.value)}
                    placeholder="e.g. Artificial Intelligence, Finance"
                    className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
                  />
                )}
              </div>

              {mode !== 'boarding_school' && (
                <>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#9db0ca] mb-2">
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

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#9db0ca] mb-2">Accreditation</label>
                    <div className="flex flex-wrap gap-1.5">
                      {['NAAC', 'NBA', 'AICTE', 'UGC'].map((acc) => (
                        <button
                          key={acc}
                          type="button"
                          onClick={() => updateParam('accreditation', accreditation === acc ? '' : acc)}
                          className={`px-2.5 py-1 rounded-md text-xs border ${
                            accreditation === acc
                              ? 'bg-[#35d0c0]/20 border-[#35d0c0] text-[#35d0c0]'
                              : 'bg-[#040d1a] border-[#8cafeb]/20 text-[#9db0ca]'
                          }`}
                        >
                          {acc}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#9db0ca] mb-2">Budget Bracket</label>
                <select
                  value={budget}
                  onChange={(e) => updateParam('budget', e.target.value)}
                  className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="">All Budgets</option>
                  <option value="under_1l">Under ₹1 Lakh / yr</option>
                  <option value="1_3l">₹1L – ₹3L / yr</option>
                  <option value="3l_plus">₹3L+ / yr</option>
                </select>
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
                      exams={item.entrance_exams}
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
    </div>
  );
};

