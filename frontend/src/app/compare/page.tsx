'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { FavouriteAuthModal } from '@/components/FavouriteAuthModal';
import { api, getStoredUser } from '@/lib/api';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import { GitCompare, Heart, IndianRupee, MapPin, Search, Star } from 'lucide-react';

interface CompareItem {
  key: string;
  id: number;
  slug: string;
  kind: 'college' | 'boarding_school';
  section: string;
  sections?: string[];
  name: string;
  city: string;
  state: string;
  rating: number;
  fees_display: string;
  badge: string;
  avg_package?: string;
  grades_offered?: string;
  admissions_open?: boolean;
}

const LOCAL_COMPARE_KEY = 'aq_guest_compare_keys_v1';

export default function ComparePage() {
  const [user, setUser] = useState<any>(null);
  const [items, setItems] = useState<CompareItem[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [sectionTab, setSectionTab] = useState<'all' | 'engineering' | 'management' | 'boarding_school'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [favModalInst, setFavModalInst] = useState<string | null>(null);

  const [liveHits, setLiveHits] = useState<CompareItem[]>([]);

  useEffect(() => {
    const u = getStoredUser();
    setUser(u);

    Promise.all([
      api.get('/colleges/?page_size=36').catch(() => ({ data: [] })),
      api.get('/boarding-schools/?page_size=36').catch(() => ({ data: [] })),
      u ? api.get('/saved/').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
    ])
      .then(([cRes, sRes, svRes]) => {
        const cols: CompareItem[] = (Array.isArray(cRes.data) ? cRes.data : cRes.data?.results || []).map((c: any) => {
          const secs: string[] = Array.isArray(c.sections) ? c.sections : [];
          const streamLow = (c.stream || '').toLowerCase();
          const primarySec = secs.includes('management') && !secs.includes('engineering')
            ? 'management'
            : secs.includes('engineering')
              ? 'engineering'
              : (secs[0] || (streamLow.includes('manage') || streamLow.includes('mba') ? 'management' : 'engineering'));
          return {
            key: `college:${c.id}`,
            id: Number(c.id),
            slug: c.slug || String(c.id),
            kind: 'college',
            section: primarySec,
            sections: secs,
            name: c.name,
            city: c.city || '',
            state: c.state || '',
            rating: Number(c.rating || 0),
            fees_display: c.fees_display || 'On Request',
            badge: primarySec === 'management' ? 'Management' : (c.stream || 'Engineering'),
            avg_package: c.avg_package || '',
            admissions_open: true,
          };
        });
        const schs: CompareItem[] = (Array.isArray(sRes.data) ? sRes.data : sRes.data?.results || []).map((s: any) => ({
          key: `boarding_school:${s.id}`,
          id: Number(s.id),
          slug: s.slug || String(s.id),
          kind: 'boarding_school',
          section: 'boarding_school',
          name: s.name,
          city: s.city || '',
          state: s.state || '',
          rating: Number(s.rating || 0),
          fees_display: s.annual_fee_min_inr ? `₹${Number(s.annual_fee_min_inr).toLocaleString('en-IN')}/yr` : 'On Request',
          badge: s.board || 'Boarding School',
          grades_offered: s.grades_offered || 'Classes 1 - 12',
          admissions_open: Boolean(s.admissions_open ?? true),
        }));
        const all = [...cols, ...schs];
        setItems(all);

        // Saved favourites map (authenticated only)
        const savedRows = Array.isArray(svRes.data) ? svRes.data : svRes.data?.results || [];
        const svMap: Record<string, boolean> = {};
        const preFromAccount: string[] = [];
        savedRows.forEach((r: any) => {
          const k = r.college ? `college:${r.college}` : r.boarding_school ? `boarding_school:${r.boarding_school}` : '';
          if (k) {
            svMap[k] = true;
            if (r.in_compare) preFromAccount.push(k);
          }
        });
        setSavedKeys(svMap);

        // Load guest/local compare selection without requiring login
        let initial: string[] = [];
        try {
          const local = JSON.parse(localStorage.getItem(LOCAL_COMPARE_KEY) || '[]');
          if (Array.isArray(local)) initial = local.filter((k) => all.some((it) => it.key === k));
        } catch {}

        if (preFromAccount.length >= 1) {
          setSelectedKeys(preFromAccount.slice(0, 4));
        } else if (initial.length >= 1) {
          setSelectedKeys(initial.slice(0, 4));
        } else if (all.length >= 2) {
          setSelectedKeys([all[0].key, all[1].key]);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleSelect = (item: CompareItem) => {
    const exists = selectedKeys.includes(item.key);
    const next = exists
      ? selectedKeys.filter((k) => k !== item.key)
      : selectedKeys.length >= 4
      ? [...selectedKeys.slice(1), item.key]
      : [...selectedKeys, item.key];
    setSelectedKeys(next);
    try {
      localStorage.setItem(LOCAL_COMPARE_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleToggleFavourite = async (item: CompareItem) => {
    const activeUser = getStoredUser();
    if (!activeUser) {
      setFavModalInst(item.name);
      return;
    }
    try {
      const payload = item.kind === 'college' ? { college: item.id } : { boarding_school: item.id };
      const res = await api.post('/saved/toggle/', payload);
      setSavedKeys((prev) => ({ ...prev, [item.key]: Boolean(res.data?.saved) }));
    } catch {
      setFavModalInst(item.name);
    }
  };

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setLiveHits([]);
      return;
    }
    const timer = setTimeout(() => {
      api.get(`/search/?q=${encodeURIComponent(q)}&limit=24`).then((res) => {
        const rows = Array.isArray(res.data?.results) ? res.data.results : [];
        const mapped: CompareItem[] = rows.map((r: any) => {
          const isBs = r.kind === 'boarding_school';
          const secs: string[] = Array.isArray(r.sections) ? r.sections : [];
          const primarySec = isBs
            ? 'boarding_school'
            : secs.includes('management') && !secs.includes('engineering')
              ? 'management'
              : secs.includes('engineering')
                ? 'engineering'
                : (secs[0] || 'engineering');
          return {
            key: `${isBs ? 'boarding_school' : 'college'}:${r.id}`,
            id: Number(r.id),
            slug: r.slug || String(r.id),
            kind: isBs ? 'boarding_school' : 'college',
            section: primarySec,
            sections: secs,
            name: r.name,
            city: r.city || '',
            state: r.state || '',
            rating: Number(r.rating || 0),
            fees_display: r.fees_display || 'On Request',
            badge: isBs ? (r.board || 'Boarding School') : (primarySec === 'management' ? 'Management' : 'Engineering'),
            avg_package: r.avg_package || '',
            grades_offered: isBs ? (r.grades_offered || 'Classes 1 - 12') : undefined,
            admissions_open: true,
          };
        });
        setLiveHits(mapped);
        if (mapped.length > 0) {
          setItems((prev) => {
            const seen = new Set(prev.map((p) => p.key));
            const extras = mapped.filter((m) => !seen.has(m.key));
            return extras.length ? [...prev, ...extras] : prev;
          });
        }
      }).catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const visibleOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pool = q.length >= 2 && liveHits.length > 0
      ? [...liveHits, ...items.filter((it) => !liveHits.some((h) => h.key === it.key))]
      : items;
    return pool
      .filter((it) => {
        if (sectionTab !== 'all' && it.section !== sectionTab) return false;
        if (q && !`${it.name} ${it.city} ${it.state} ${it.badge}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .slice(0, 24);
  }, [items, liveHits, sectionTab, search]);

  const compared = useMemo(
    () => selectedKeys.map((k) => items.find((i) => i.key === k)).filter(Boolean) as CompareItem[],
    [items, selectedKeys]
  );

  return (
    <PublicPageShell
      title="Compare Colleges & Boarding Schools Side-by-Side"
      subtitle="Free instant comparison for everyone — no login required. Evaluate fees, boards, placements, ratings, and locations."
      badge="Open Decision Tool"
    >
      {loading ? (
        <PortalLoadingLogo inline label="Loading Institutions for Comparison..." />
      ) : (
        <div className="space-y-6">
          {/* Selector Box — works 100% for Guest visitors without login */}
          <div className="bg-white rounded-2xl border border-[#bfdbfe] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0b1e4d] flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-[#1d4ed8]" /> Select up to 4 Institutions to Compare ({compared.length}/4)
              </h2>
              {user ? (
                <Link href="/account/saved" className="text-xs font-bold text-[#1d4ed8] hover:underline">
                  View My Saved Favourites &rarr;
                </Link>
              ) : (
                <span className="text-[11px] text-[#0d9488] font-semibold">
                  Guest Mode Active · Log in anytime to save favourites
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {([
                ['all', 'All Institutions'],
                ['engineering', 'Engineering'],
                ['management', 'Management'],
                ['boarding_school', 'Boarding Schools'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSectionTab(key)}
                  style={
                    sectionTab === key
                      ? { background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    sectionTab === key
                      ? 'border-[#1d4ed8]'
                      : 'bg-[#f4f8ff] text-[#1e3a8a] border-[#bfdbfe] hover:border-[#1d4ed8]'
                  }`}
                >
                  {label}
                </button>
              ))}
              <div className="relative flex-1 min-w-48">
                <Search className="w-3.5 h-3.5 text-[#4d6288] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by school, college, city, or board..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#f8fbff] border border-[#93c5fd] text-xs text-[#0b1e4d] placeholder-[#64748b] outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {visibleOptions.map((c) => {
                const active = selectedKeys.includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => toggleSelect(c)}
                    style={
                      active
                        ? { background: 'linear-gradient(135deg, #0d9488 0%, #1d4ed8 100%)', color: '#ffffff' }
                        : undefined
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0d9488]'
                        : 'bg-[#f8fbff] text-[#0b1e4d] border-[#bfdbfe] hover:border-[#1d4ed8]'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}{c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Side-by-Side Comparison Grid */}
          {compared.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {compared.map((c) => {
                const profileHref = getInstitutionProfilePath({ kind: c.kind, sections: c.sections, section: c.section, slug: c.slug });
                const enquireHref = `/enquire?type=${c.kind}&slug=${encodeURIComponent(c.slug)}&id=${c.id}`;
                const isFav = Boolean(savedKeys[c.key]);
                return (
                  <div key={c.key} className="bg-white rounded-2xl border border-[#bfdbfe] p-5 shadow-sm flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[11px] font-bold uppercase tracking-wider text-[#1d4ed8]">{c.badge}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleFavourite(c)}
                          title={user ? (isFav ? 'Remove from Favourites' : 'Save to Favourites') : 'Log in to save to favourites'}
                          className={`p-1.5 rounded-lg border transition cursor-pointer ${
                            isFav
                              ? 'bg-rose-50 border-rose-200 text-rose-500'
                              : 'bg-[#f8fbff] border-[#bfdbfe] text-[#4d6288] hover:text-rose-500'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSelect(c)}
                          className="px-2 py-1 rounded-lg bg-[#f8fbff] border border-[#bfdbfe] text-[10px] text-[#4d6288] hover:text-[#0b1e4d] cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-[#0b1e4d] leading-snug">{c.name}</h3>
                    <div className="text-xs text-[#334e7b] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1d4ed8]" />
                      {[c.city, c.state].filter(Boolean).join(', ') || 'India'}
                    </div>

                    <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Verified Rating</span>
                        <span className="font-semibold flex items-center gap-1 text-amber-600">
                          {c.rating > 0 ? (
                            <>
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> {c.rating.toFixed(1)}
                            </>
                          ) : (
                            <span className="text-slate-400">No reviews yet</span>
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Annual / Program Fee</span>
                        <span className="font-semibold flex items-center gap-0.5 text-[#0b1e4d]">
                          <IndianRupee className="w-3 h-3" /> {c.fees_display}
                        </span>
                      </div>
                      {c.avg_package && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Avg Package</span>
                          <span className="font-semibold text-[#0d9488]">{c.avg_package}</span>
                        </div>
                      )}
                      {c.grades_offered && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Classes Offered</span>
                          <span className="font-semibold text-[#0b1e4d]">{c.grades_offered}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-slate-500">Admissions</span>
                        <span className="font-semibold text-[#0d9488]">
                          {c.admissions_open ? 'Open' : 'Check Schedule'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 mt-auto flex flex-col gap-2">
                      <Link
                        href={enquireHref}
                        style={{ background: 'linear-gradient(135deg, #0d9488 0%, #1d4ed8 100%)', color: '#ffffff' }}
                        className="block text-center w-full py-2 rounded-xl text-xs font-bold no-underline"
                      >
                        Enquire Now &rarr;
                      </Link>
                      <Link
                        href={profileHref}
                        className="block text-center w-full py-2 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] hover:bg-[#dbeafe] text-xs font-semibold no-underline"
                      >
                        View Full Profile
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#bfdbfe] p-10 text-center text-[#334e7b] text-sm">
              Select 2 or more institutions above to compare side-by-side.
            </div>
          )}
        </div>
      )}

      <FavouriteAuthModal
        open={Boolean(favModalInst)}
        onClose={() => setFavModalInst(null)}
        institutionName={favModalInst || undefined}
      />
    </PublicPageShell>
  );
}
