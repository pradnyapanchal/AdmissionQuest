'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GitCompare, MapPin, Star, IndianRupee } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicPageShell } from '@/components/PublicPageShell';

interface CompareItem {
  id: number | string;
  name: string;
  slug?: string;
  city?: string;
  state?: string;
  stream?: string;
  rating?: number | string;
  fees_display?: string;
  avg_package?: string;
  board?: string;
}

export default function ComparePage() {
  const [colleges, setColleges] = useState<CompareItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);

  useEffect(() => {
    api.get('/colleges/?limit=24')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setColleges(list);
        if (list.length >= 2) {
          setSelectedIds([list[0].id, list[1].id]);
        }
      })
      .catch(() => {});
  }, []);

  const toggleSelect = (id: string | number) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const compared = colleges.filter((c) => selectedIds.includes(c.id));

  return (
    <PublicPageShell
      title="Compare Institutions Side-by-Side"
      subtitle="Evaluate Engineering Colleges, Management B-Schools, and Boarding Schools across fees, location, ratings, and outcomes."
      badge="Decision Tool"
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-8">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
          <GitCompare className="w-4 h-4 text-blue-600" /> Select up to 3 institutions to compare
        </h2>
        <div className="flex flex-wrap gap-2">
          {colleges.slice(0, 12).map((c) => {
            const active = selectedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleSelect(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      {compared.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {compared.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col gap-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-cyan-700">{c.stream || c.board || 'Institution'}</div>
              <h3 className="text-lg font-bold text-slate-900">{c.name}</h3>
              <div className="text-sm text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" /> {[c.city, c.state].filter(Boolean).join(', ') || 'India'}
              </div>
              <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Rating</span>
                  <span className="font-semibold flex items-center gap-1 text-amber-600">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {c.rating || '4.5'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Annual / Program Fee</span>
                  <span className="font-semibold flex items-center gap-0.5 text-slate-900">
                    <IndianRupee className="w-3.5 h-3.5" /> {c.fees_display || 'On Request'}
                  </span>
                </div>
                {c.avg_package && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Avg Package</span>
                    <span className="font-semibold text-emerald-700">{c.avg_package}</span>
                  </div>
                )}
              </div>
              <div className="pt-3 mt-auto">
                <Link
                  href={`/college/${c.slug || c.id}`}
                  className="block text-center w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                >
                  View Full Profile
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
          Select institutions above or browse <Link href="/colleges" className="text-blue-600 font-semibold underline">Colleges</Link> and <Link href="/boarding-schools" className="text-blue-600 font-semibold underline">Boarding Schools</Link>.
        </div>
      )}
    </PublicPageShell>
  );
}
