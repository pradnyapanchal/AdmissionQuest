'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, MapPin, Star } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicPageShell } from '@/components/PublicPageShell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';

interface RankedInst {
  id?: number | string;
  kind?: string;
  name?: string;
  slug?: string;
  city?: string;
  state?: string;
  rating?: number;
  fee_display?: string;
}

interface TopList {
  id: number | string;
  title: string;
  slug: string;
  category?: string;
  city?: string;
  description?: string;
  institutions?: RankedInst[];
}

export default function TopSchoolsPage() {
  const [lists, setLists] = useState<TopList[]>([]);
  const [cat, setCat] = useState<'all' | 'engineering' | 'management' | 'boarding_school'>('all');
  const [activeSlug, setActiveSlug] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/sections/top-lists/')
      .then((res) => {
        const data: TopList[] = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLists(data);
        if (typeof window !== 'undefined' && window.location.hash) {
          setActiveSlug(window.location.hash.replace('#', ''));
        } else if (data.length > 0) {
          setActiveSlug(data[0].slug);
        }
      })
      .catch(() => setLists([]))
      .finally(() => setLoading(false));
  }, []);

  const filteredLists = lists.filter((l) => cat === 'all' || l.category === cat);
  const selectedList = filteredLists.find((l) => l.slug === activeSlug) || filteredLists[0] || null;

  return (
    <PublicPageShell
      title="Top 20 & Curated Rankings Directory 2027–28"
      subtitle="Explore India's top Engineering Colleges, Management B-Schools, and Residential Boarding Schools curated from live verified data."
      badge="Top Schools & Colleges"
    >
      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-8">
        {[
          ['all', `All Curated Lists (${lists.length})`],
          ['engineering', 'Top Engineering Colleges'],
          ['management', 'Top Management B-Schools'],
          ['boarding_school', 'Top Boarding Schools'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setCat(id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              cat === id
                ? 'bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white shadow-sm'
                : 'bg-[#08193d] border border-blue-400/25 text-slate-200 hover:border-[#7db4ff]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <PortalLoadingLogo inline light label="Loading curated top lists from database..." />
      ) : filteredLists.length === 0 ? (
        <div className="bg-[#08193d] border border-blue-400/20 rounded-2xl p-10 text-center text-sm text-slate-300">
          No curated lists available in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Curated List Selector Cards */}
          <div className="lg:col-span-5 space-y-3">
            {filteredLists.map((item, idx) => {
              const isSelected = selectedList?.slug === item.slug;
              return (
                <button
                  key={item.id}
                  id={item.slug}
                  type="button"
                  onClick={() => setActiveSlug(item.slug)}
                  className={`w-full text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#0b214d] border-cyan-400 shadow-lg'
                      : 'bg-[#08193d] border-blue-400/20 hover:border-blue-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-cyan-300 font-semibold capitalize">
                      {item.city || 'India'} · {(item.category || 'curated').replace('_', ' ')}
                    </span>
                    <span className="text-slate-400 font-bold">#{idx + 1}</span>
                  </div>
                  <h2 className="text-base font-bold text-white leading-snug">{item.title}</h2>
                  {item.description && (
                    <p className="text-xs text-slate-300 mt-1.5 line-clamp-2 leading-relaxed">{item.description}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[#7db4ff] font-semibold">
                    <span>{Array.isArray(item.institutions) ? item.institutions.length : 0} Institutions Ranked</span>
                    <span className="inline-flex items-center gap-1">View List <ArrowRight className="w-3 h-3" /></span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live Ranked Institutions Table */}
          <div className="lg:col-span-7 bg-[#08193d] border border-blue-400/25 rounded-2xl p-6 shadow-xl">
            {selectedList && (
              <>
                <div className="border-b border-blue-400/20 pb-4 mb-4">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1">
                    <Award className="w-4 h-4" /> Session 2027–28 · {selectedList.city || 'India'}
                  </div>
                  <h2 className="text-xl font-extrabold text-white">{selectedList.title}</h2>
                  {selectedList.description && (
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{selectedList.description}</p>
                  )}
                </div>

                <div className="space-y-2.5">
                  {(selectedList.institutions || []).length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No institutions added to this list yet. Add institutions in Super Admin → Top Institutions &amp; Lists.
                    </div>
                  ) : (
                    (selectedList.institutions || []).map((inst, idx) => {
                      const href = inst.kind === 'boarding_school' ? `/boarding-school/${inst.slug}` : `/college/${inst.slug}`;
                      return (
                        <div
                          key={`${inst.slug}-${idx}`}
                          className="rounded-xl bg-[#051028] border border-blue-400/15 px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:border-cyan-400/40 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="h-8 w-8 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-xs font-black text-cyan-300 shrink-0">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <Link href={href} className="text-sm font-bold text-white hover:text-[#7db4ff] truncate block">
                                {inst.name}
                              </Link>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-cyan-400" />
                                  {[inst.city, inst.state].filter(Boolean).join(', ') || 'India'}
                                </span>
                                {inst.rating && (
                                  <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                                    <Star className="w-3 h-3 fill-amber-300" /> {inst.rating}
                                  </span>
                                )}
                                {inst.fee_display && (
                                  <span className="text-emerald-300 font-semibold">{inst.fee_display}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <Link
                            href={href}
                            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white shrink-0"
                          >
                            View Profile →
                          </Link>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </PublicPageShell>
  );
}
