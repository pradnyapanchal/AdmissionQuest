'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface ViewSettingsPayload {
  limit: number;
  default_limit: number;
  min_limit: number;
  max_limit: number;
  updated_at: string | null;
  updated_by?: string;
  today_unique_views?: number;
}

export function ViewTrackingSettingsCard() {
  const [cfg, setCfg] = useState<ViewSettingsPayload | null>(null);
  const [limitInput, setLimitInput] = useState<string>('20');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await api.get<ViewSettingsPayload>('/view-settings/');
      if (res.data) {
        setCfg(res.data);
        setLimitInput(String(res.data.limit));
      }
    } catch {
      // Keep default fallback visible if backend migration is pending
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSave = async () => {
    setFeedback(null);
    const trimmed = limitInput.trim();
    if (!/^\d+$/.test(trimmed)) {
      setFeedback({ ok: false, text: 'Enter a whole number between 1 and 1000.' });
      return;
    }
    const parsed = Number(trimmed);
    if (parsed < 1 || parsed > 1000) {
      setFeedback({ ok: false, text: 'Daily IP limit must be between 1 and 1000.' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.patch<ViewSettingsPayload>('/view-settings/', { limit: parsed });
      if (res.data) {
        setCfg(res.data);
        setLimitInput(String(res.data.limit));
      }
      setFeedback({
        ok: true,
        text: `Daily IP limit updated to ${parsed} views/IP/institution/day (active immediately, no server restart needed).`,
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('aq:history-updated'));
      }
    } catch (e: any) {
      setFeedback({
        ok: false,
        text: e?.response?.data?.error || e?.response?.data?.detail || 'Could not update view IP limit.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            View Tracking &amp; Daily IP Limit
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Controls the maximum unique views counted per IP per college/school per day. Each browser (<code className="font-mono">vid</code> httpOnly cookie) is capped at 1 view/page/day.
          </p>
        </div>
        <button
          type="button"
          disabled={saving || loading}
          onClick={handleSave}
          className="shrink-0 inline-flex items-center justify-center rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save IP Limit'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Current Daily IP Limit
          </div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
            {cfg ? cfg.limit : 20}
            <span className="ml-1.5 text-xs font-medium text-slate-500">views / IP / page / day</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Stored live in PostgreSQL (default 20, range 1–1000).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Last Updated
          </div>
          <div className="mt-1 text-sm font-bold text-slate-900">
            {cfg?.updated_at
              ? new Date(cfg.updated_at).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })
              : 'Default (20) — not customized yet'}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Today&apos;s unique counted views:{' '}
            <b className="tabular-nums text-slate-800">{cfg?.today_unique_views ?? 0}</b>
            {cfg?.updated_by ? ` · by ${cfg.updated_by}` : ''}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <label
            htmlFor="aq-view-ip-limit"
            className="block text-[11px] font-bold uppercase tracking-wider text-slate-600"
          >
            Set Daily IP Limit (1 – 1000)
          </label>
          <input
            id="aq-view-ip-limit"
            type="number"
            min={1}
            max={1000}
            step={1}
            value={limitInput}
            onChange={(e) => setLimitInput(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-[#2563eb]"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              { val: '1', label: '1 (Strict)' },
              { val: '5', label: '5 (Balanced)' },
              { val: '20', label: '20 (Default)' },
              { val: '50', label: '50 (Campus)' },
            ].map((preset) => (
              <button
                key={preset.val}
                type="button"
                onClick={() => setLimitInput(preset.val)}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                  limitInput === preset.val
                    ? 'border-[#2563eb] bg-blue-50 text-[#2563eb]'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500">
        IP addresses are HMAC-SHA256 hashed (never stored in plaintext). Known bots and Super Admin / Owner self-previews are ignored automatically.
      </p>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
}
