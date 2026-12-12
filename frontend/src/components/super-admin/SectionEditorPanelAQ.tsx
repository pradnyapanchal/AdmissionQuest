'use client';

import React, { useState } from 'react';
import { RichTextEditor } from '../RichTextEditor';
import type {
  AQCustomTableConfig,
  AQLandingSection,
  AQTableColumnDef,
  AQTableRowDef,
} from '../LandingSectionsRenderer';
import {
  FilterBuilderModalAQ,
  type AQFilterConfigPayload,
  type AQFilterOptionsCatalog,
  type AQSavedGroup,
} from './FilterBuilderModalAQ';

export const AQ_SECTION_TYPE_LABELS: Record<string, string> = {
  top_schools_table: 'Top Institutions with Fees Table',
  key_highlights: 'Key Highlights (Dynamic 2-Col)',
  quick_facts: 'Quick Facts Cards',
  top_popularity: 'Top Institutions by Popularity (Real Views/Ratings)',
  school_category_table: 'Category Table (Engineering / MBA / CBSE / Girls / Affordable)',
  why_popular: 'Why Institutions Here Are Popular',
  admission_process: 'Admission Process & Required Documents',
  how_to_choose: 'How to Choose the Right Institution',
  ranking_methodology: 'Ranking & Verification Methodology',
  editorial_desk: 'Expert Editorial & Research Desk',
  faqs: 'Dedicated FAQs Section',
  verified_reviews: 'Verified Parent & Student Reviews (Genuine Approved)',
  interactive_comparison: 'Interactive Institution Comparison Table',
  related_blogs: 'Related Admissions Guides & Blogs',
  rich_text: 'Custom Rich Text / Editorial Section',
  custom_table: 'Custom Table Section',
};

const HIGHLIGHT_TOKENS = [
  '{{total_institutions}}',
  '{{board_distribution}}',
  '{{fee_breakdown}}',
  '{{ownership_breakdown}}',
  '{{top_institutions}}',
];

function makeManualTable(idx: number): AQCustomTableConfig {
  return {
    id: `tbl-${Date.now()}-${idx}`,
    heading: `Custom Table ${idx + 1}`,
    description: '',
    note: '',
    visible: true,
    mode: 'manual',
    missingValueLabel: 'Not Available',
    columns: [
      { id: 'c1', label: 'Institution Name', field: 'name' },
      { id: 'c2', label: 'Board / Stream', field: 'boardsOrStreams' },
      { id: 'c3', label: 'Approx. Annual Fees', field: 'feeLabel' },
      { id: 'c4', label: 'Year Est.', field: 'founded' },
    ],
    rows: [
      { id: `r-${Date.now()}`, cells: [{ text: '', href: '' }, { text: '', href: '' }, { text: '', href: '' }, { text: '', href: '' }] },
    ],
  };
}

export function SectionEditorPanelAQ({
  section,
  filterOptions,
  dbFieldOptions,
  sortOptions,
  schoolGroups,
  blogsCatalog,
  onChange,
  onSaveAsTemplate,
  onSaveAsGroup,
  onBack,
}: {
  section: AQLandingSection;
  filterOptions: AQFilterOptionsCatalog;
  dbFieldOptions: Record<string, string>;
  sortOptions: { value: string; label: string }[];
  schoolGroups: AQSavedGroup[];
  blogsCatalog: any[];
  onChange: (updated: AQLandingSection) => void;
  onSaveAsTemplate?: (cfg: AQFilterConfigPayload, heading: string, sectionType: string) => void;
  onSaveAsGroup?: (cfg: AQFilterConfigPayload, suggestedName: string) => void;
  onBack?: () => void;
}) {
  const [filterModalTarget, setFilterModalTarget] = useState<
    { kind: 'table'; tableIndex: number } | { kind: 'comparison' } | { kind: 'section_filters' } | null
  >(null);

  const patch = (partial: Partial<AQLandingSection>) =>
    onChange({
      ...section,
      ...partial,
      source: section.sharedSourceId ? 'override' : section.source || 'individual',
    });

  const tables = section.tables || [];
  const updateTable = (idx: number, fn: (t: AQCustomTableConfig) => AQCustomTableConfig) =>
    patch({ tables: tables.map((t, i) => (i === idx ? fn(t) : t)) });

  const addTable = (mode: 'manual' | 'dynamic') => {
    const base = makeManualTable(tables.length);
    base.mode = mode;
    if (mode === 'dynamic') {
      base.selectionMode = 'all_matching';
      base.filters = { combinator: 'AND', institutionScope: 'boarding_school' };
      base.sortBy = 'highest_rated';
      base.limit = 10;
      base.rows = [];
    }
    patch({ tables: [...tables, base] });
  };

  const getInitialModalConfig = (): AQFilterConfigPayload => {
    if (filterModalTarget?.kind === 'table') {
      const tbl = tables[filterModalTarget.tableIndex];
      return {
        selectionMode: tbl?.selectionMode || 'all_matching',
        filters: tbl?.filters || { combinator: 'AND', institutionScope: 'boarding_school' },
        selectedSchoolIds: tbl?.selectedSchoolIds || [],
        groupId: tbl?.groupId || '',
        sortBy: tbl?.sortBy || 'highest_rated',
        limit: tbl?.limit || 10,
        missingValueLabel: tbl?.missingValueLabel || 'Not Available',
        columns: tbl?.columns || [],
      };
    }
    if (filterModalTarget?.kind === 'comparison') {
      const cc = section.comparisonConfig || {};
      return {
        selectionMode: cc.selectionMode || 'all_matching',
        filters: cc.filters || { combinator: 'AND', institutionScope: 'boarding_school' },
        selectedSchoolIds: cc.selectedSchoolIds || [],
        groupId: cc.groupId || '',
        sortBy: cc.sortBy || 'highest_rated',
        limit: cc.limit || 30,
        missingValueLabel: 'Not Available',
        columns: [],
      };
    }
    return {
      selectionMode: 'all_matching',
      filters: section.filters || { combinator: 'AND', institutionScope: 'boarding_school' },
      selectedSchoolIds: [],
      groupId: '',
      sortBy: 'highest_rated',
      limit: 20,
      missingValueLabel: 'Not Available',
      columns: [],
    };
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <div className="text-[11px] font-bold uppercase text-indigo-600">
            Editing Section · {AQ_SECTION_TYPE_LABELS[section.type] || section.type}
          </div>
          <h3 className="text-base font-bold text-slate-900">{section.heading || 'Untitled Section'}</h3>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold cursor-pointer">
            <input type="checkbox" checked={section.visible !== false} onChange={(e) => patch({ visible: e.target.checked })} />
            Visible
          </label>
          {onBack && (
            <button type="button" onClick={onBack} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold cursor-pointer">
              ← Sections List
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="font-bold text-slate-700">Section Heading *</label>
          <input
            type="text"
            value={section.heading || ''}
            onChange={(e) => patch({ heading: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          />
        </div>
        <div>
          <label className="font-bold text-slate-700">Section Type</label>
          <select value={section.type} onChange={(e) => patch({ type: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2">
            {Object.entries(AQ_SECTION_TYPE_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>{lbl}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="font-bold text-slate-700">Introductory Paragraph</label>
          <textarea rows={2} value={section.intro || ''} onChange={(e) => patch({ intro: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
        </div>
      </div>

      {section.type === 'key_highlights' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-slate-900">Key Highlights (2-Col Dynamic Table)</div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setFilterModalTarget({ kind: 'section_filters' })} className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-semibold text-indigo-700 cursor-pointer">
                ⚙ Configure Stats Scope
              </button>
              <button
                type="button"
                onClick={() => patch({ highlightsRows: [...(section.highlightsRows || []), { id: `hl-${Date.now()}`, category: 'New Row', details: '' }] })}
                className="rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white cursor-pointer"
              >
                + Add Row
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {HIGHLIGHT_TOKENS.map((t) => (
              <span key={t} className="rounded border border-indigo-200 bg-white px-2 py-0.5 font-mono text-[10px] text-indigo-700">{t}</span>
            ))}
          </div>
          {(section.highlightsRows || []).map((row, idx) => (
            <div key={row.id || idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input type="text" value={row.category} onChange={(e) => patch({ highlightsRows: (section.highlightsRows || []).map((r, i) => (i === idx ? { ...r, category: e.target.value } : r)) })} className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold" />
              <input type="text" value={row.details} onChange={(e) => patch({ highlightsRows: (section.highlightsRows || []).map((r, i) => (i === idx ? { ...r, details: e.target.value } : r)) })} className="sm:col-span-7 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5" />
              <button type="button" onClick={() => patch({ highlightsRows: (section.highlightsRows || []).filter((_, i) => i !== idx) })} className="sm:col-span-1 rounded border border-rose-200 bg-white text-rose-600 cursor-pointer">✕</button>
            </div>
          ))}
        </div>
      )}

      {section.type === 'quick_facts' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="font-bold text-slate-900">Quick Facts</div>
            <button type="button" onClick={() => patch({ quickFacts: [...(section.quickFacts || []), { id: `qf-${Date.now()}`, label: 'Label', value: '', note: '' }] })} className="rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white cursor-pointer">+ Add Fact</button>
          </div>
          {(section.quickFacts || []).map((qf, idx) => (
            <div key={qf.id || idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input type="text" value={qf.label} onChange={(e) => patch({ quickFacts: (section.quickFacts || []).map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) })} className="sm:col-span-3 rounded border border-slate-200 bg-white px-2 py-1 font-semibold" />
              <input type="text" value={qf.value} onChange={(e) => patch({ quickFacts: (section.quickFacts || []).map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)) })} className="sm:col-span-4 rounded border border-slate-200 bg-white px-2 py-1" />
              <input type="text" value={qf.note || ''} onChange={(e) => patch({ quickFacts: (section.quickFacts || []).map((x, i) => (i === idx ? { ...x, note: e.target.value } : x)) })} className="sm:col-span-4 rounded border border-slate-200 bg-white px-2 py-1" />
              <button type="button" onClick={() => patch({ quickFacts: (section.quickFacts || []).filter((_, i) => i !== idx) })} className="sm:col-span-1 rounded border border-rose-200 bg-white text-rose-600 cursor-pointer">✕</button>
            </div>
          ))}
        </div>
      )}

      {section.type === 'admission_process' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-slate-900">Admission Steps &amp; Required Documents</div>
            <button
              type="button"
              onClick={() => patch({ admissionSteps: [...(section.admissionSteps || []), { id: `st-${Date.now()}`, stepNumber: (section.admissionSteps?.length || 0) + 1, title: 'New Step', description: '', timeline: '' }] })}
              className="rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white cursor-pointer"
            >
              + Add Step
            </button>
          </div>
          {(section.admissionSteps || []).map((st, idx) => (
            <div key={st.id || idx} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-12">
              <input type="text" value={st.title} onChange={(e) => patch({ admissionSteps: (section.admissionSteps || []).map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)) })} placeholder="Title" className="sm:col-span-4 rounded border px-2 py-1 font-semibold" />
              <input type="text" value={st.timeline || ''} onChange={(e) => patch({ admissionSteps: (section.admissionSteps || []).map((x, i) => (i === idx ? { ...x, timeline: e.target.value } : x)) })} placeholder="Timeline" className="sm:col-span-3 rounded border px-2 py-1" />
              <input type="text" value={st.description} onChange={(e) => patch({ admissionSteps: (section.admissionSteps || []).map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)) })} placeholder="Description" className="sm:col-span-4 rounded border px-2 py-1" />
              <button type="button" onClick={() => patch({ admissionSteps: (section.admissionSteps || []).filter((_, i) => i !== idx) })} className="sm:col-span-1 rounded border border-rose-200 text-rose-600 cursor-pointer">✕</button>
            </div>
          ))}
          <div>
            <label className="font-bold text-slate-700">Required Documents (one per line)</label>
            <textarea rows={3} value={(section.documentsRequired || []).join('\n')} onChange={(e) => patch({ documentsRequired: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean) })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2" />
          </div>
        </div>
      )}

      {section.type === 'editorial_desk' && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 sm:grid-cols-2">
          <input type="text" placeholder="Author Name" value={section.editorialAuthor?.name || ''} onChange={(e) => patch({ editorialAuthor: { name: e.target.value, role: section.editorialAuthor?.role || '', badge: section.editorialAuthor?.badge || '', updatedDate: section.editorialAuthor?.updatedDate || '', bio: section.editorialAuthor?.bio || '' } })} className="rounded-lg border bg-white px-2.5 py-1.5" />
          <input type="text" placeholder="Role / Designation" value={section.editorialAuthor?.role || ''} onChange={(e) => patch({ editorialAuthor: { name: section.editorialAuthor?.name || '', role: e.target.value, badge: section.editorialAuthor?.badge || '', updatedDate: section.editorialAuthor?.updatedDate || '', bio: section.editorialAuthor?.bio || '' } })} className="rounded-lg border bg-white px-2.5 py-1.5" />
          <input type="text" placeholder="Verification Badge" value={section.editorialAuthor?.badge || ''} onChange={(e) => patch({ editorialAuthor: { name: section.editorialAuthor?.name || '', role: section.editorialAuthor?.role || '', badge: e.target.value, updatedDate: section.editorialAuthor?.updatedDate || '', bio: section.editorialAuthor?.bio || '' } })} className="rounded-lg border bg-white px-2.5 py-1.5" />
          <input type="text" placeholder="Updated Date" value={section.editorialAuthor?.updatedDate || ''} onChange={(e) => patch({ editorialAuthor: { name: section.editorialAuthor?.name || '', role: section.editorialAuthor?.role || '', badge: section.editorialAuthor?.badge || '', updatedDate: e.target.value, bio: section.editorialAuthor?.bio || '' } })} className="rounded-lg border bg-white px-2.5 py-1.5" />
          <textarea rows={2} placeholder="Research Bio" value={section.editorialAuthor?.bio || ''} onChange={(e) => patch({ editorialAuthor: { name: section.editorialAuthor?.name || '', role: section.editorialAuthor?.role || '', badge: section.editorialAuthor?.badge || '', updatedDate: section.editorialAuthor?.updatedDate || '', bio: e.target.value } })} className="sm:col-span-2 rounded-lg border bg-white px-2.5 py-1.5" />
        </div>
      )}

      {section.type === 'interactive_comparison' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-bold text-slate-900">Interactive Comparison Table</div>
            <div className="text-[11px] text-slate-600">Configure which schools or colleges load into the live comparison table.</div>
          </div>
          <button type="button" onClick={() => setFilterModalTarget({ kind: 'comparison' })} className="rounded-xl bg-indigo-600 px-3.5 py-1.5 font-bold text-white cursor-pointer">
            ⚙ Configure Included Institutions
          </button>
        </div>
      )}

      {section.type === 'verified_reviews' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-bold text-slate-900">Genuine Approved Reviews Only</div>
            <div className="text-[11px] text-slate-600">Pulls real approved reviews from the DB. Never displays fabricated ratings.</div>
          </div>
          <div className="flex items-center gap-2">
            <label className="font-semibold">Max:</label>
            <input type="number" min={1} max={20} value={section.maxReviews || 6} onChange={(e) => patch({ maxReviews: Math.max(1, Math.min(20, Number(e.target.value) || 6)) })} className="w-16 rounded border bg-white px-2 py-1 text-center" />
            <button type="button" onClick={() => setFilterModalTarget({ kind: 'section_filters' })} className="rounded-lg border border-emerald-300 bg-white px-3 py-1 font-semibold text-emerald-700 cursor-pointer">⚙ Scope</button>
          </div>
        </div>
      )}

      {section.type === 'related_blogs' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div className="font-bold text-slate-900">Select Published Guides ({(section.selectedBlogIds || []).length} selected — empty shows latest 4)</div>
          <div className="max-h-44 divide-y divide-slate-100 overflow-y-auto rounded border bg-white">
            {blogsCatalog.map((b: any) => {
              const checked = (section.selectedBlogIds || []).includes(b.id);
              return (
                <label key={b.id} className="flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const cur = section.selectedBlogIds || [];
                      patch({ selectedBlogIds: checked ? cur.filter((x) => x !== b.id) : [...cur, b.id] });
                    }}
                  />
                  <span className="font-semibold">{b.title}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label className="mb-1 block font-bold text-slate-700">Rich Text Body Content (optional)</label>
        <RichTextEditor value={section.bodyHtml || ''} onChange={(html) => patch({ bodyHtml: html })} />
      </div>

      {/* Custom Table Builder inside ANY section */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-slate-900">Section Tables ({tables.length})</div>
            <div className="text-[11px] text-slate-500">Attach unlimited Manual or Dynamic Database tables to this section.</div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => addTable('dynamic')} className="rounded-xl bg-indigo-600 px-3.5 py-2 font-bold text-white cursor-pointer">+ Add Dynamic DB Table</button>
            <button type="button" onClick={() => addTable('manual')} className="rounded-xl border border-indigo-300 bg-white px-3.5 py-2 font-bold text-indigo-700 cursor-pointer">+ Add Manual Table</button>
          </div>
        </div>

        {tables.map((tbl, tIdx) => (
          <div key={tbl.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <input
                  type="text"
                  value={tbl.heading || ''}
                  onChange={(e) => updateTable(tIdx, (t) => ({ ...t, heading: e.target.value }))}
                  placeholder="Table Heading"
                  className="min-w-[200px] flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold"
                />
                <select
                  value={tbl.mode}
                  onChange={(e) => updateTable(tIdx, (t) => ({ ...t, mode: e.target.value as 'manual' | 'dynamic' }))}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-800"
                >
                  <option value="dynamic">Dynamic (Live DB)</option>
                  <option value="manual">Manual Editable Rows</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                  <input type="checkbox" checked={tbl.visible !== false} onChange={(e) => updateTable(tIdx, (t) => ({ ...t, visible: e.target.checked }))} />
                  Visible
                </label>
                <button type="button" onClick={() => patch({ tables: tables.filter((_, i) => i !== tIdx) })} className="rounded border border-rose-200 px-2 py-1 text-rose-600 cursor-pointer">Delete</button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input type="text" value={tbl.description || ''} onChange={(e) => updateTable(tIdx, (t) => ({ ...t, description: e.target.value }))} placeholder="Optional table description" className="rounded-lg border border-slate-200 px-2.5 py-1.5" />
              <input type="text" value={tbl.note || ''} onChange={(e) => updateTable(tIdx, (t) => ({ ...t, note: e.target.value }))} placeholder="Optional note below table" className="rounded-lg border border-slate-200 px-2.5 py-1.5" />
            </div>

            {tbl.mode === 'dynamic' ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3">
                <div>
                  <div className="font-bold text-indigo-900">
                    Dynamic · Scope: {tbl.filters?.institutionScope || 'boarding_school'} · {tbl.selectionMode || 'all_matching'} · Limit {tbl.limit || 10}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Columns: {(tbl.columns || []).map((c) => c.label).join(', ')}
                  </div>
                </div>
                <button type="button" onClick={() => setFilterModalTarget({ kind: 'table', tableIndex: tIdx })} className="rounded-xl bg-indigo-600 px-3.5 py-1.5 font-bold text-white cursor-pointer">
                  ⚙ Configure Filters, Columns &amp; Preview
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateTable(tIdx, (t) => {
                        const cols: AQTableColumnDef[] = [...(t.columns || []), { id: `c-${Date.now()}`, label: `Col ${(t.columns?.length || 0) + 1}`, field: 'city' }];
                        const rows: AQTableRowDef[] = (t.rows || []).map((r) => ({ ...r, cells: [...(r.cells || []), { text: '', href: '' }] }));
                        return { ...t, columns: cols, rows };
                      })
                    }
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 cursor-pointer"
                  >
                    + Add Column
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTable(tIdx, (t) => ({
                        ...t,
                        rows: [...(t.rows || []), { id: `r-${Date.now()}`, cells: (t.columns || []).map(() => ({ text: '', href: '' })) }],
                      }))
                    }
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 cursor-pointer"
                  >
                    + Add Row
                  </button>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b bg-slate-50">
                        <th className="w-12 px-2 py-1.5">Row</th>
                        {(tbl.columns || []).map((col, cIdx) => (
                          <th key={col.id} className="min-w-[155px] px-2 py-1.5">
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={col.label}
                                onChange={(e) =>
                                  updateTable(tIdx, (t) => ({
                                    ...t,
                                    columns: (t.columns || []).map((c, i) => (i === cIdx ? { ...c, label: e.target.value } : c)),
                                  }))
                                }
                                className="w-full rounded border bg-white px-2 py-1 text-[11px] font-bold"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateTable(tIdx, (t) => ({
                                    ...t,
                                    columns: (t.columns || []).filter((_, i) => i !== cIdx),
                                    rows: (t.rows || []).map((r) => ({ ...r, cells: (r.cells || []).filter((_, i) => i !== cIdx) })),
                                  }))
                                }
                                className="rounded border border-rose-200 bg-white px-1 text-[10px] text-rose-600 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(tbl.rows || []).map((row, rIdx) => (
                        <tr key={row.id || rIdx}>
                          <td className="px-2 py-1.5 align-top">
                            <button type="button" onClick={() => updateTable(tIdx, (t) => ({ ...t, rows: (t.rows || []).filter((_, i) => i !== rIdx) }))} className="rounded border border-rose-200 px-1.5 py-0.5 text-[10px] text-rose-600 cursor-pointer">✕</button>
                          </td>
                          {(tbl.columns || []).map((col, cIdx) => {
                            const cell = row.cells?.[cIdx] || { text: '', href: '' };
                            return (
                              <td key={`${row.id}-${col.id}`} className="px-2 py-1.5 space-y-1">
                                <input
                                  type="text"
                                  value={cell.text || ''}
                                  onChange={(e) =>
                                    updateTable(tIdx, (t) => ({
                                      ...t,
                                      rows: (t.rows || []).map((r, ri) => {
                                        if (ri !== rIdx) return r;
                                        const cells = (t.columns || []).map((_, ci) => r.cells?.[ci] || { text: '', href: '' });
                                        cells[cIdx] = { ...cells[cIdx], text: e.target.value };
                                        return { ...r, cells };
                                      }),
                                    }))
                                  }
                                  placeholder="Cell text"
                                  className="w-full rounded border px-2 py-1"
                                />
                                <input
                                  type="text"
                                  value={cell.href || ''}
                                  onChange={(e) =>
                                    updateTable(tIdx, (t) => ({
                                      ...t,
                                      rows: (t.rows || []).map((r, ri) => {
                                        if (ri !== rIdx) return r;
                                        const cells = (t.columns || []).map((_, ci) => r.cells?.[ci] || { text: '', href: '' });
                                        cells[cIdx] = { ...cells[cIdx], href: e.target.value };
                                        return { ...r, cells };
                                      }),
                                    }))
                                  }
                                  placeholder="Optional link URL"
                                  className="w-full rounded border border-slate-100 bg-slate-50 px-2 py-0.5 text-[10px] text-indigo-700"
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div>
        <label className="font-bold text-slate-700">Section Footnote (optional)</label>
        <input type="text" value={section.note || ''} onChange={(e) => patch({ note: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
      </div>

      <FilterBuilderModalAQ
        open={filterModalTarget !== null}
        title="Advanced Institution Filter & Table Builder"
        initialConfig={getInitialModalConfig()}
        filterOptions={filterOptions}
        dbFieldOptions={dbFieldOptions}
        sortOptions={sortOptions}
        schoolGroups={schoolGroups}
        hideColumns={filterModalTarget?.kind !== 'table'}
        onClose={() => setFilterModalTarget(null)}
        onApply={(cfg, preview) => {
          if (filterModalTarget?.kind === 'table') {
            updateTable(filterModalTarget.tableIndex, (t) => ({
              ...t,
              mode: 'dynamic',
              selectionMode: cfg.selectionMode,
              filters: cfg.filters,
              selectedSchoolIds: cfg.selectedSchoolIds,
              groupId: cfg.groupId,
              sortBy: cfg.sortBy,
              limit: cfg.limit,
              missingValueLabel: cfg.missingValueLabel,
              columns: cfg.columns,
              ...(preview ? { resolvedRows: preview.rows, totalMatching: preview.totalMatching, missingWarnings: preview.missingWarnings } : {}),
            }));
          } else if (filterModalTarget?.kind === 'comparison') {
            patch({
              comparisonConfig: {
                ...(section.comparisonConfig || {}),
                selectionMode: cfg.selectionMode,
                filters: cfg.filters,
                selectedSchoolIds: cfg.selectedSchoolIds,
                groupId: cfg.groupId,
                sortBy: cfg.sortBy,
                limit: cfg.limit,
              },
            });
          } else {
            patch({ filters: cfg.filters });
          }
          setFilterModalTarget(null);
        }}
        onSaveAsTemplate={
          onSaveAsTemplate
            ? (cfg) => {
                onSaveAsTemplate(cfg, section.heading || 'Custom Template', section.type);
                setFilterModalTarget(null);
              }
            : undefined
        }
        onSaveAsGroup={
          onSaveAsGroup
            ? (cfg) => {
                onSaveAsGroup(cfg, `${section.heading || 'Custom'} Group`);
                setFilterModalTarget(null);
              }
            : undefined
        }
      />
    </div>
  );
}
