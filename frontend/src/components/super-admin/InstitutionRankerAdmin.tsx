'use client';

import React, { useEffect, useState } from 'react';
import { Award, GraduationCap, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { PortalLoadingLogo } from '../PortalLoadingLogo';

interface RankItem {
  id: number;
  name: string;
  city?: string;
  state?: string;
  rating?: number;
  view_count?: number;
  manual_rank?: number | null;
  is_featured?: boolean;
}

export function InstitutionRankerAdmin() {
  const [kind, setKind] = useState<'college' | 'boarding_school'>('college');
  const [viewFilter, setViewFilter] = useState<'all' | 'ranked' | 'top_rated'>('all');
  const [q, setQ] = useState('');
  const [items, setItems] = useState<RankItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [rankDrafts, setRankDrafts] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const endpoint = kind === 'college' ? '/colleges/' : '/boarding-schools/';
      const res = await api.get(`${endpoint}?search=${encodeURIComponent(q)}&limit=30`);
      const list: RankItem[] = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setItems(list);
      const drafts: Record<number, string> = {};
      list.forEach((it) => {
        drafts[it.id] = it.manual_rank ? String(it.manual_rank) : '';
      });
      setRankDrafts(drafts);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [kind]);

  const saveRank = async (item: RankItem, featuredOverride?: boolean) => {
    const raw = (rankDrafts[item.id] || '').trim();
    const targetRank = raw ? Number(raw) : null;
    if (targetRank !== null && Number.isFinite(targetRank)) {
      const conflict = items.find(
        (x) => x.id !== item.id && (x.manual_rank === targetRank || Number(rankDrafts[x.id] || 0) === targetRank)
      );
      if (conflict) {
        setMsg(`Rank #${targetRank} is already assigned to ${conflict.name}. Please choose a different rank.`);
        return;
      }
    }
    setSavingId(item.id);
    setMsg('');
    try {
      const res = await api.post('/set-rank/', {
        kind,
        id: item.id,
        manual_rank: targetRank,
        is_featured: featuredOverride !== undefined ? featuredOverride : item.is_featured,
      });
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id
            ? { ...x, manual_rank: res.data.manual_rank, is_featured: res.data.is_featured }
            : x
        )
      );
      setMsg(`Updated rank/featured status for ${item.name}`);
      fetch('/api/revalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths: ['/', '/colleges', '/engineering-colleges', '/management-colleges', '/boarding-schools'] }),
      }).catch(() => {});
    } catch (e: any) {
      setMsg(e?.response?.data?.error || 'Could not update rank.');
    } finally {
      setSavingId(null);
    }
  };

  const autoRankTopRated = async () => {
    setSavingId(-1);
    setMsg('');
    try {
      const taken = new Set(items.filter((x) => x.manual_rank).map((x) => Number(x.manual_rank)));
      const candidates = [...items]
        .filter((x) => !x.manual_rank)
        .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0) || Number(b.view_count || 0) - Number(a.view_count || 0))
        .slice(0, 5);
      let nextRank = 1;
      for (const c of candidates) {
        while (taken.has(nextRank)) nextRank += 1;
        taken.add(nextRank);
        await api.post('/set-rank/', { kind, id: c.id, manual_rank: nextRank, is_featured: c.is_featured });
        nextRank += 1;
      }
      fetch('/api/revalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths: ['/', '/colleges', '/engineering-colleges', '/management-colleges', '/boarding-schools'] }),
      }).catch(() => {});
      await load();
      setMsg('Auto-ranked top 5 by Ratings & Views and synced to Homepage!');
    } catch {
      setMsg('Failed to auto-rank top institutions.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-600" /> Rank Any Institution &amp; Featured Priority
          </h2>
          <p className="text-xs text-slate-500">
            Explicit ranks and Featured flags control default recommendations and Smart Search priority.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setViewFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              viewFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            All Institutions
          </button>
          <button
            type="button"
            onClick={() => setViewFilter('ranked')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              viewFilter === 'ranked' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Ranked Only ({items.filter((x) => x.manual_rank || x.is_featured).length})
          </button>
          <button
            type="button"
            onClick={() => setViewFilter('top_rated')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              viewFilter === 'top_rated' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Top Rated &amp; Viewed
          </button>
          <button
            type="button"
            disabled={savingId !== null}
            onClick={autoRankTopRated}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50"
          >
            {savingId === -1 ? 'Auto-Ranking...' : '⚡ Auto-Rank Top 5 (Ratings + Views)'}
          </button>
          <button
            type="button"
            onClick={() => setKind('college')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              kind === 'college' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Engineering &amp; Management
          </button>
          <button
            type="button"
            onClick={() => setKind('boarding_school')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              kind === 'boarding_school' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Boarding Schools
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search institution by name or city..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={load}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
        >
          Search
        </button>
      </div>

      {msg && <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}

      {(() => {
        const displayed =
          viewFilter === 'top_rated'
            ? [...items].sort(
                (a, b) =>
                  Number(b.rating || 0) - Number(a.rating || 0) ||
                  Number(b.view_count || 0) - Number(a.view_count || 0)
              )
            : items
                .filter((it) => viewFilter === 'all' || Boolean(it.manual_rank || it.is_featured))
                .sort((a, b) => (a.manual_rank || 99999) - (b.manual_rank || 99999));
        const allSelected = displayed.length > 0 && displayed.every((it) => selectedIds.has(it.id));
        const toggleAll = () => {
          setSelectedIds((prev) => {
            const next = new Set(prev);
            if (allSelected) displayed.forEach((it) => next.delete(it.id));
            else displayed.forEach((it) => next.add(it.id));
            return next;
          });
        };
        const runBulk = async (actionType: 'featured_on' | 'featured_off' | 'clear_all') => {
          const ids = Array.from(selectedIds);
          if (ids.length === 0) return;
          setBulkBusy(true);
          setMsg('');
          try {
            if (actionType === 'featured_on' || actionType === 'featured_off') {
              await api.post('/display-counts/', {
                action: 'bulk_toggle_featured',
                is_featured: actionType === 'featured_on',
                items: ids.map((id) => ({ kind, id })),
              });
              setItems((prev) =>
                prev.map((x) => (selectedIds.has(x.id) ? { ...x, is_featured: actionType === 'featured_on' } : x))
              );
              setMsg(`${ids.length} institutions ${actionType === 'featured_on' ? 'marked Featured' : 'removed from Featured'}.`);
            } else {
              await Promise.all(
                ids.map((id) => api.post('/set-rank/', { kind, id, manual_rank: null, is_featured: false }))
              );
              setItems((prev) =>
                prev.map((x) => (selectedIds.has(x.id) ? { ...x, manual_rank: null, is_featured: false } : x))
              );
              setRankDrafts((prev) => {
                const next = { ...prev };
                ids.forEach((id) => {
                  next[id] = '';
                });
                return next;
              });
              setMsg(`Removed rank & featured status from ${ids.length} institutions.`);
            }
            setSelectedIds(new Set());
          } catch (e: any) {
            setMsg(e?.response?.data?.error || 'Could not update selected institutions.');
          } finally {
            setBulkBusy(false);
          }
        };
        const autoRankTopRated = async () => {
    setSavingId(-1);
    setMsg('');
    try {
      const taken = new Set(items.filter((x) => x.manual_rank).map((x) => Number(x.manual_rank)));
      const candidates = [...items]
        .filter((x) => !x.manual_rank)
        .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0) || Number(b.view_count || 0) - Number(a.view_count || 0))
        .slice(0, 5);
      let nextRank = 1;
      for (const c of candidates) {
        while (taken.has(nextRank)) nextRank += 1;
        taken.add(nextRank);
        await api.post('/set-rank/', { kind, id: c.id, manual_rank: nextRank, is_featured: c.is_featured });
        nextRank += 1;
      }
      fetch('/api/revalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths: ['/', '/colleges', '/engineering-colleges', '/management-colleges', '/boarding-schools'] }),
      }).catch(() => {});
      await load();
      setMsg('Auto-ranked top 5 by Ratings & Views and synced to Homepage!');
    } catch {
      setMsg('Failed to auto-rank top institutions.');
    } finally {
      setSavingId(null);
    }
  };

  return (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAll}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {allSelected ? 'Deselect All' : `Select All (${displayed.length})`}
                </button>
                {selectedIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-500 cursor-pointer"
                  >
                    Clear ({selectedIds.size})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-600">{selectedIds.size} selected</span>
                <button
                  type="button"
                  disabled={bulkBusy || selectedIds.size === 0}
                  onClick={() => void runBulk('featured_on')}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer disabled:opacity-40"
                >
                  ★ Set Selected Featured
                </button>
                <button
                  type="button"
                  disabled={bulkBusy || selectedIds.size === 0}
                  onClick={() => void runBulk('featured_off')}
                  className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-800 text-white font-bold cursor-pointer disabled:opacity-40"
                >
                  ☆ Remove Featured
                </button>
                <button
                  type="button"
                  disabled={bulkBusy || selectedIds.size === 0}
                  onClick={() => void runBulk('clear_all')}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-40"
                >
                  ✕ Remove Selected Ranks
                </button>
              </div>
            </div>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-3 py-2.5 w-9">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all"
                  className="rounded border-slate-300 cursor-pointer"
                />
              </th>
              <th className="px-4 py-2.5">Institution</th>
              <th className="px-4 py-2.5">Location</th>
              <th className="px-4 py-2.5">Rating</th>
              <th className="px-4 py-2.5">Manual Rank (#)</th>
              <th className="px-4 py-2.5">Featured</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7}><PortalLoadingLogo inline light label="Loading institutions..." /></td>
              </tr>
            ) : displayed.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-400">No matching institutions found.</td>
              </tr>
            ) : (
              displayed.map((item) => (
                <tr key={item.id} className={`hover:bg-slate-50/70 ${selectedIds.has(item.id) ? 'bg-amber-50/40' : ''}`}>
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(item.id)}
                      onChange={() =>
                        setSelectedIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(item.id)) next.delete(item.id);
                          else next.add(item.id);
                          return next;
                        })
                      }
                      aria-label={`Select ${item.name}`}
                      className="rounded border-slate-300 cursor-pointer"
                    />
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">{item.name}</td>
                  <td className="px-4 py-2.5 text-slate-600">{[item.city, item.state].filter(Boolean).join(', ')}</td>
                  <td className="px-4 py-2.5 text-amber-600 font-semibold">
                    <span className="inline-flex items-center gap-1">{Number(item.rating) > 0 ? <><GraduationCap className="w-3.5 h-3.5 text-blue-600" /> {Number(item.rating).toFixed(1)}</> : <span className="text-xs text-slate-400">No reviews yet</span>}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <select
                        value={rankDrafts[item.id] || ''}
                        onChange={(e) => setRankDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        className="px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="">Choose #</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 20]
                          .filter((n) => {
                            const takenByOther = items.some(
                              (x) =>
                                x.id !== item.id &&
                                (x.manual_rank === n || Number(rankDrafts[x.id] || 0) === n)
                            );
                            return !takenByOther;
                          })
                          .map((n) => (
                            <option key={n} value={String(n)}>
                              Rank #{n}
                            </option>
                          ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        placeholder="Custom #"
                        value={rankDrafts[item.id] ?? ''}
                        onChange={(e) => {
                          const v = e.target.value;
                          const num = v.trim() ? Number(v) : 0;
                          if (num > 0) {
                            const conflict = items.find(
                              (x) =>
                                x.id !== item.id &&
                                (x.manual_rank === num || Number(rankDrafts[x.id] || 0) === num)
                            );
                            if (conflict) {
                              setMsg(`Rank #${num} is already assigned to ${conflict.name}. Please choose another rank.`);
                              return;
                            }
                          }
                          setRankDrafts((prev) => ({ ...prev, [item.id]: v }));
                        }}
                        className="w-20 px-2.5 py-1 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => saveRank(item, !item.is_featured)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        item.is_featured ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.is_featured ? 'Featured ★' : 'Standard'}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => saveRank(item)}
                      className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] disabled:opacity-50 cursor-pointer"
                    >
                      {savingId === item.id ? 'Saving...' : item.manual_rank ? 'Save Rank' : '+ Set Rank'}
                    </button>
                    {(item.manual_rank || item.is_featured) && (
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => {
                          setRankDrafts((prev) => ({ ...prev, [item.id]: '' }));
                          api.post('/set-rank/', { kind, id: item.id, manual_rank: null, is_featured: false }).then(() => {
                            setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, manual_rank: null, is_featured: false } : x)));
                            setMsg(`Removed ${item.name} from Ranked & Featured.`);
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[11px] cursor-pointer hover:bg-rose-100"
                      >
                        Remove Ranked
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
          </>
        );
      })()}
    </div>
  );
}
