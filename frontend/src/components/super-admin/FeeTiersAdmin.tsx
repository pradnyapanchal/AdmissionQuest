'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Tier {
  id?: number;
  name: string;
  slug: string;
  min_lakh: string;
  max_lakh: string | null; // empty = no upper limit
  sort_order: number;
  is_active: boolean;
}

const blank = (n: number): Tier => ({
  name: '',
  slug: '',
  min_lakh: '0',
  max_lakh: '',
  sort_order: n,
  is_active: true,
});
const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function FeeTiersAdmin() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api.get(`/sections/fee-tiers/?_t=${Date.now()}`).then((res) => {
      const rows = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setTiers(
        rows.map((r: any) => ({
          ...r,
          max_lakh: r.max_lakh === null ? '' : String(r.max_lakh),
          min_lakh: String(r.min_lakh),
        }))
      );
    });

  useEffect(() => {
    load().catch(() => setMsg('Could not load fee tiers.'));
  }, []);

  const update = (i: number, patch: Partial<Tier>) =>
    setTiers((t) => t.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));

  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      for (const [i, t] of tiers.entries()) {
        const body = {
          name: t.name,
          slug: t.slug || slugify(t.name),
          min_lakh: t.min_lakh || '0',
          max_lakh: t.max_lakh === '' || t.max_lakh === null ? null : t.max_lakh,
          sort_order: i + 1,
          is_active: t.is_active,
        };
        if (t.id) await api.put(`/sections/fee-tiers/${t.id}/`, body);
        else await api.post('/sections/fee-tiers/', body);
      }
      await load();
      setMsg('Saved! The listing page Budget filters now use these ranges.');
    } catch {
      setMsg('Save failed. Check that every tier has a name and a unique slug.');
    }
    setBusy(false);
  };

  const remove = async (i: number) => {
    const t = tiers[i];
    if (t.id) await api.delete(`/sections/fee-tiers/${t.id}/`).catch(() => setMsg('Delete failed.'));
    setTiers((x) => x.filter((_, idx) => idx !== i));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs text-slate-900">
      <div>
        <h2 className="text-lg font-extrabold text-slate-900">Fee Tiers (Low / Average / Elite)</h2>
        <p className="text-xs text-slate-500 mt-1">
          Amounts are in Lakh per year. Leave &ldquo;Max&rdquo; empty for no upper limit (for example Elite). These ranges drive the Budget filter on all listing pages.
        </p>
      </div>

      <div className="space-y-2.5">
        {tiers.map((t, i) => (
          <div
            key={t.id ?? `new-${i}`}
            className="grid grid-cols-2 sm:grid-cols-[1.4fr_1fr_1fr_auto_auto] gap-3 items-end rounded-xl border border-slate-200 bg-slate-50 p-3.5"
          >
            <label className="text-xs font-semibold text-slate-700">
              Tier Name
              <input
                className="mt-1 w-full rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                value={t.name}
                onChange={(e) =>
                  update(i, { name: e.target.value, slug: t.id ? t.slug : slugify(e.target.value) })
                }
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Min (Lakh)
              <input
                type="number"
                step="0.1"
                min="0"
                className="mt-1 w-full rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                value={t.min_lakh}
                onChange={(e) => update(i, { min_lakh: e.target.value })}
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Max (Lakh)
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="No limit"
                className="mt-1 w-full rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                value={t.max_lakh ?? ''}
                onChange={(e) => update(i, { max_lakh: e.target.value })}
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 pb-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={t.is_active}
                onChange={(e) => update(i, { is_active: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-blue-600"
              />
              Show
            </label>
            <button
              type="button"
              onClick={() => remove(i)}
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              Delete
            </button>
          </div>
        ))}
        {tiers.length === 0 && (
          <p className="text-xs text-slate-500">No tiers yet. Click &ldquo;Add Tier&rdquo; below.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setTiers((t) => [...t, blank(t.length + 1)])}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          + Add Tier
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-bold text-white disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Saving…' : 'Save Changes'}
        </button>
        {msg && <span className="text-xs font-semibold text-emerald-700 ml-2">{msg}</span>}
      </div>
    </div>
  );
}
