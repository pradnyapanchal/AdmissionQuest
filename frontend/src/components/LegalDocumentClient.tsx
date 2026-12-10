'use client';

import React, { useEffect, useState } from 'react';
import { PublicPageShell } from '@/components/PublicPageShell';

interface Clause {
  title: string;
  text: string;
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');

export function LegalDocumentClient({
  slug,
  defaultTitle,
  subtitle,
  defaultClauses,
}: {
  slug: 'legal-privacy' | 'legal-terms' | 'legal-refund';
  defaultTitle: string;
  subtitle: string;
  defaultClauses: Clause[];
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [clauses, setClauses] = useState<Clause[]>(defaultClauses);
  const [search, setSearch] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string>('');

  useEffect(() => {
    fetch(`${API_BASE}/sections/editorial/?kind=legal`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const rows = Array.isArray(raw) ? raw : raw?.results || [];
        const doc = rows.find((x: any) => x.slug === slug);
        if (doc) {
          if (doc.title) setTitle(doc.title);
          if (doc.updated_at) setUpdatedAt(doc.updated_at);
          try {
            const parsed = JSON.parse(doc.body || '{}');
            if (Array.isArray(parsed.clauses) && parsed.clauses.length > 0) {
              setClauses(parsed.clauses);
            }
          } catch {}
        }
      })
      .catch(() => {});
  }, [slug]);

  const filtered = clauses.filter(
    (c) =>
      !search.trim() ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.text.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PublicPageShell title={title} subtitle={subtitle} badge="Legal & Policy">
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search policy clauses..."
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
          />
          <span className="text-[11px] font-semibold text-slate-500">
            {filtered.length} Section{filtered.length === 1 ? '' : 's'}
            {updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleDateString('en-IN')}` : ''}
          </span>
        </div>

        <div className="space-y-4">
          {filtered.map((cl, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2 className="text-base font-bold text-slate-900">{cl.title}</h2>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{cl.text}</p>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No policy clauses match your search.
            </div>
          )}
        </div>
      </div>
    </PublicPageShell>
  );
}
