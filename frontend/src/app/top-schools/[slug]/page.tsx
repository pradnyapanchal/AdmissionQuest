'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Award, MapPin, Star } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicPageShell } from '@/components/PublicPageShell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';

export default function TopListDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || '');
  const [list, setList] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/sections/top-lists/?_t=${Date.now()}`)
      .then((res) => {
        const rows = Array.isArray(res.data) ? res.data : res.data?.results || [];
        const match = rows.find((r: any) => r.slug === slug) || rows[0] || null;
        setList(match);
      })
      .catch(() => setList(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const rankedInstitutions = Array.isArray(list?.institutions)
    ? list.institutions
    : Array.isArray(list?.items)
      ? list.items
      : [];

  return (
    <PublicPageShell
      title={list?.title || 'Curated Rankings List'}
      subtitle={list?.description || 'Transparent, data-backed institutional rankings on AdmissionQuest.'}
      badge={list?.city ? `${list.city} Rankings` : 'Top Rankings 2027–28'}
    >
      <div className="mb-6 flex items-center justify-between gap-2">
        <Link href="/top-schools" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to All Curated Lists
        </Link>
        <span className="text-xs text-slate-400">
          {rankedInstitutions.length} Institutions Ranked
        </span>
      </div>

      {loading ? (
        <PortalLoadingLogo inline light label="Loading ranked institutions..." />
      ) : !list ? (
        <div className="bg-[#08193d] border border-blue-400/20 rounded-2xl p-10 text-center text-sm text-slate-300">
          Ranking list not found.
        </div>
      ) : (
        <div className="space-y-3">
          {rankedInstitutions.map((inst: any, idx: number) => {
            const href = inst.kind === 'boarding_school' ? `/boarding-school/${inst.slug}` : `/college/${inst.slug}`;
            return (
              <div
                key={`${inst.slug}-${idx}`}
                className="bg-[#08193d] border border-blue-400/20 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 hover:border-cyan-400/50 transition-colors shadow-lg"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#14b8a6]/25 to-[#2563eb]/25 border border-cyan-400/35 flex items-center justify-center text-sm font-black text-cyan-300 shrink-0">
                    #{idx + 1}
                  </div>
                  <div className="min-w-0">
                    <Link href={href} className="text-base font-bold text-white hover:text-[#7db4ff] transition-colors block truncate">
                      {inst.name}
                    </Link>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                        {[inst.city, inst.state].filter(Boolean).join(', ') || 'India'}
                      </span>
                      {Number(inst.rating) > 0 && (
                        <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-300" /> {inst.rating}
                        </span>
                      )}
                      {inst.fee_display && (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                          <Award className="w-3.5 h-3.5" /> {inst.fee_display}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <Link
                  href={href}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold hover:brightness-110 transition shrink-0"
                >
                  View Full Profile <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </PublicPageShell>
  );
}
