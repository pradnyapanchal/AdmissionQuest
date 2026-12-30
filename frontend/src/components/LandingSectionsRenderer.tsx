'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

export interface AQCustomFaqItem {
  id?: string;
  question: string;
  answer: string;
  linkLabel?: string;
  linkHref?: string;
  status?: 'active' | 'disabled';
  order?: number;
}

export interface AQTableColumnDef {
  id: string;
  label: string;
  field?: string;
}

export interface AQTableCellValue {
  text: string;
  href?: string;
}

export interface AQTableRowDef {
  id: string;
  cells: AQTableCellValue[];
}

export interface AQSectionFilterConfig {
  institutionScope?: string;
  combinator?: 'AND' | 'OR';
  states?: string[];
  cities?: string[];
  localities?: string[];
  pincode?: string;
  categories?: string[];
  boards?: string[];
  genders?: string[];
  feeMin?: number | string;
  feeMax?: number | string;
  foundedMin?: number | string;
  foundedMax?: number | string;
  ownership?: string;
  hasStr?: boolean;
  admissionsOpen?: boolean;
  verifiedOnly?: boolean;
  featuredOnly?: boolean;
  internationalOnly?: boolean;
  search?: string;
}

export interface AQCustomTableConfig {
  id: string;
  heading: string;
  description?: string;
  note?: string;
  visible?: boolean;
  mode: 'manual' | 'dynamic';
  selectionMode?: 'all_matching' | 'manual' | 'group';
  groupId?: string;
  selectedSchoolIds?: (number | string)[];
  filters?: AQSectionFilterConfig;
  sortBy?: string;
  limit?: number;
  missingValueLabel?: string;
  columns: AQTableColumnDef[];
  rows?: AQTableRowDef[];
  resolvedRows?: AQTableRowDef[];
  totalMatching?: number;
  missingWarnings?: string[];
}

export interface AQLandingSection {
  id: string;
  type: string;
  heading: string;
  intro?: string;
  note?: string;
  bodyHtml?: string;
  visible: boolean;
  order: number;
  source?: string;
  sharedSourceId?: string;
  templateId?: string;
  tables?: AQCustomTableConfig[];
  links?: { label: string; href: string }[];
  highlightsRows?: { id?: string; category: string; details: string }[];
  resolvedHighlights?: { id?: string; category: string; details: string }[];
  quickFacts?: { id?: string; label: string; value: string; note?: string }[];
  admissionSteps?: { id?: string; stepNumber?: number; title: string; description: string; timeline?: string }[];
  documentsRequired?: string[];
  editorialAuthor?: { name: string; role: string; badge?: string; updatedDate?: string; bio: string };
  filters?: AQSectionFilterConfig;
  comparisonConfig?: {
    selectionMode?: 'all_matching' | 'manual' | 'group';
    groupId?: string;
    selectedSchoolIds?: (number | string)[];
    filters?: AQSectionFilterConfig;
    sortBy?: string;
    limit?: number;
    enableSearch?: boolean;
    enableBoardFilter?: boolean;
    enableFeeFilter?: boolean;
    enableSort?: boolean;
  };
  comparisonSchools?: any[];
  comparisonTotal?: number;
  maxReviews?: number;
  resolvedReviews?: any[];
  reviewsCount?: number;
  reviewsAverage?: number;
  selectedBlogIds?: string[];
  resolvedBlogs?: any[];
  enableFaqSchema?: boolean;
}

function sanitizeRichHtml(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/<(script|style|iframe|object|embed|form|input|meta|link)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|input|meta|link)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\b(href|src)\s*=\s*(['"])\s*(?:javascript|vbscript|data):[\s\S]*?\2/gi, '$1="#"');
}

function safeHref(raw?: string): string {
  const s = (raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/') || s.startsWith('https://') || s.startsWith('http://') || s.startsWith('#')) {
    return s;
  }
  return '';
}

function renderCustomTable(tbl: AQCustomTableConfig, compact?: boolean) {
  if (tbl.visible === false) return null;
  const cols = Array.isArray(tbl.columns) ? tbl.columns : [];
  const rows = Array.isArray(tbl.resolvedRows)
    ? tbl.resolvedRows
    : Array.isArray(tbl.rows)
      ? tbl.rows
      : [];

  return (
    <div key={tbl.id} className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {(tbl.heading || tbl.description) && (
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 sm:px-5">
          {tbl.heading && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">{tbl.heading}</h3>
              {tbl.mode === 'dynamic' && typeof tbl.totalMatching === 'number' && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  Live Data · {tbl.totalMatching} matching
                </span>
              )}
            </div>
          )}
          {tbl.description && <p className="mt-1 text-xs text-slate-600">{tbl.description}</p>}
        </div>
      )}

      {cols.length === 0 ? (
        <div className="px-5 py-6 text-center text-xs text-slate-500">No table columns configured.</div>
      ) : rows.length === 0 ? (
        <div className="px-5 py-6 text-center text-xs text-slate-500">
          No matching institutions available for this table yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className={`w-full border-collapse text-left ${compact ? 'text-xs' : 'text-sm'}`}>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                {cols.map((c) => (
                  <th key={c.id} className="whitespace-nowrap px-4 py-3">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, rIdx) => (
                <tr key={row.id || rIdx} className="transition-colors hover:bg-slate-50">
                  {cols.map((c, cIdx) => {
                    const cell = row.cells?.[cIdx];
                    const text = (cell?.text ?? '').toString().trim() || tbl.missingValueLabel || 'Not Available';
                    const href = safeHref(cell?.href);
                    return (
                      <td
                        key={`${row.id || rIdx}-${c.id}`}
                        className={`px-4 py-3 align-top ${cIdx === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'}`}
                      >
                        {href ? (
                          href.startsWith('/') ? (
                            <Link href={href} className="font-semibold text-indigo-700 hover:underline">
                              {text}
                            </Link>
                          ) : (
                            <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-700 hover:underline">
                              {text}
                            </a>
                          )
                        ) : (
                          <span>{text}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tbl.note && (
        <div className="border-t border-slate-100 bg-amber-50/50 px-4 py-2.5 text-xs text-slate-600 sm:px-5">
          <strong className="font-semibold text-slate-800">Note:</strong> {tbl.note}
        </div>
      )}
    </div>
  );
}

function InteractiveComparisonBlockAQ({ section }: { section: AQLandingSection }) {
  const items = section.comparisonSchools || [];
  const cfg = section.comparisonConfig || {};
  const [search, setSearch] = useState('');
  const [board, setBoard] = useState('');
  const [feeBand, setFeeBand] = useState('');
  const [sortBy, setSortBy] = useState(cfg.sortBy || 'highest_rated');

  const availableBoards = useMemo(() => {
    const s = new Set<string>();
    for (const sc of items) {
      for (const b of sc.boardsList || (sc.boardsOrStreams ? String(sc.boardsOrStreams).split(',').map((x: string) => x.trim()) : [])) {
        if (b) s.add(b);
      }
    }
    return Array.from(s).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((sc: any) => {
      if (q && !`${sc.name} ${sc.city} ${sc.locality || ''} ${sc.boardsOrStreams || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      if (board && !String(sc.boardsOrStreams || '').toLowerCase().includes(board.toLowerCase())) {
        return false;
      }
      if (feeBand) {
        const f = Number(sc.feeMin || sc.feeMax || 0);
        if (feeBand === 'under1l' && !(f > 0 && f <= 100000)) return false;
        if (feeBand === '1to3l' && !(f > 100000 && f <= 300000)) return false;
        if (feeBand === '3to6l' && !(f > 300000 && f <= 600000)) return false;
        if (feeBand === 'above6l' && !(f > 600000)) return false;
      }
      return true;
    });
    return [...list].sort((a: any, b: any) => {
      if (sortBy === 'lowest_fees') return (a.feeMin || 99999999) - (b.feeMin || 99999999);
      if (sortBy === 'highest_fees') return (b.feeMax || b.feeMin || 0) - (a.feeMax || a.feeMin || 0);
      if (sortBy === 'most_viewed') return (b.views || 0) - (a.views || 0);
      if (sortBy === 'alphabetical') return String(a.name).localeCompare(String(b.name));
      return (Number(b.rating || 0) - Number(a.rating || 0)) || ((b.reviews || 0) - (a.reviews || 0));
    });
  }, [items, search, board, feeBand, sortBy]);

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {cfg.enableSearch !== false && (
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search institution or city..."
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
          />
        )}
        {cfg.enableBoardFilter !== false && (
          <select value={board} onChange={(e) => setBoard(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900">
            <option value="">All Boards / Streams</option>
            {availableBoards.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        )}
        {cfg.enableFeeFilter !== false && (
          <select value={feeBand} onChange={(e) => setFeeBand(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900">
            <option value="">All Fee Ranges</option>
            <option value="under1l">Under ₹1 Lakh / yr</option>
            <option value="1to3l">₹1L – ₹3L / yr</option>
            <option value="3to6l">₹3L – ₹6L / yr</option>
            <option value="above6l">Above ₹6L / yr</option>
          </select>
        )}
        {cfg.enableSort !== false && (
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900">
            <option value="highest_rated">Sort: Highest Rated</option>
            <option value="lowest_fees">Sort: Lowest Fees</option>
            <option value="highest_fees">Sort: Highest Fees</option>
            <option value="most_viewed">Sort: Most Viewed</option>
            <option value="alphabetical">Sort: A – Z</option>
          </select>
        )}
      </div>

      <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
        <span>Showing <strong className="text-slate-900">{filtered.length}</strong> of {items.length} institutions</span>
        {(search || board || feeBand) && (
          <button type="button" onClick={() => { setSearch(''); setBoard(''); setFeeBand(''); }} className="font-semibold text-indigo-600 hover:underline cursor-pointer">
            Reset Filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
          No institutions match your current filters.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="px-3 py-2.5">Institution Name</th>
                <th className="px-3 py-2.5">Board / Stream</th>
                <th className="px-3 py-2.5">Annual Fees</th>
                <th className="px-3 py-2.5">City / State</th>
                <th className="px-3 py-2.5">Genuine Rating</th>
                <th className="px-3 py-2.5">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((sc: any) => (
                <tr key={sc.compositeId || sc.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    <Link href={sc.href || '#'} className="text-indigo-700 hover:underline">{sc.name}</Link>
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">{sc.boardsOrStreams || 'Not Available'}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-800">{sc.feeLabel || 'Not Available'}</td>
                  <td className="px-3 py-2.5 text-slate-700">{sc.location || 'Not Available'}</td>
                  <td className="px-3 py-2.5 text-slate-700">
                    {sc.reviews > 0 && sc.rating ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        ★ {sc.rating} ({sc.reviews})
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">No reviews yet</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <Link href={sc.href || '#'} className="inline-flex rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FaqAccordionAQ({ faqs, enableSchema }: { faqs: AQCustomFaqItem[]; enableSchema?: boolean }) {
  const active = (faqs || []).filter((f) => f.status !== 'disabled' && f.question && f.answer);
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  if (active.length === 0) {
    return (
      <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
        No FAQs published for this page yet.
      </div>
    );
  }
  const schemaJson =
    enableSchema !== false
      ? JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: active.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer.replace(/<[^>]+>/g, '') },
          })),
        })
      : null;

  return (
    <div className="mt-4 space-y-2.5">
      {schemaJson && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJson }} />}
      {active.map((faq, idx) => {
        const isOpen = openIdx === idx;
        const href = safeHref(faq.linkHref);
        return (
          <div key={faq.id || idx} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
            >
              <span>{faq.question}</span>
              <span className="text-base text-indigo-600">{isOpen ? '−' : '+'}</span>
            </button>
            {isOpen && (
              <div className="border-t border-slate-100 px-4 py-3 text-sm leading-relaxed text-slate-600">
                <div dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(faq.answer) }} />
                {href && faq.linkLabel && (
                  <div className="mt-2">
                    <Link href={href} className="text-xs font-semibold text-indigo-600 hover:underline">
                      {faq.linkLabel} →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function LandingSectionsRenderer({
  sections,
  faqs = [],
  compact = false,
  className = '',
}: {
  sections: AQLandingSection[];
  faqs?: AQCustomFaqItem[];
  compact?: boolean;
  className?: string;
}) {
  const visible = useMemo(
    () => (sections || []).filter((s) => s && s.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [sections],
  );
  if (visible.length === 0) return null;

  return (
    <div className={`space-y-8 ${className}`}>
      {visible.map((sec) => (
        <section key={sec.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          {sec.heading && (
            <h2 className={`${compact ? 'text-lg' : 'text-xl sm:text-2xl'} font-bold tracking-tight text-slate-900`}>
              {sec.heading}
            </h2>
          )}
          {sec.intro && <p className="mt-2 text-sm leading-relaxed text-slate-600">{sec.intro}</p>}

          {sec.type === 'key_highlights' && (sec.resolvedHighlights || sec.highlightsRows) && (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <th className="w-1/3 px-4 py-3">Category</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(sec.resolvedHighlights || sec.highlightsRows || []).map((row, idx) => (
                    <tr key={row.id || idx}>
                      <td className="px-4 py-3 font-semibold text-slate-800">{row.category}</td>
                      <td className="px-4 py-3 text-slate-700">{row.details || 'Not Available'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {sec.type === 'quick_facts' && Array.isArray(sec.quickFacts) && sec.quickFacts.length > 0 && (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sec.quickFacts.map((qf, idx) => (
                <div key={qf.id || idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">{qf.label}</div>
                  <div className="mt-1 text-base font-bold text-slate-900">{qf.value}</div>
                  {qf.note && <div className="mt-1 text-xs text-slate-500">{qf.note}</div>}
                </div>
              ))}
            </div>
          )}

          {sec.type === 'admission_process' && (
            <div className="mt-4 space-y-5">
              {Array.isArray(sec.admissionSteps) && sec.admissionSteps.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {sec.admissionSteps.map((st, idx) => (
                    <div key={st.id || idx} className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                        {st.stepNumber || idx + 1}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{st.title}</h3>
                          {st.timeline && (
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                              {st.timeline}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{st.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {Array.isArray(sec.documentsRequired) && sec.documentsRequired.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Required Admission Documents</h3>
                  <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {sec.documentsRequired.map((doc, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                        <span className="text-emerald-600">✓</span>
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {sec.type === 'editorial_desk' && sec.editorialAuthor && (
            <div className="mt-4 flex flex-col gap-4 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 sm:flex-row sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-base font-bold text-white">
                {(sec.editorialAuthor.name || 'AQ').slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{sec.editorialAuthor.name}</span>
                  {sec.editorialAuthor.badge && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {sec.editorialAuthor.badge}
                    </span>
                  )}
                  {sec.editorialAuthor.updatedDate && (
                    <span className="text-[11px] text-slate-500">Updated {sec.editorialAuthor.updatedDate}</span>
                  )}
                </div>
                {sec.editorialAuthor.role && <div className="text-xs font-medium text-indigo-700">{sec.editorialAuthor.role}</div>}
                {sec.editorialAuthor.bio && <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{sec.editorialAuthor.bio}</p>}
              </div>
            </div>
          )}

          {sec.type === 'verified_reviews' && (
            <div className="mt-4">
              {Array.isArray(sec.resolvedReviews) && sec.resolvedReviews.length > 0 ? (
                <>
                  <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
                      ★ {sec.reviewsAverage || 0} Average Rating
                    </span>
                    <span>Based on {sec.reviewsCount || sec.resolvedReviews.length} genuine approved reviews</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {sec.resolvedReviews.map((rv: any) => (
                      <div key={rv.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-bold text-slate-900">{rv.author}</div>
                            <div className="text-[11px] text-slate-500">{rv.role} · {rv.createdAt}</div>
                          </div>
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                            ★ {rv.rating}/5
                          </span>
                        </div>
                        {rv.schoolName && (
                          <div className="mt-1.5 text-xs font-semibold text-indigo-700">
                            {rv.schoolHref ? <Link href={rv.schoolHref} className="hover:underline">{rv.schoolName}</Link> : rv.schoolName}
                          </div>
                        )}
                        <p className="mt-2 text-xs leading-relaxed text-slate-700">{rv.text}</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                  No published parent reviews yet.
                </div>
              )}
            </div>
          )}

          {sec.type === 'interactive_comparison' && <InteractiveComparisonBlockAQ section={sec} />}
          {sec.type === 'faqs' && <FaqAccordionAQ faqs={faqs} enableSchema={sec.enableFaqSchema} />}

          {sec.type === 'related_blogs' && (
            <div className="mt-4">
              {Array.isArray(sec.resolvedBlogs) && sec.resolvedBlogs.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {sec.resolvedBlogs.map((blog: any) => (
                    <Link
                      key={blog.id}
                      href={`/news/${blog.slug}`}
                      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-sm"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">{blog.category || 'Guide'}</span>
                      <h3 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-indigo-700">{blog.title}</h3>
                      {blog.excerpt && <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{blog.excerpt}</p>}
                      <span className="mt-3 text-xs font-semibold text-indigo-600">Read Guide →</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                  No published guides linked yet.
                </div>
              )}
            </div>
          )}

          {sec.bodyHtml && sec.bodyHtml.trim() && (
            <div
              className="prose prose-sm mt-4 max-w-none text-slate-700"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(sec.bodyHtml) }}
            />
          )}

          {Array.isArray(sec.tables) && sec.tables.length > 0 && (
            <div className="space-y-4">
              {sec.tables.map((tbl) => renderCustomTable(tbl, compact))}
            </div>
          )}

          {Array.isArray(sec.links) && sec.links.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {sec.links.map((lk, idx) => {
                const href = safeHref(lk.href);
                if (!href) return null;
                return (
                  <Link
                    key={idx}
                    href={href}
                    className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    {lk.label} →
                  </Link>
                );
              })}
            </div>
          )}

          {sec.note && (
            <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <strong className="text-slate-800">Note:</strong> {sec.note}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
