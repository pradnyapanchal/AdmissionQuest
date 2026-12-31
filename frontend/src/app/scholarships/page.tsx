'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, MapPin, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { buildSimplePageJsonLd } from '@/lib/seo';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';

interface ScholarshipRow {
  id: number;
  name: string;
  amount_raw?: string;
  eligibility?: string;
  college__id: number;
  college__name: string;
  college__slug: string;
  college__city?: string;
  college__state?: string;
  college__sections?: string[];
}

export default function ScholarshipsDirectoryPage() {
  const [items, setItems] = useState<ScholarshipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [stream, setStream] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/sections/scholarships-directory/', {
        params: {
          ...(stream ? { stream } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      })
      .then((res) => {
        if (!active) return;
        setItems(Array.isArray(res.data?.results) ? res.data.results : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stream, search]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#f0f6ff] via-[#f8fbff] to-white text-[#0b1e4d]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildSimplePageJsonLd({
              title: 'College Scholarships & Merit Financial Aid in India | AdmissionQuest',
              description:
                'Discover verified college scholarships, merit waivers, and financial aid across Engineering and Management institutes in India.',
              path: '/scholarships',
              breadcrumbName: 'Scholarships',
              pageType: 'CollectionPage',
              items: items.slice(0, 20).map((it) => ({
                name: `${it.name}${it.college__name ? ` - ${it.college__name}` : ''}`,
                url: getInstitutionProfilePath({ kind: 'college', sections: (it as any).college__sections || (it as any).sections, slug: it.college__slug }, undefined, 'scholarships'),
              })),
            })
          ),
        }}
      />
      <SiteHeader />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full space-y-8">
        <div className="rounded-3xl bg-white border border-[#bfdbfe] shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[11px] font-bold uppercase tracking-wider text-[#1d4ed8]">
                <Award className="w-3.5 h-3.5" />
                Verified Scholarships Directory
              </span>
              <h1
                className="mt-2 text-2xl sm:text-4xl font-bold text-[#0b1e4d] tracking-tight m-0"
                style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
              >
                College Scholarships &amp; Merit Financial Aid in India
              </h1>
              <p className="mt-2 text-sm text-[#334e7b] max-w-3xl m-0">
                Browse merit-based, need-based, and entrance-exam scholarships published across engineering and management colleges on AdmissionQuest.
              </p>
            </div>
            <div className="text-xs font-bold px-3.5 py-2 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#0b1e4d]">
              {items.length} Scholarships Listed
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="relative flex items-center flex-1 min-w-[220px] max-w-md rounded-full bg-[#f8fbff] border border-[#93c5fd] px-3.5 py-2">
              <Search className="w-4 h-4 text-[#1d4ed8] shrink-0" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search scholarship, college, or city..."
                className="w-full bg-transparent pl-2.5 text-xs sm:text-sm text-[#0b1e4d] placeholder-[#64748b] outline-none"
              />
            </div>
            <div className="flex flex-wrap max-w-full items-center gap-1 rounded-2xl sm:rounded-full bg-[#eff6ff] p-1 border border-[#bfdbfe]">
              {[
                ['', 'All Streams'],
                ['engineering', 'Engineering'],
                ['management', 'Management'],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStream(val)}
                  style={
                    stream === val
                      ? { background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }
                      : { color: '#1e3a8a' }
                  }
                  className="px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap transition cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-52 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#bfdbfe] p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#0b1e4d]">No matching scholarships found.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStream('');
              }}
              style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }}
              className="px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-white border border-[#bfdbfe] shadow-xs hover:shadow-md transition p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1d4ed8]">
                      <MapPin className="w-3.5 h-3.5" />
                      {[s.college__city, s.college__state].filter(Boolean).join(', ') || 'India'}
                    </span>
                    {s.amount_raw && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#f0fdfa] border border-[#99f6e4] text-[11px] font-bold text-[#0f766e]">
                        {s.amount_raw}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0b1e4d] leading-snug m-0">
                    {s.name}
                  </h2>
                  <div className="text-xs font-semibold text-[#1e3a8a]">
                    {s.college__name}
                  </div>
                  {s.eligibility && (
                    <p className="text-xs text-[#475569] leading-relaxed line-clamp-3 m-0">
                      {s.eligibility}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <Link
                    href={getInstitutionProfilePath({ kind: 'college', sections: (s as any).college__sections || (s as any).sections, slug: s.college__slug }, undefined, 'scholarships')}
                    style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }}
                    className="block w-full text-center px-4 py-2 rounded-full text-xs font-bold hover:brightness-110 transition no-underline"
                  >
                    View Scholarship &amp; College Profile →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
