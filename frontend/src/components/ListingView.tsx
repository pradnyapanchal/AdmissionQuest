'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Category, CourseLevel, Institution } from '@/types';
import { filterInstitutions } from '@/data/filterService';
import ResultCard from './ResultCard';
import '@/app/listing_styles.css';

interface Props {
  initialCategory: Category;
  initialState?: string;
  initialCity?: string;
  customTitle?: string;
}

const LV: Record<string, string> = {
  undergraduate: 'Undergraduate',
  postgraduate: 'Postgraduate',
  diploma: 'Diploma',
  doctoral: 'Doctoral'
};

export default function ListingView({
  initialCategory,
  initialState,
  initialCity,
  customTitle,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Mobile filter drawer state
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Read URL search params
  const currentCategory = initialCategory;
  const currentState = initialState || searchParams.get('state') || '';
  const currentCity = initialCity || searchParams.get('city') || '';
  const currentSort = (searchParams.get('sort') || 'relevance') as any;
  const currentPage = searchParams.get('page') ? Number(searchParams.get('page')) : 1;

  // Level filter: comma-separated
  const levelParam = searchParams.get('level') || '';
  const selectedLevels: CourseLevel[] = useMemo(() => {
    if (!levelParam) return [];
    return levelParam.split(',').filter(Boolean) as CourseLevel[];
  }, [levelParam]);

  const doctoralMode = searchParams.get('doctoralMode') || '';
  const currentBranch = searchParams.get('branch') || '';
  const currentProgramme = searchParams.get('programme') || '';
  const currentExam = searchParams.get('exam') || '';
  const currentBoard = searchParams.get('board') || '';
  const currentGender = searchParams.get('gender') || '';
  const currentOwnership = searchParams.get('ownership') || '';
  const currentRating = searchParams.get('minRating') ? Number(searchParams.get('minRating')) : 0;
  const currentFee = searchParams.get('fee') || '';
  const verifiedOnly = searchParams.get('verified') === 'true';
  const admissionsOpenOnly = searchParams.get('admissionsOpen') === 'true';
  const hostelOnly = searchParams.get('hostel') === 'true';
  const searchQuery = searchParams.get('search') || searchParams.get('q') || '';

  const isBoarding = currentCategory === 'boarding_school';
  const isEngineering = currentCategory === 'engineering_college';
  const isManagement = currentCategory === 'management_college';

  // Fee bounds mapping
  let minFeeNum: number | undefined;
  let maxFeeNum: number | undefined;
  if (currentFee === 'u1') {
    maxFeeNum = 100000;
  } else if (currentFee === '1-3') {
    minFeeNum = 100000;
    maxFeeNum = 300000;
  } else if (currentFee === '3-5') {
    minFeeNum = 300000;
    maxFeeNum = 500000;
  } else if (currentFee === '5p') {
    minFeeNum = 500000;
  }

  // Update query params helper
  const updateQueryParams = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([k, v]) => {
      if (v === null || v === '') {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    });
    // Reset to page 1 whenever filters change, unless page itself is updated
    if (!('page' in newParams)) {
      params.delete('page');
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    router.push(`${pathname}${query}`, { scroll: false });
  };

  // Run filter
  const filterResult = useMemo(() => {
    return filterInstitutions({
      category: currentCategory,
      state: currentState || undefined,
      city: currentCity || undefined,
      level: selectedLevels.length ? selectedLevels : undefined,
      doctoralMode: doctoralMode || undefined,
      branch: currentBranch || undefined,
      programme: currentProgramme || undefined,
      exam: currentExam || undefined,
      board: currentBoard || undefined,
      gender: currentGender || undefined,
      minFee: minFeeNum,
      maxFee: maxFeeNum,
      ownership: currentOwnership || undefined,
      minRating: currentRating || undefined,
      verifiedOnly,
      admissionsOpenOnly,
      hostelOnly,
      search: searchQuery || undefined,
      sort: currentSort,
      page: currentPage,
      limit: 6
    });
  }, [
    currentCategory,
    currentState,
    currentCity,
    selectedLevels,
    doctoralMode,
    currentBranch,
    currentProgramme,
    currentExam,
    currentBoard,
    currentGender,
    minFeeNum,
    maxFeeNum,
    currentOwnership,
    currentRating,
    verifiedOnly,
    admissionsOpenOnly,
    hostelOnly,
    searchQuery,
    currentSort,
    currentPage
  ]);

  const { institutions: results, total, totalPages, facetCounts } = filterResult;

  // Level counts from facetCounts
  const levelCountMap = facetCounts?.levels || {};

  // Active chips calculation
  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];

    if (currentState) {
      chips.push({
        key: 'state',
        label: `State: ${currentState}`,
        onRemove: () => updateQueryParams({ state: null, city: null })
      });
    }
    if (currentCity) {
      chips.push({
        key: 'city',
        label: `City: ${currentCity}`,
        onRemove: () => updateQueryParams({ city: null })
      });
    }
    selectedLevels.forEach(lvl => {
      chips.push({
        key: `lvl-${lvl}`,
        label: `Level: ${LV[lvl] || lvl}`,
        onRemove: () => {
          const next = selectedLevels.filter(x => x !== lvl);
          updateQueryParams({ level: next.length ? next.join(',') : null });
        }
      });
    });
    if (doctoralMode) {
      chips.push({
        key: 'docMode',
        label: `Mode: ${doctoralMode}`,
        onRemove: () => updateQueryParams({ doctoralMode: null })
      });
    }
    if (currentBranch) {
      chips.push({
        key: 'branch',
        label: `Branch: ${currentBranch}`,
        onRemove: () => updateQueryParams({ branch: null })
      });
    }
    if (currentProgramme) {
      chips.push({
        key: 'programme',
        label: `Prog: ${currentProgramme}`,
        onRemove: () => updateQueryParams({ programme: null })
      });
    }
    if (currentExam) {
      chips.push({
        key: 'exam',
        label: `Exam: ${currentExam}`,
        onRemove: () => updateQueryParams({ exam: null })
      });
    }
    if (currentFee) {
      const feeLabels: Record<string, string> = {
        u1: 'Under 1 lakh',
        '1-3': '1 to 3 lakh',
        '3-5': '3 to 5 lakh',
        '5p': '5 lakh+'
      };
      chips.push({
        key: 'fee',
        label: `Fee: ${feeLabels[currentFee] || currentFee}`,
        onRemove: () => updateQueryParams({ fee: null })
      });
    }
    if (currentRating > 0) {
      chips.push({
        key: 'rating',
        label: `Rating: ${currentRating}★+`,
        onRemove: () => updateQueryParams({ minRating: null })
      });
    }
    if (currentBoard) {
      chips.push({
        key: 'board',
        label: `Board: ${currentBoard}`,
        onRemove: () => updateQueryParams({ board: null })
      });
    }
    if (currentGender) {
      chips.push({
        key: 'gender',
        label: `Gender: ${currentGender}`,
        onRemove: () => updateQueryParams({ gender: null })
      });
    }
    if (searchQuery) {
      chips.push({
        key: 'q',
        label: `Search: "${searchQuery}"`,
        onRemove: () => updateQueryParams({ search: null, q: null })
      });
    }
    return chips;
  }, [
    currentState,
    currentCity,
    selectedLevels,
    doctoralMode,
    currentBranch,
    currentProgramme,
    currentExam,
    currentFee,
    currentRating,
    currentBoard,
    currentGender,
    searchQuery
  ]);

  const clearAllFilters = () => {
    router.push(pathname, { scroll: false });
  };

  const categoryName = isBoarding
    ? 'Boarding Schools'
    : isEngineering
    ? 'Engineering Colleges'
    : 'Management Colleges';

  const title = customTitle || `${categoryName}${currentCity ? ` in ${currentCity}` : currentState ? ` in ${currentState}` : ''}`;

  return (
    <div className={`wrap c-${isBoarding ? 'board' : isManagement ? 'mgmt' : 'eng'}`} style={{ paddingTop: '80px', minHeight: '100vh' }}>
      {/* 1. Category Switcher Bar */}
      <div id="catbar">
        <div className="tb">
          <Link
            href="/engineering-colleges"
            className={isEngineering ? 'on' : ''}
          >
            Engineering Colleges
          </Link>
          <Link
            href="/management-colleges"
            className={isManagement ? 'on' : ''}
          >
            Management Colleges
          </Link>
          <Link
            href="/boarding-schools"
            className={isBoarding ? 'on' : ''}
          >
            Boarding Schools
          </Link>
        </div>
      </div>

      {/* 2. Back Button & Breadcrumbs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', margin: '20px 0 10px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              window.history.back();
            } else {
              router.push('/');
            }
          }}
          className="btn-back"
          aria-label="Back to previous page"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          <span>Back</span>
        </button>

        <div className="crumb" style={{ padding: 0, margin: 0 }}>
          <Link href="/">Home</Link> / <span>{categoryName}</span>
          {currentState && (
            <>
              {' '} / <button type="button" onClick={() => updateQueryParams({ city: null })}>{currentState}</button>
            </>
          )}
          {currentCity && (
            <>
              {' '} / <span>{currentCity}</span>
            </>
          )}
        </div>
      </div>

      {/* 3. Title & Sort Bar */}
      <div className="titlebar">
        <div>
          <h1>{title}</h1>
          <p id="cnt" aria-live="polite" style={{ marginTop: '4px' }}>
            <b>{total}</b> {total === 1 ? 'result' : 'results'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn fbtn"
            id="fopen"
            type="button"
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          >
            Filters {activeChips.length > 0 ? `(${activeChips.length})` : ''}
          </button>

          <label className="sort">
            Sort by
            <select
              id="sort"
              value={currentSort}
              onChange={e => updateQueryParams({ sort: e.target.value })}
            >
              <option value="relevance">Relevance</option>
              <option value="fee-asc">Fee: low to high</option>
              <option value="fee-desc">Fee: high to low</option>
              <option value="rating">Rating</option>
              <option value="rank">Ranking</option>
              {!isBoarding && <option value="placement">Placement</option>}
            </select>
          </label>
        </div>
      </div>

      {/* Shareable Address pill matching listing_v2.html */}
      <div
        className="addr"
        title="Every filter is kept in the page address so the page can be shared"
      >
        {pathname}{searchParams.toString() ? `?${searchParams.toString()}` : ''}
      </div>

      {/* 4. Main Two-Column Layout */}
      <div className="layout">
        {/* FILTERS ASIDE */}
        <aside className={`flt ${mobileFilterOpen ? 'open' : ''}`} id="flt" aria-label="Filters">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0 }}>Filters</h3>
            {mobileFilterOpen && (
              <button
                type="button"
                className="btn o"
                style={{ padding: '4px 12px', fontSize: '.8rem' }}
                onClick={() => setMobileFilterOpen(false)}
              >
                Close ✕
              </button>
            )}
          </div>

          {/* State & City */}
          <div className="fg">
            <label className="lab">
              State
              <select
                value={currentState}
                onChange={e => updateQueryParams({ state: e.target.value || null, city: null })}
              >
                <option value="">All states</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Uttarakhand">Uttarakhand</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Telangana">Telangana</option>
                <option value="Delhi">Delhi</option>
                <option value="Rajasthan">Rajasthan</option>
              </select>
            </label>

            <label className="lab" style={{ marginTop: '8px' }}>
              City
              <select
                value={currentCity}
                onChange={e => updateQueryParams({ city: e.target.value || null })}
              >
                <option value="">All cities</option>
                {currentState === 'Karnataka' && (
                  <>
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Mysuru">Mysuru</option>
                    <option value="Mangaluru">Mangaluru</option>
                  </>
                )}
                {currentState === 'Maharashtra' && (
                  <>
                    <option value="Pune">Pune</option>
                    <option value="Mumbai">Mumbai</option>
                  </>
                )}
                {currentState === 'Uttarakhand' && (
                  <option value="Dehradun">Dehradun</option>
                )}
                {currentState === 'Tamil Nadu' && (
                  <>
                    <option value="Chennai">Chennai</option>
                    <option value="Ooty">Ooty</option>
                  </>
                )}
                {currentState === 'Telangana' && (
                  <option value="Hyderabad">Hyderabad</option>
                )}
                {currentState === 'Delhi' && (
                  <option value="Delhi">Delhi</option>
                )}
                {currentState === 'Rajasthan' && (
                  <option value="Jaipur">Jaipur</option>
                )}
                {!currentState && (
                  <>
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Pune">Pune</option>
                    <option value="Dehradun">Dehradun</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Jaipur">Jaipur</option>
                    <option value="Mysuru">Mysuru</option>
                    <option value="Ooty">Ooty</option>
                  </>
                )}
              </select>
            </label>
          </div>

          {/* Fee per year */}
          <div className="fg">
            <b>Fee per year</b>
            {[
              { val: '', label: 'Any' },
              { val: 'u1', label: 'Under 1 lakh' },
              { val: '1-3', label: '1 to 3 lakh' },
              { val: '3-5', label: '3 to 5 lakh' },
              { val: '5p', label: '5 lakh and above' }
            ].map(f => (
              <label key={f.val} className="o">
                <input
                  type="radio"
                  name="r-fee"
                  checked={currentFee === f.val}
                  onChange={() => updateQueryParams({ fee: f.val || null })}
                />
                {f.label}
              </label>
            ))}
          </div>

          {/* Rating */}
          <div className="fg">
            <b>Rating</b>
            {[
              { val: 0, label: 'Any' },
              { val: 3, label: '3 and above' },
              { val: 4, label: '4 and above' },
              { val: 4.5, label: '4.5 and above' }
            ].map(r => (
              <label key={r.val} className="o">
                <input
                  type="radio"
                  name="r-rating"
                  checked={currentRating === r.val}
                  onChange={() => updateQueryParams({ minRating: r.val > 0 ? String(r.val) : null })}
                />
                {r.label}
              </label>
            ))}
          </div>

          {/* BOARDING SPECIFIC FILTERS */}
          {isBoarding ? (
            <>
              <div className="fg">
                <b>Board</b>
                {['CBSE', 'ICSE/ISC', 'IGCSE', 'IB', 'State'].map(b => (
                  <label key={b} className="o">
                    <input
                      type="checkbox"
                      checked={currentBoard === b}
                      onChange={e => updateQueryParams({ board: e.target.checked ? b : null })}
                    />
                    {b}
                  </label>
                ))}
              </div>

              <div className="fg">
                <b>Gender</b>
                {[
                  { val: '', label: 'Any' },
                  { val: 'Boys', label: 'Boys' },
                  { val: 'Girls', label: 'Girls' },
                  { val: 'Co-ed', label: 'Co-ed' }
                ].map(g => (
                  <label key={g.val} className="o">
                    <input
                      type="radio"
                      name="r-gender"
                      checked={currentGender === g.val}
                      onChange={() => updateQueryParams({ gender: g.val || null })}
                    />
                    {g.label}
                  </label>
                ))}
              </div>
            </>
          ) : (
            /* COLLEGE SPECIFIC FILTERS */
            <>
              {/* Level Group */}
              <div className="fg">
                <b>Level</b>
                {(['undergraduate', 'postgraduate', 'diploma', 'doctoral'] as CourseLevel[]).map(lvl => {
                  const checked = selectedLevels.includes(lvl);
                  const count = levelCountMap[lvl] || 0;
                  return (
                    <label key={lvl} className="o">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={e => {
                          let next: CourseLevel[];
                          if (e.target.checked) {
                            next = [...selectedLevels, lvl];
                          } else {
                            next = selectedLevels.filter(x => x !== lvl);
                          }
                          updateQueryParams({ level: next.length ? next.join(',') : null });
                        }}
                      />
                      {LV[lvl]}
                      {count > 0 && <span className="n">{count}</span>}
                    </label>
                  );
                })}

                {/* Doctoral Mode Pill filter */}
                {selectedLevels.includes('doctoral') && (
                  <div style={{ marginTop: '8px', paddingLeft: '8px', borderLeft: '2px solid var(--ac)' }}>
                    <b style={{ marginBottom: '4px', fontSize: '.8rem' }}>Doctoral Mode</b>
                    {[
                      { val: '', label: 'Any' },
                      { val: 'Full-time', label: 'Full-time' },
                      { val: 'Part-time', label: 'Part-time' }
                    ].map(m => (
                      <label key={m.val} className="o">
                        <input
                          type="radio"
                          name="r-docmode"
                          checked={doctoralMode === m.val}
                          onChange={() => updateQueryParams({ doctoralMode: m.val || null })}
                        />
                        {m.label}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Branch Filter for Engineering */}
              {isEngineering && (
                <div className="fg">
                  <b>Branch</b>
                  {['CSE', 'ECE', 'AI/ML', 'Mechanical', 'Civil', 'Electrical'].map(br => (
                    <label key={br} className="o">
                      <input
                        type="checkbox"
                        checked={currentBranch === br}
                        onChange={e => updateQueryParams({ branch: e.target.checked ? br : null })}
                      />
                      {br}
                    </label>
                  ))}
                </div>
              )}

              {/* Programme Filter for Management */}
              {isManagement && (
                <div className="fg">
                  <b>Programme</b>
                  {['MBA', 'PGDM', 'BBA', 'BMS'].map(prog => (
                    <label key={prog} className="o">
                      <input
                        type="checkbox"
                        checked={currentProgramme === prog}
                        onChange={e => updateQueryParams({ programme: e.target.checked ? prog : null })}
                      />
                      {prog}
                    </label>
                  ))}
                </div>
              )}
            </>
          )}

          {mobileFilterOpen && (
            <button
              type="button"
              className="btn"
              style={{ width: '100%', marginTop: '20px' }}
              onClick={() => setMobileFilterOpen(false)}
            >
              Show {total} Results
            </button>
          )}
        </aside>

        {/* RESULTS RIGHT COLUMN */}
        <div className="rcol">
          {/* Active Chips Bar */}
          <div className="chips">
            {activeChips.map((chip, idx) => (
              <button
                key={chip.key || idx}
                className="chip"
                type="button"
                onClick={chip.onRemove}
              >
                {chip.label} <b aria-label="Remove">&times;</b>
              </button>
            ))}
            {activeChips.length > 0 && (
              <button
                type="button"
                className="clear"
                id="clearall"
                onClick={clearAllFilters}
              >
                Clear all
              </button>
            )}
          </div>

          {/* Cards Container */}
          <div className="res" id="res">
            {results.length === 0 ? (
              <div className="none" style={{ padding: '60px 20px', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1.4rem', color: 'var(--ink)' }}>
                  No institutions match these filters
                </h3>
                <p style={{ marginTop: '8px', color: 'var(--mut)' }}>
                  Try removing some filters to explore more campuses.
                </p>
                <button
                  type="button"
                  className="btn o"
                  style={{ marginTop: '16px' }}
                  onClick={clearAllFilters}
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              results.map(institution => (
                <ResultCard
                  key={institution.id}
                  institution={institution}
                  selectedLevels={selectedLevels}
                />
              ))
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="pg" aria-label="Pages" style={{ marginTop: '32px' }}>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  type="button"
                  aria-current={p === currentPage ? 'page' : undefined}
                  onClick={() => updateQueryParams({ page: String(p) })}
                >
                  {p}
                </button>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
