'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

interface Clause {
  title: string;
  text: string;
}

const API_BASE = (
  typeof window !== 'undefined' ? '/api' : process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8002/api'
).replace(/\/+$/, '');

export function LegalDocumentClient({
  slug,
  defaultTitle,
  subtitle,
  defaultClauses,
  initialTitle,
  initialSub,
  initialClauses,
}: {
  slug: 'legal-privacy' | 'legal-terms' | 'legal-refund';
  defaultTitle: string;
  subtitle: string;
  defaultClauses: Clause[];
  initialTitle?: string;
  initialSub?: string;
  initialClauses?: Clause[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle || defaultTitle);
  const [sub, setSub] = useState(initialSub || subtitle);
  const [clauses, setClauses] = useState<Clause[]>(
    Array.isArray(initialClauses) && initialClauses.length > 0 ? initialClauses : defaultClauses
  );

  useEffect(() => {
    if (initialTitle || (Array.isArray(initialClauses) && initialClauses.length > 0)) return;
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

  const badgeText =
    slug === 'legal-privacy'
      ? 'Student & Parent Data Protection'
      : slug === 'legal-terms'
        ? 'Platform Rules & Verified Disclosures'
        : 'Transparent Billing & Cancellation';

  return (
    <div
      className="min-h-screen flex flex-col text-[#0b1e4d] relative overflow-hidden"
      style={{
        background:
          'radial-gradient(900px 460px at 8% 12%, rgba(37, 99, 235, 0.11), transparent 62%), radial-gradient(820px 480px at 94% 88%, rgba(13, 148, 136, 0.11), transparent 60%), linear-gradient(180deg, #f3f7ff 0%, #ebf3ff 52%, #f4f8ff 100%)',
      }}
    >
      {/* Find-Your-Path Organic Floating Background Blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-20 w-[340px] h-[290px] blur-[2px] opacity-95"
        style={{
          borderRadius: '58% 42% 62% 38% / 44% 56% 44% 56%',
          background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.22), rgba(14, 165, 233, 0.08))',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 top-12 w-[310px] h-[260px] blur-[2px] opacity-95"
        style={{
          borderRadius: '58% 42% 62% 38% / 44% 56% 44% 56%',
          background: 'linear-gradient(135deg, rgba(13, 148, 136, 0.2), rgba(59, 130, 246, 0.08))',
        }}
      />

      {/* Unified Shared AdmissionQuest Navigation Header */}
      <SiteHeader />

      <main className="flex-1 min-h-[68vh] relative z-10">
        {/* About-Style Hero Header */}
        <header className="relative py-10 sm:py-14 border-b border-[#bfdbfe]/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3 py-1 text-xs font-bold text-[#0b1e4d] hover:border-[#1d4ed8] cursor-pointer shadow-2xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3.5 py-1 text-xs font-extrabold text-[#1d4ed8] shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#0d9488]" /> {badgeText}
                </span>
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-tight text-[#0b1e4d] m-0"
                style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
              >
                {title}
              </h1>

              {sub && (
                <p className="text-base sm:text-[17px] text-[#334e7b] leading-relaxed m-0">
                  {sub}
                </p>
              )}
            </div>

            {/* Policy Switcher Pills */}
            <nav aria-label="Legal policies" className="flex flex-wrap items-center gap-2">
              {[
                { id: 'legal-privacy', href: '/privacy', label: 'Privacy Policy' },
                { id: 'legal-terms', href: '/terms', label: 'Terms of Use' },
                { id: 'legal-refund', href: '/refund', label: 'Refund Policy' },
              ].map((item) => {
                const active = slug === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition no-underline ${
                      active
                        ? 'bg-[#0b1e4d] text-white shadow-sm'
                        : 'bg-white border border-[#bfdbfe] text-[#0b1e4d] hover:border-[#1d4ed8]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Main Content Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Quick Index + Trust Box */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[#bfdbfe] bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1d4ed8]">
                <FileText className="w-4 h-4" /> Policy Sections ({clauses.length})
              </div>
              <ul className="space-y-2 m-0 pl-0 list-none">
                {clauses.map((cl, idx) => (
                  <li key={idx}>
                    <a
                      href={`#clause-${idx + 1}`}
                      className="flex items-start gap-2.5 text-xs sm:text-[13px] font-semibold text-[#334e7b] hover:text-[#1d4ed8] no-underline py-1"
                    >
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-[10px] font-bold shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="leading-snug">{cl.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#bfdbfe] border-l-4 border-l-[#1d4ed8] bg-white p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0b1e4d]">
                <ShieldCheck className="w-4 h-4 text-[#0d9488]" /> AdmissionQuest Transparency
              </div>
              <ul className="space-y-2 text-xs text-[#334e7b] m-0 pl-0 list-none">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0d9488] shrink-0 mt-0.5" />
                  <span>Student &amp; parent contact details are never sold to third-party brokers.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0d9488] shrink-0 mt-0.5" />
                  <span>Need clarification? Reach our compliance desk anytime.</span>
                </li>
              </ul>
              <Link
                href="/counselling"
                className="inline-flex items-center justify-center w-full mt-1 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#0b1e4d] text-white text-xs font-bold shadow-xs hover:brightness-110 no-underline"
              >
                Contact Support Desk →
              </Link>
            </div>
          </aside>

          {/* Right Clauses Cards */}
          <div className="lg:col-span-8 space-y-5">
            {clauses.map((cl, idx) => (
              <article
                key={idx}
                id={`clause-${idx + 1}`}
                className="scroll-mt-24 rounded-2xl border border-[#bfdbfe] bg-white p-6 sm:p-8 shadow-sm space-y-3"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-xs font-extrabold tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h2
                    className="text-xl sm:text-2xl font-bold text-[#0b1e4d] tracking-tight m-0"
                    style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                  >
                    {cl.title}
                  </h2>
                </div>
                <div className="text-sm sm:text-[15.5px] text-[#334e7b] leading-relaxed whitespace-pre-line pt-1">
                  {cl.text}
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
