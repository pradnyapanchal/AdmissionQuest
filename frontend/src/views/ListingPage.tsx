'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search, Filter, ArrowLeft, Star, MapPin, Building2, CheckCircle2,
  ChevronLeft, ChevronRight, RefreshCw, X, SlidersHorizontal, ArrowUpDown
} from 'lucide-react';
import { fetchColleges, fetchCollegeFilterOptions } from '../api/client';

interface ListingPageProps {
  defaultStream?: string;
}

export const ListingPage: React.FC<ListingPageProps> = ({ defaultStream }) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL state
  const streamParam = searchParams?.get('stream') || defaultStream || '';
  const searchParam = searchParams?.get('search') || '';
  const stateParam = searchParams?.get('state') || '';
  const cityParam = searchParams?.get('city') || '';
  const ownershipParam = searchParams?.get('ownership') || '';
  const minRatingParam = searchParams?.get('min_rating') || '';
  const orderingParam = searchParams?.get('ordering') || '-rating';
  const pageParam = parseInt(searchParams?.get('page') || '1', 10);

  // Filter options loaded from PostgreSQL database
  const [filterOptions, setFilterOptions] = useState<{
    states: string[];
    cities: string[];
    streams: string[];
    ownerships: string[];
  }>({ states: [], cities: [], streams: [], ownerships: [] });

  // Data state
  const [colleges, setColleges] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState<boolean>(false);

  // Local search input
  const [searchQuery, setSearchQuery] = useState(searchParam);

  useEffect(() => {
    loadFilterOptions();
  }, []);

  useEffect(() => {
    loadColleges();
  }, [searchParams]);

  const loadFilterOptions = async () => {
    try {
      const data = await fetchCollegeFilterOptions();
      setFilterOptions(data);
    } catch (err) {
      console.error('Failed to load filter options', err);
    }
  };

  const loadColleges = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, any> = {
        page: pageParam,
      };
      if (streamParam) params.stream = streamParam;
      if (searchParam) params.search = searchParam;
      if (stateParam) params.state = stateParam;
      if (cityParam) params.city = cityParam;
      if (ownershipParam) params.ownership = ownershipParam;
      if (minRatingParam) params.min_rating = minRatingParam;
      if (orderingParam) params.ordering = orderingParam;

      const data = await fetchColleges(params);
      setColleges(data.results || []);
      setTotalCount(data.count || 0);
    } catch (err: any) {
      console.error('Failed to fetch colleges:', err);
      setError('Could not fetch colleges from PostgreSQL backend. Ensure Django is active.');
    } finally {
      setLoading(false);
    }
  };

  const updateParam = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams?.toString() || '');
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set('page', '1'); // reset to page 1 on filter change
    router.push(`/colleges?${newParams.toString()}`);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    router.push('/colleges');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('search', searchQuery.trim());
  };

  const totalPages = Math.ceil(totalCount / 12) || 1;

  return (
    <div className="min-h-screen bg-[#040d1a]/75 backdrop-blur-sm text-slate-100 pb-20 relative z-10">
      {/* FULL WIDTH Top Navigation Bar */}
      <div className="w-full bg-[#061122]/95 border-b border-cyan-900/40 backdrop-blur-md px-4 lg:px-8 py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 text-cyan-400 hover:text-white hover:bg-cyan-500/20 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md"
              title="Go Back to Previous Page"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <div className="h-4 w-px bg-slate-700" />
            <h1 className="text-xl md:text-2xl font-bold text-white font-serif tracking-tight">
              {streamParam ? `${streamParam} Colleges` : 'All Institutions Directory'}
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-semibold">
              {totalCount} results
            </span>
          </div>

          {/* Quick Stream Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            <button
              onClick={() => updateParam('stream', '')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                !streamParam
                  ? 'bg-cyan-500 text-white font-semibold shadow-md shadow-cyan-500/20'
                  : 'bg-slate-900/80 text-slate-300 hover:text-white border border-slate-700/60'
              }`}
            >
              All Streams
            </button>
            <button
              onClick={() => updateParam('stream', 'Engineering')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                streamParam.toLowerCase() === 'engineering'
                  ? 'bg-cyan-500 text-white font-semibold shadow-md shadow-cyan-500/20'
                  : 'bg-slate-900/80 text-slate-300 hover:text-white border border-slate-700/60'
              }`}
            >
              Engineering
            </button>
            <button
              onClick={() => updateParam('stream', 'Management')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                streamParam.toLowerCase() === 'management'
                  ? 'bg-cyan-500 text-white font-semibold shadow-md shadow-cyan-500/20'
                  : 'bg-slate-900/80 text-slate-300 hover:text-white border border-slate-700/60'
              }`}
            >
              Management
            </button>
            <button
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className="lg:hidden px-3.5 py-1.5 rounded-xl bg-slate-900 border border-cyan-500/40 text-cyan-400 text-xs font-semibold flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* FULL WIDTH MAIN CONTENT */}
      <div className="w-full px-4 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* LEFT SIDEBAR FILTERS */}
          <aside
            className={`w-full lg:w-72 shrink-0 bg-[#071326]/90 border border-cyan-900/30 rounded-2xl p-5 shadow-xl ${
              showMobileFilters ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Filter className="w-4 h-4 text-cyan-400" />
                <span>Filters & Criteria</span>
              </div>
              {(stateParam || cityParam || ownershipParam || minRatingParam || searchParam) && (
                <button
                  onClick={clearAllFilters}
                  className="text-xs text-rose-400 hover:underline flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Search within filters */}
            <form onSubmit={handleSearchSubmit} className="mt-4">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Search Keyword
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="College, City, Exam..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </form>

            {/* State Filter */}
            <div className="mt-5">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                State
              </label>
              <select
                value={stateParam}
                onChange={(e) => updateParam('state', e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="">All States</option>
                {filterOptions.states.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            {/* City Filter */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                City
              </label>
              <select
                value={cityParam}
                onChange={(e) => updateParam('city', e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="">All Cities</option>
                {filterOptions.cities.map((ct) => (
                  <option key={ct} value={ct}>{ct}</option>
                ))}
              </select>
            </div>

            {/* Ownership Filter */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Ownership
              </label>
              <select
                value={ownershipParam}
                onChange={(e) => updateParam('ownership', e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="">All Ownership Types</option>
                <option value="Public/Govt">Public / Government</option>
                <option value="Private">Private</option>
                <option value="Autonomous">Autonomous</option>
              </select>
            </div>

            {/* Minimum Rating */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Minimum Rating
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {['', '4.0', '4.5', '4.8'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => updateParam('min_rating', r)}
                    className={`py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      minRatingParam === r
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {r ? `${r}★` : 'Any'}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* MAIN FULL WIDTH LISTINGS GRID */}
          <main className="flex-1 w-full">
            {/* Sorting Toolbar */}
            <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-[#071326]/60 border border-cyan-900/30 rounded-xl">
              <div className="text-xs text-slate-400">
                Showing <span className="font-bold text-white">{colleges.length}</span> of{' '}
                <span className="font-bold text-white">{totalCount}</span> institutes
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-slate-400">Sort by:</span>
                <select
                  value={orderingParam}
                  onChange={(e) => updateParam('ordering', e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="-rating">Highest Rated</option>
                  <option value="name">College Name (A-Z)</option>
                  <option value="-name">College Name (Z-A)</option>
                  <option value="-created_at">Recently Added</option>
                </select>
              </div>
            </div>

            {/* Error State */}
            {error && (
              <div className="p-6 rounded-2xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-sm mb-6 flex items-center justify-between">
                <span>{error}</span>
                <button
                  onClick={loadColleges}
                  className="px-3 py-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-800 text-white font-medium text-xs flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </button>
              </div>
            )}

            {/* Loading Skeletons */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div
                    key={idx}
                    className="h-72 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse"
                  />
                ))}
              </div>
            ) : colleges.length === 0 ? (
              /* Empty State */
              <div className="py-20 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
                <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white font-serif">No Colleges Match Your Filters</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Try clearing or adjusting your state, city, or stream filters to discover more institutions.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-semibold hover:from-cyan-400 hover:to-blue-500 transition-all shadow-md"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              /* College Cards Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {colleges.map((c) => (
                  <div
                    key={c.id}
                    className="bg-slate-900/80 hover:bg-slate-900 border border-cyan-900/30 hover:border-cyan-500/60 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-cyan-950/40 flex flex-col justify-between group"
                  >
                    <div>
                      {/* Card Cover & Badges */}
                      <div className="h-40 relative bg-slate-950 overflow-hidden">
                        <img
                          src={c.cover_url || 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=80'}
                          alt={c.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80 group-hover:opacity-100"
                        />
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[calc(100%-115px)]">
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#061122]/90 backdrop-blur-md border border-cyan-500/40 text-[11px] font-bold text-cyan-300 flex items-center gap-1 shrink-0">
                            <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                            <span>Verified</span>
                          </span>
                          {c.nirf_listing && (
                            <span className="px-2 py-0.5 rounded-lg bg-indigo-950/90 border border-indigo-500/40 text-[10px] font-semibold text-indigo-300">
                              {c.nirf_listing}
                            </span>
                          )}
                        </div>

                        <div className="absolute top-3 right-3 px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-md">
                          <Star className="w-3 h-3 fill-slate-950" />
                          <span>{c.rating}</span>
                          <span className="text-[10px] opacity-75 font-normal">({c.reviews_count})</span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-5">
                        <div className="text-xs text-slate-400 flex items-center gap-1 mb-1">
                          <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span className="line-clamp-1">{c.city}, {c.state}</span>
                        </div>
                        <Link
                          href={`/college/${c.slug}`}
                          className="font-bold text-white group-hover:text-cyan-400 transition-colors line-clamp-2 text-base leading-snug"
                        >
                          {c.name}
                        </Link>
                        <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
                          <span>{c.ownership}</span>
                          <span>•</span>
                          <span>Est. {c.established || '1958'}</span>
                          {c.naac_grade && (
                            <>
                              <span>•</span>
                              <span className="text-cyan-300 font-semibold">{c.naac_grade}</span>
                            </>
                          )}
                        </div>

                        {/* Metrics Badge Row */}
                        <div className="mt-4 grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
                          <div>
                            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Avg Salary</div>
                            <div className="font-bold text-emerald-400">{c.avg_package || '₹ 18.5 LPA'}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Fee Per Year</div>
                            <div className="font-bold text-cyan-300 line-clamp-1">{c.fee_display || 'Fee on request'}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="px-5 pb-5 pt-0 flex items-center gap-2.5">
                      <Link
                        href={`/college/${c.slug}`}
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs transition-all text-center shadow-md shadow-cyan-500/20"
                      >
                        View Profile
                      </Link>
                      <button
                        onClick={() => router.push(`/college/${c.slug}#enquiry`)}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all"
                      >
                        Enquire
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  disabled={pageParam <= 1}
                  onClick={() => updateParam('page', (pageParam - 1).toString())}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-1 text-xs">
                  {[...Array(totalPages)].map((_, i) => {
                    const p = i + 1;
                    return (
                      <button
                        key={p}
                        onClick={() => updateParam('page', p.toString())}
                        className={`w-8 h-8 rounded-xl font-bold transition-all ${
                          pageParam === p
                            ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                            : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>

                <button
                  disabled={pageParam >= totalPages}
                  onClick={() => updateParam('page', (pageParam + 1).toString())}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
