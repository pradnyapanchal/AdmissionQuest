'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, ArrowRight, Building2 } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicPageShell } from '@/components/PublicPageShell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';

interface TopList {
  id: number | string;
  title: string;
  slug: string;
  category?: string;
  city?: string;
  description?: string;
  institutions?: Array<{ id?: number | string; name?: string; slug?: string; city?: string; fee_display?: string }>;
}

export default function TopSchoolsPage() {
  const [lists, setLists] = useState<TopList[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/sections/top-lists/')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLists(data);
      })
      .catch(() => setLists([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicPageShell
      title="Top Ranked Institutions"
      subtitle="Curated rankings for Engineering Colleges, Management B-Schools, and Residential Boarding Schools across India."
      badge="Verified Rankings"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <Link href="/colleges?stream=Engineering" className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-500 transition-colors shadow-sm">
          <Award className="w-7 h-7 text-blue-600 mb-3" />
          <h3 className="font-bold text-slate-900">Top Engineering Colleges</h3>
          <p className="text-sm text-slate-600 mt-1">B.Tech, M.Tech &amp; NIT/IIIT/Private institutions ranked by placements &amp; ROI.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">Explore <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/colleges?stream=Management" className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-500 transition-colors shadow-sm">
          <Award className="w-7 h-7 text-cyan-600 mb-3" />
          <h3 className="font-bold text-slate-900">Top Management B-Schools</h3>
          <p className="text-sm text-slate-600 mt-1">MBA &amp; PGDM campuses ranked by CAT/XAT cutoffs, recruiters, and average CTC.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">Explore <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/boarding-schools" className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-500 transition-colors shadow-sm">
          <Building2 className="w-7 h-7 text-indigo-600 mb-3" />
          <h3 className="font-bold text-slate-900">Top Boarding Schools</h3>
          <p className="text-sm text-slate-600 mt-1">CBSE, ICSE &amp; IB residential campuses across Dehradun, Mussoorie, Ooty &amp; beyond.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">Explore <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
      </div>

      {loading ? (
        <PortalLoadingLogo inline light label="Loading top ranked institutions..." />
      ) : lists.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {lists.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">{item.category || 'Curated List'}</span>
                {item.city && <span className="text-xs text-slate-500">{item.city}</span>}
              </div>
              <h2 className="text-xl font-bold text-slate-900">{item.title}</h2>
              {item.description && <p className="text-sm text-slate-600 mt-2">{item.description}</p>}
            </div>
          ))}
        </div>
      ) : null}
    </PublicPageShell>
  );
}
