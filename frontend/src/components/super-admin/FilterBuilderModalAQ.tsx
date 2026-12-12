'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type {
  AQSectionFilterConfig,
  AQTableColumnDef,
  AQTableRowDef,
} from '../LandingSectionsRenderer';

export interface AQFilterOptionsCatalog {
  states: string[];
  cities: string[];
  boards: string[];
  categories: string[];
  genders: string[];
  scopes?: { value: string; label: string }[];
}

export interface AQSavedGroup {
  id: string;
  name: string;
  description: string;
  selectionMode: 'all_matching' | 'manual';
  filters?: AQSectionFilterConfig;
  selectedSchoolIds?: (number | string)[];
  matchingCount?: number;
}

export interface AQFilterConfigPayload {
  selectionMode: 'all_matching' | 'manual' | 'group';
  filters: AQSectionFilterConfig;
  selectedSchoolIds: (number | string)[];
  groupId: string;
  sortBy: string;
  limit: number;
  missingValueLabel: string;
  columns: AQTableColumnDef[];
}

interface PreviewResult {
  totalMatching: number;
  schools: any[];
  rows: AQTableRowDef[];
  missingWarnings: string[];
}

const DEFAULT_SCOPES = [
  { value: 'boarding_school', label: 'Boarding Schools' },
  { value: 'engineering', label: 'Engineering Colleges' },
  { value: 'management', label: 'Management / MBA Colleges' },
  { value: 'college', label: 'All Colleges' },
  { value: 'all', label: 'All Institutions (Schools + Colleges)' },
];

const DEFAULT_SORTS = [
  { value: 'highest_rated', label: 'Highest Rated (Genuine Reviews)' },
  { value: 'lowest_fees', label: 'Lowest Annual Fees' },
  { value: 'highest_fees', label: 'Highest Annual Fees' },
  { value: 'most_viewed', label: 'Most Viewed / Popular' },
  { value: 'recently_added', label: 'Recently Added' },
  { value: 'alphabetical', label: 'Alphabetical (A – Z)' },
  { value: 'featured', label: 'Featured / Verified First' },
  { value: 'manual', label: 'Manual Selection Order' },
];

function toggleItem(arr: string[] | undefined, value: string): string[] {
  const cur = Array.isArray(arr) ? arr : [];
  return cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
}

export function FilterBuilderModalAQ({
  open,
  title = 'Advanced Institution Filter & Data Builder',
  initialConfig,
  filterOptions,
  dbFieldOptions,
  sortOptions,
  schoolGroups,
  hideColumns = false,
  onClose,
  onApply,
  onSaveAsTemplate,
  onSaveAsGroup,
}: {
  open: boolean;
  title?: string;
  initialConfig: AQFilterConfigPayload;
  filterOptions: AQFilterOptionsCatalog;
  dbFieldOptions: Record<string, string>;
  sortOptions: { value: string; label: string }[];
  schoolGroups: AQSavedGroup[];
  hideColumns?: boolean;
  onClose: () => void;
  onApply: (cfg: AQFilterConfigPayload, preview?: PreviewResult | null) => void;
  onSaveAsTemplate?: (cfg: AQFilterConfigPayload) => void;
  onSaveAsGroup?: (cfg: AQFilterConfigPayload) => void;
}) {
  const [selectionMode, setSelectionMode] = useState<'all_matching' | 'manual' | 'group'>(
    initialConfig.selectionMode || 'all_matching',
  );
  const [filters, setFilters] = useState<AQSectionFilterConfig>(
    initialConfig.filters || { combinator: 'AND', institutionScope: 'boarding_school' },
  );
  const [selectedIds, setSelectedIds] = useState<(number | string)[]>(initialConfig.selectedSchoolIds || []);
  const [groupId, setGroupId] = useState(initialConfig.groupId || '');
  const [sortBy, setSortBy] = useState(initialConfig.sortBy || 'highest_rated');
  const [limit, setLimit] = useState(initialConfig.limit || 10);
  const [missingValueLabel, setMissingValueLabel] = useState(initialConfig.missingValueLabel || 'Not Available');
  const [columns, setColumns] = useState<AQTableColumnDef[]>(
    initialConfig.columns?.length
      ? initialConfig.columns
      : [
          { id: 'c1', label: 'Institution Name', field: 'name' },
          { id: 'c2', label: 'Board / Stream', field: 'boardsOrStreams' },
          { id: 'c3', label: 'Approx. Annual Fees', field: 'feeLabel' },
          { id: 'c4', label: 'Year Est.', field: 'founded' },
        ],
  );

  const [cityQuery, setCityQuery] = useState('');
  const [manualQuery, setManualQuery] = useState('');
  const [manualResults, setManualResults] = useState<any[]>([]);
  const [manualLoading, setManualLoading] = useState(false);

  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectionMode(initialConfig.selectionMode || 'all_matching');
    setFilters(initialConfig.filters || { combinator: 'AND', institutionScope: 'boarding_school' });
    setSelectedIds(initialConfig.selectedSchoolIds || []);
    setGroupId(initialConfig.groupId || '');
    setSortBy(initialConfig.sortBy || 'highest_rated');
    setLimit(initialConfig.limit || 10);
    setMissingValueLabel(initialConfig.missingValueLabel || 'Not Available');
    if (initialConfig.columns?.length) setColumns(initialConfig.columns);
    setPreview(null);
    setPreviewError('');
  }, [open, initialConfig]);

  useEffect(() => {
    if (!open || selectionMode !== 'manual') return;
    let active = true;
    setManualLoading(true);
    api
      .get('/sections/landing-cms/institutions-picker/', {
        params: {
          q: manualQuery.trim() || undefined,
          scope: filters.institutionScope || 'all',
          city: filters.cities?.[0] || undefined,
          state: filters.states?.[0] || undefined,
        },
      })
      .then((res) => {
        if (!active) return;
        setManualResults(Array.isArray(res.data?.schools) ? res.data.schools : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setManualLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, selectionMode, manualQuery, filters.institutionScope, filters.cities, filters.states]);

  if (!open) return null;

  const buildPayload = (): AQFilterConfigPayload => ({
    selectionMode,
    filters,
    selectedSchoolIds: selectedIds,
    groupId,
    sortBy,
    limit,
    missingValueLabel,
    columns,
  });

  const runPreview = async () => {
    setPreviewLoading(true);
    setPreviewError('');
    try {
      const res = await api.post('/sections/landing-cms/filter-preview/', buildPayload());
      setPreview(res.data);
    } catch (e: any) {
      setPreviewError(e?.response?.data?.error || e?.message || 'Preview failed.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const moveSelected = (cid: string | number, dir: -1 | 1) => {
    setSelectedIds((prev) => {
      const i = prev.indexOf(cid);
      const t = i + dir;
      if (i < 0 || t < 0 || t >= prev.length) return prev;
      const next = [...prev];
      const [it] = next.splice(i, 1);
      next.splice(t, 0, it);
      return next;
    });
  };

  const filteredCities = (filterOptions.cities || []).filter(
    (c) => !cityQuery.trim() || c.toLowerCase().includes(cityQuery.trim().toLowerCase()),
  );
  const scopes = filterOptions.scopes?.length ? filterOptions.scopes : DEFAULT_SCOPES;
  const sorts = sortOptions?.length ? sortOptions : DEFAULT_SORTS;
  const fieldEntries = Object.entries(dbFieldOptions || {});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500">
              Independent per-section database filters across Boarding Schools &amp; Colleges. Preview real matches before applying.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
            ✕ Close
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {/* 1. Selection Mode */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2.5 font-bold uppercase tracking-wider text-slate-700">1. Institution Selection Mode</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { id: 'all_matching', title: 'A. All Matching Institutions', desc: 'Dynamic real-time query using filters below' },
                { id: 'manual', title: 'B. Manually Selected', desc: 'Pick exact institutions with checkboxes & order' },
                { id: 'group', title: 'C. Saved Institution Group', desc: 'Reuse a saved dynamic or curated group' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectionMode(m.id as 'all_matching' | 'manual' | 'group')}
                  className={`rounded-xl border p-3 text-left cursor-pointer ${
                    selectionMode === m.id ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="font-bold text-slate-900">{m.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {selectionMode === 'group' && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
              <label className="block font-bold text-slate-800">Select Saved Institution Group</label>
              <select
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="">-- Choose Saved Group --</option>
                {schoolGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.matchingCount ?? 0} matching)
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectionMode !== 'group' && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold uppercase tracking-wider text-slate-700">2. Real Database Filter Criteria</div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={filters.institutionScope || 'boarding_school'}
                    onChange={(e) => setFilters((f) => ({ ...f, institutionScope: e.target.value }))}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-800"
                  >
                    {scopes.map((sc) => (
                      <option key={sc.value} value={sc.value}>
                        Dataset: {sc.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filters.combinator || 'AND'}
                    onChange={(e) => setFilters((f) => ({ ...f, combinator: e.target.value as 'AND' | 'OR' }))}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold"
                  >
                    <option value="AND">Match ALL (AND)</option>
                    <option value="OR">Match ANY (OR)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setFilters({ combinator: 'AND', institutionScope: filters.institutionScope || 'boarding_school' })}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="font-semibold text-slate-700">Cities (multi-select)</label>
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder="Filter cities..."
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                  <div className="mt-1.5 flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50 p-1.5">
                    {filteredCities.slice(0, 60).map((c) => {
                      const active = (filters.cities || []).includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, cities: toggleItem(f.cities, c) }))}
                          className={`rounded px-2 py-0.5 text-[11px] cursor-pointer ${
                            active ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">States (multi-select)</label>
                  <div className="mt-1.5 flex max-h-32 flex-wrap gap-1 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50 p-1.5">
                    {(filterOptions.states || []).map((st) => {
                      const active = (filters.states || []).includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, states: toggleItem(f.states, st) }))}
                          className={`rounded px-2 py-0.5 text-[11px] cursor-pointer ${
                            active ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Boards / Streams</label>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(filterOptions.boards || ['CBSE', 'ICSE', 'IB', 'IGCSE', 'State Board', 'Engineering', 'Management']).map((b) => {
                      const active = (filters.boards || []).includes(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, boards: toggleItem(f.boards, b) }))}
                          className={`rounded px-2.5 py-1 text-[11px] cursor-pointer ${
                            active ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {b}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Gender / Category</label>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {['Co-ed', 'Girls', 'Boys'].map((g) => {
                      const active = (filters.genders || []).includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, genders: toggleItem(f.genders, g) }))}
                          className={`rounded px-2.5 py-1 text-[11px] cursor-pointer ${
                            active ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                    {(filterOptions.categories || ['International', 'Government', 'Private']).map((cat) => {
                      const active = (filters.categories || []).includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, categories: toggleItem(f.categories, cat) }))}
                          className={`rounded px-2.5 py-1 text-[11px] cursor-pointer ${
                            active ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700">Min Annual Fee (₹)</label>
                    <input type="number" value={filters.feeMin ?? ''} onChange={(e) => setFilters((f) => ({ ...f, feeMin: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Max Annual Fee (₹)</label>
                    <input type="number" value={filters.feeMax ?? ''} onChange={(e) => setFilters((f) => ({ ...f, feeMax: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5" />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {[
                    { key: 'verifiedOnly', label: 'Verified Only' },
                    { key: 'featuredOnly', label: 'Featured Only' },
                    { key: 'admissionsOpen', label: 'Admissions Open' },
                    { key: 'internationalOnly', label: 'International Only' },
                    { key: 'hasStr', label: 'Has STR' },
                  ].map((fl) => (
                    <label key={fl.key} className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean((filters as any)[fl.key])}
                        onChange={(e) => setFilters((f) => ({ ...f, [fl.key]: e.target.checked }))}
                      />
                      {fl.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectionMode === 'manual' && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-slate-800">Manually Pick Institutions ({selectedIds.length} selected)</div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds((prev) => Array.from(new Set([...prev, ...manualResults.map((s) => s.compositeId)])))
                    }
                    className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 cursor-pointer"
                  >
                    Select All Filtered ({manualResults.length})
                  </button>
                  <button type="button" onClick={() => setSelectedIds([])} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 cursor-pointer">
                    Clear
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                placeholder="Search institution by name or city..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
              />
              <div className="max-h-52 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                {manualLoading ? (
                  <div className="p-4 text-center text-slate-500">Searching database...</div>
                ) : manualResults.length === 0 ? (
                  <div className="p-4 text-center text-slate-500">No matching institutions found.</div>
                ) : (
                  manualResults.map((sc) => {
                    const cid = sc.compositeId || sc.id;
                    const checked = selectedIds.includes(cid);
                    return (
                      <label key={cid} className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedIds((prev) => (checked ? prev.filter((x) => x !== cid) : [...prev, cid]))
                            }
                          />
                          <div>
                            <div className="font-semibold text-slate-900">{sc.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {[sc.entityKind === 'college' ? 'College' : 'Boarding School', sc.city, sc.boardsOrStreams, sc.feeLabel].filter(Boolean).join(' · ')}
                            </div>
                          </div>
                        </div>
                        {checked && (
                          <div className="flex items-center gap-1" onClick={(e) => e.preventDefault()}>
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                              #{selectedIds.indexOf(cid) + 1}
                            </span>
                            <button type="button" onClick={() => moveSelected(cid, -1)} className="rounded border px-1.5 py-0.5 text-[10px] cursor-pointer">↑</button>
                            <button type="button" onClick={() => moveSelected(cid, 1)} className="rounded border px-1.5 py-0.5 text-[10px] cursor-pointer">↓</button>
                          </div>
                        )}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Sort & Limit */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <label className="font-semibold text-slate-700">Sort Order</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                {sorts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700">Row Limit</label>
              <input type="number" min={1} max={100} value={limit} onChange={(e) => setLimit(Math.max(1, Math.min(100, Number(e.target.value) || 10)))} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5" />
            </div>
            <div>
              <label className="font-semibold text-slate-700">Missing Field Display</label>
              <select value={missingValueLabel} onChange={(e) => setMissingValueLabel(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                <option value="Not Available">Not Available</option>
                <option value="—">—</option>
                <option value="On Request">On Request</option>
              </select>
            </div>
          </div>

          {!hideColumns && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="font-bold uppercase tracking-wider text-slate-700">3. Table Columns &amp; DB Field Mapping</div>
                <button
                  type="button"
                  onClick={() => setColumns((prev) => [...prev, { id: `c-${Date.now()}`, label: 'New Column', field: 'city' }])}
                  className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 cursor-pointer"
                >
                  + Add Column
                </button>
              </div>
              {columns.map((col, idx) => (
                <div key={col.id} className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={col.label}
                    onChange={(e) => setColumns((prev) => prev.map((c, i) => (i === idx ? { ...c, label: e.target.value } : c)))}
                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                  <select
                    value={col.field || 'name'}
                    onChange={(e) => setColumns((prev) => prev.map((c, i) => (i === idx ? { ...c, field: e.target.value } : c)))}
                    className="w-56 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                  >
                    {(fieldEntries.length
                      ? fieldEntries
                      : [
                          ['rank', 'Rank'],
                          ['name', 'Institution Name'],
                          ['boardsOrStreams', 'Board / Stream'],
                          ['feeLabel', 'Annual Fees'],
                          ['studentTeacherRatio', 'Student-Teacher Ratio'],
                          ['founded', 'Year Est.'],
                          ['city', 'City'],
                          ['ownership', 'Ownership'],
                          ['rating', 'Genuine Rating'],
                          ['views', 'Profile Views'],
                        ]
                    ).map(([k, lbl]) => (
                      <option key={k} value={k}>{lbl}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => setColumns((prev) => prev.filter((_, i) => i !== idx))} className="rounded border border-rose-200 px-2 py-1 text-rose-600 cursor-pointer">✕</button>
                </div>
              ))}
            </div>
          )}

          {/* Live Preview */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900">Live Database Preview</div>
                <div className="text-[11px] text-slate-600">Inspect real matching count, missing data warnings, and generated rows before applying.</div>
              </div>
              <button type="button" disabled={previewLoading} onClick={runPreview} className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white cursor-pointer">
                {previewLoading ? 'Querying Live DB...' : '▶ Run Live Preview'}
              </button>
            </div>
            {previewError && <div className="rounded bg-rose-50 p-2 text-rose-700">{previewError}</div>}
            {preview && (
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-800">{preview.totalMatching} Matching Institutions</span>
                  <span className="text-slate-600">Previewing {preview.rows.length} rows</span>
                </div>
                {preview.missingWarnings?.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800">
                    <strong>Missing fields:</strong> {preview.missingWarnings.join(' · ')}
                  </div>
                )}
                {preview.rows.length > 0 && (
                  <div className="max-h-52 overflow-auto rounded-lg border border-slate-200 bg-white">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold">
                          {columns.map((c) => <th key={c.id} className="px-3 py-2">{c.label}</th>)}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {preview.rows.map((r) => (
                          <tr key={r.id}>
                            {columns.map((c, ci) => <td key={`${r.id}-${c.id}`} className="px-3 py-1.5">{r.cells?.[ci]?.text || missingValueLabel}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 text-xs">
          <div className="flex flex-wrap gap-2">
            {onSaveAsTemplate && (
              <button type="button" onClick={() => onSaveAsTemplate(buildPayload())} className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 font-semibold text-indigo-700 cursor-pointer">
                Save as Reusable Template
              </button>
            )}
            {onSaveAsGroup && (
              <button type="button" onClick={() => onSaveAsGroup(buildPayload())} className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-semibold text-slate-700 cursor-pointer">
                Save as Institution Group
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold cursor-pointer">Cancel</button>
            <button type="button" onClick={() => onApply(buildPayload(), preview)} className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white cursor-pointer">✓ Apply Configuration</button>
          </div>
        </div>
      </div>
    </div>
  );
}
