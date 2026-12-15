'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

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
  const [sub, setSub] = useState(subtitle);
  const [clauses, setClauses] = useState<Clause[]>(defaultClauses);

  useEffect(() => {
    fetch(`${API_BASE}/sections/editorial/?kind=legal&_t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const rows = Array.isArray(raw) ? raw : raw?.results || [];
        const doc = rows.find((x: any) => x.slug === slug);
        if (doc) {
          if (doc.title) setTitle(doc.title);
          if (doc.summary && !String(doc.summary).startsWith('Legal policy document for /')) {
            setSub(doc.summary);
          }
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

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Unified Shared AdmissionQuest Navigation Header */}
      <SiteHeader />

      {/* Soft Light Blue Centered Header Banner */}
      <section className="bg-[#eaf2fb] border-b border-blue-100 py-14 sm:py-16 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <p className="text-xs sm:text-sm font-semibold text-[#1d4ed8] mb-2">{title}</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">{title}</h1>
          {sub && (
            <p className="mt-3 text-sm sm:text-base text-slate-500 max-w-2xl mx-auto leading-relaxed">
              {sub}
            </p>
          )}
          <div className="mt-5 flex items-center justify-center gap-4 text-xs font-semibold text-slate-500">
            <Link href="/privacy" className={`hover:text-blue-700 ${slug === 'legal-privacy' ? 'text-blue-700 underline underline-offset-4' : ''}`}>Privacy Policy</Link>
            <span>·</span>
            <Link href="/terms" className={`hover:text-blue-700 ${slug === 'legal-terms' ? 'text-blue-700 underline underline-offset-4' : ''}`}>Terms of Service</Link>
            <span>·</span>
            <Link href="/refund" className={`hover:text-blue-700 ${slug === 'legal-refund' ? 'text-blue-700 underline underline-offset-4' : ''}`}>Refund Policy</Link>
          </div>
        </div>
      </section>

      {/* Clean White Editorial Reading Column */}
      <main className="flex-1 bg-white py-12 px-5 sm:px-6">
        <div className="max-w-3xl mx-auto space-y-10">
          {clauses.map((cl, idx) => (
            <section key={idx} className="space-y-3">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {cl.title}
              </h2>
              <div className="text-sm sm:text-[15px] text-slate-600 leading-7 whitespace-pre-line">
                {cl.text}
              </div>
            </section>
          ))}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
