'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, GraduationCap, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { buildSimplePageJsonLd } from '@/lib/seo';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';

interface ExamDirectoryItem {
  exam: string;
  streams: string[];
  colleges_count: number;
  colleges: Array<{ id: number; name: string; slug: string; city?: string; state?: string }>;
  upcoming_dates: Array<{ event: string; date_text: string; status?: string }>;
}

export default function ExamsDirectoryPage() {
  const [items, setItems] = useState<ExamDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [stream, setStream] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/sections/exams-directory/', {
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

  const examLandingHref = (exName: string, streams: string[]) => {
    const low = exName.toLowerCase();
    const map: Record<string, string> = {
      'jee main': '/jee-main-colleges',
      'mht-cet': '/mht-cet-colleges',
      cat: '/cat-colleges',
      cmat: '/cmat-colleges',
      xat: '/xat-colleges',
      mat: '/mat-colleges',
      gate: '/gate-colleges',
      bitsat: '/bitsat-colleges',
      viteee: '/viteee-colleges',
      comedk: '/comedk-colleges',
      snap: '/snap-colleges',
      nmat: '/nmat-colleges',
      gmat: '/gmat-colleges',
    };
    if (map[low]) return map[low];
    if (streams.includes('management') && !streams.includes('engineering')) {
      return '/management-colleges';
    }
    if (streams.includes('engineering')) {
      return '/engineering-colleges';
    }
    return '/colleges';
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#f0f6ff] via-[#f8fbff] to-white text-[#0b1e4d]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildSimplePageJsonLd({
              title: 'Upcoming Entrance Exams & Accepting Colleges in India | AdmissionQuest',
              description:
                'Explore JEE Main, CAT, MHT-CET, CLAT, GATE, and boarding school entrance exams with important dates and accepting colleges in India.',
              path: '/exams',
              breadcrumbName: 'Entrance Exams',
              pageType: 'CollectionPage',
              items: items.slice(0, 20).map((it) => ({ name: it.exam, url: examLandingHref(it.exam, it.streams) })),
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
                <Calendar className="w-3.5 h-3.5" />
                Live Entrance Exam Directory
              </span>
              <h1
                className="mt-2 text-2xl sm:text-4xl font-bold text-[#0b1e4d] tracking-tight m-0"
                style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
              >
                Upcoming Entrance Exams &amp; Accepting Colleges in India
              </h1>
              <p className="mt-2 text-sm text-[#334e7b] max-w-3xl m-0">
                Explore every engineering and management entrance exam aggregated directly from verified college profiles on AdmissionQuest, including exam schedules and accepting institutions.
              </p>
            </div>
            <div className="text-xs font-bold px-3.5 py-2 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#0b1e4d]">
              {items.length} Entrance Exams Listed
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="relative flex items-center flex-1 min-w-[220px] max-w-md rounded-full bg-[#f8fbff] border border-[#93c5fd] px-3.5 py-2">
              <Search className="w-4 h-4 text-[#1d4ed8] shrink-0" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search exam (e.g. JEE Main, GATE, CAT, CMAT)..."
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
              <div key={i} className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#bfdbfe] p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#0b1e4d]">No matching entrance exams found.</p>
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
            {items.map((ex) => (
              <div
                key={ex.exam}
                className="rounded-2xl bg-white border border-[#bfdbfe] shadow-xs hover:shadow-md transition p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap gap-1.5 mb-1.5">
                        {ex.streams.map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[10px] font-bold uppercase tracking-wider text-[#1d4ed8]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                      <h2 className="text-lg font-bold text-[#0b1e4d] m-0">{ex.exam}</h2>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f0fdfa] border border-[#99f6e4] text-[11px] font-bold text-[#0f766e]">
                      <GraduationCap className="w-3.5 h-3.5" />
                      {ex.colleges_count.toLocaleString('en-IN')} Colleges
                    </span>
                  </div>

                  {ex.upcoming_dates.length > 0 && (
                    <div className="rounded-xl bg-[#f8fbff] border border-[#dbeafe] p-3 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#1d4ed8]">
                        Schedule &amp; Important Dates
                      </div>
                      {ex.upcoming_dates.slice(0, 3).map((d, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[#334e7b] truncate">{d.event}</span>
                          <span className="font-bold text-[#0b1e4d] shrink-0">{d.date_text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {ex.colleges.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Accepting Institutions
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ex.colleges.slice(0, 3).map((c) => (
                          <Link
                            key={c.id}
                            href={getInstitutionProfilePath({ kind: 'college', sections: ex.streams, slug: c.slug })}
                            className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[#0b1e4d] hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition no-underline truncate max-w-[200px]"
                          >
                            {c.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    href={examLandingHref(ex.exam, ex.streams)}
                    style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }}
                    className="w-full text-center px-4 py-2 rounded-full text-xs font-bold hover:brightness-110 transition no-underline"
                  >
                    Explore All {ex.exam} Colleges →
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
