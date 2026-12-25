'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';

interface ImportantDateItem {
  id: string;
  institution_id: number | null;
  institution_name: string;
  institution_slug: string;
  institution_type: 'college' | 'boarding_school';
  section: string;
  city: string;
  state: string;
  category: string;
  category_label: string;
  title: string;
  date_text: string;
  status: string;
  description: string;
  is_saved: boolean;
  is_personal: boolean;
}

interface ImportantDatesPayload {
  total: number;
  dates: ImportantDateItem[];
  categories: Array<{ key: string; label: string; count: number }>;
  institutions: Array<{ key: string; id: number | null; name: string; slug: string; type: string; section: string; city: string; is_saved: boolean }>;
  cities: string[];
}

export const ImportantDatesPanel: React.FC<{ compact?: boolean; maxItems?: number }> = ({
  compact = false,
  maxItems,
}) => {
  const [payload, setPayload] = useState<ImportantDatesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [instFilter, setInstFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api
      .get('/all-important-dates/')
      .then((res) => setPayload(res.data))
      .catch(() => setPayload(null))
      .finally(() => setLoading(false));
  }, []);

  const allDates = payload?.dates || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDates.filter((d) => {
      if (category !== 'all' && d.category !== category) return false;
      if (sectionFilter !== 'all' && d.section !== sectionFilter) return false;
      if (instFilter !== 'all' && `${d.institution_type}:${d.institution_id || d.institution_name}` !== instFilter) return false;
      if (cityFilter !== 'all' && (d.city || '').toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (savedOnly && !d.is_saved) return false;
      if (q) {
        const hay = `${d.institution_name} ${d.city} ${d.state} ${d.title} ${d.category_label} ${d.date_text} ${d.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allDates, category, sectionFilter, instFilter, cityFilter, statusFilter, savedOnly, search]);

  const shown = maxItems ? filtered.slice(0, maxItems) : filtered;
  const categories = payload?.categories || [];
  const institutions = payload?.institutions || [];
  const cities = payload?.cities || [];

  return (
    <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-white">
            Important Dates &amp; Deadlines (All Schools &amp; Colleges)
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Live database dates segregated by event type with institution, category, city, and saved-only filters.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[10px] font-bold">
            {filtered.length} Date{filtered.length === 1 ? '' : 's'}
          </span>
          {compact && (
            <Link
              href="/account/calendar"
              className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold"
            >
              Full Calendar &rarr;
            </Link>
          )}
        </div>
      </div>

      {/* Category Segregation Tabs */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
            category === 'all'
              ? 'bg-blue-600 text-white border-blue-500'
              : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
          }`}
        >
          All ({allDates.length})
        </button>
        {categories.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setCategory(c.key)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              category === c.key
                ? 'bg-cyan-600 text-white border-cyan-500'
                : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            {c.label} ({c.count})
          </button>
        ))}
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search school, exam, date..."
          className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
        />
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
        >
          <option value="all">All Categories</option>
          <option value="engineering">Engineering Colleges</option>
          <option value="management">Management Colleges</option>
          <option value="boarding_school">Boarding Schools</option>
        </select>
        <select
          value={instFilter}
          onChange={(e) => setInstFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
        >
          <option value="all">All Institutions ({institutions.length})</option>
          {institutions.map((i) => (
            <option key={i.key} value={i.key}>
              {i.name}{i.city ? ` (${i.city})` : ''}
            </option>
          ))}
        </select>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
        >
          <option value="all">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <div className="flex gap-1.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
          >
            <option value="all">Any Status</option>
            <option value="urgent">Closing Soon</option>
            <option value="upcoming">Upcoming</option>
            <option value="open">Open</option>
            <option value="past">Past</option>
          </select>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer shrink-0 ${
              savedOnly
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-950 text-slate-300 border-slate-700'
            }`}
          >
            ★ Saved
          </button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <p className="text-xs text-slate-400 py-6 text-center">Loading important dates from database...</p>
      ) : shown.length === 0 ? (
        <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
          No important dates match the selected filters.
        </div>
      ) : (
        <div className="space-y-2">
          {shown.map((d) => {
            const profileHref = getInstitutionProfilePath({
              kind: d.institution_type,
              section: d.section,
              slug: d.institution_slug,
            });
            const enquireHref = `/enquire?type=${d.institution_type}&slug=${encodeURIComponent(d.institution_slug)}&id=${d.institution_id || ''}`;
            return (
              <div
                key={d.id}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 uppercase">
                      {d.category_label}
                    </span>
                    <span className="text-xs font-bold text-white">{d.institution_name}</span>
                    {d.city && <span className="text-[11px] text-slate-400">· {d.city}</span>}
                    {d.is_saved && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                        ★ Saved
                      </span>
                    )}
                    {d.status === 'urgent' && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold uppercase">
                        Urgent
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-cyan-200">{d.title}</div>
                  <div className="text-[11px] text-slate-400">
                    <strong className="text-slate-200">Date: {d.date_text}</strong> — {d.description}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={profileHref}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white text-[11px] font-semibold"
                  >
                    Profile
                  </Link>
                  <Link
                    href={enquireHref}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-[11px] font-bold"
                  >
                    Enquire &rarr;
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
