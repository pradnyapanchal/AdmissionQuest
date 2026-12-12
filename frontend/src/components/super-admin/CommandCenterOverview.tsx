'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface CommandCenterOverviewProps {
  onNavigate: (tab: any) => void;
  totalColleges: number;
  totalSchools: number;
}

export const CommandCenterOverview: React.FC<CommandCenterOverviewProps> = ({
  onNavigate,
  totalColleges,
  totalSchools,
}) => {
  const [date, setDate] = useState<string>('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [logFilter, setLogFilter] = useState<'all' | 'institutions' | 'users' | 'security'>('all');
  const [logQuery, setLogQuery] = useState('');

  const loadCommandCenter = useCallback(async (targetDate?: string) => {
    setLoading(true);
    try {
      const q = targetDate ? `?date=${encodeURIComponent(targetDate)}` : '';
      const res = await api.get(`/auth/command-center/${q}`);
      setData(res.data);
      if (!targetDate && res.data?.date) setDate(res.data.date);
    } catch { /* ignore */ }
    finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCommandCenter();
    const timer = setInterval(() => loadCommandCenter(date || undefined), 30000);
    return () => clearInterval(timer);
  }, [loadCommandCenter, date]);

  const shiftDay = (delta: number) => {
    const base = data?.date || date || new Date().toISOString().slice(0, 10);
    const d = new Date(`${base}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + delta);
    const next = d.toISOString().slice(0, 10);
    setDate(next);
    loadCommandCenter(next);
  };

  const kpis = data?.kpis || {
    new_users: 0,
    students: 0,
    owners: 0,
    registrations: 0,
    approvals: 0,
    rejections: 0,
    enquiries: 0,
    audit_events: 0,
  };
  const trajectory: any[] = data?.trajectory || [];
  const maxBar = Math.max(
    1,
    ...trajectory.map((t) => Math.max(t.users || 0, t.registrations || 0, t.enquiries || 0))
  );
  const breakdown = data?.user_breakdown || { students: 0, owners: 0, admins: 0, total: 1 };
  const decisions = data?.approval_decisions || { approved: 0, pending: 0, rejected: 0 };

  const filteredLogs = (data?.audit_logs || []).filter((l: any) => {
    const target = `${l.target_type || ''} ${l.action || ''}`.toLowerCase();
    if (logFilter === 'institutions' && !/college|school|institution|registration|change/.test(target)) return false;
    if (logFilter === 'users' && !/user|owner|student|team/.test(target)) return false;
    if (logFilter === 'security' && !/login|password|email|security|sign_out|session/.test(target)) return false;
    if (logQuery.trim()) {
      const q = logQuery.toLowerCase();
      return `${l.action} ${l.target_type} ${l.target_id} ${l.actor_email || ''}`.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Top Header Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold text-slate-900">Super Admin Command Center</h1>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-600">
              IST Timezone Synchronized
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Date-wise platform telemetry, historical audit trails, {totalColleges + totalSchools} listed institutions &amp; real-time operations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onNavigate('plans-billing')} className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 cursor-pointer">
            Plans &amp; Subscriptions
          </button>
          <button type="button" onClick={() => onNavigate('colleges')} className="px-3 py-1.5 rounded-lg bg-[#0f1e3d] text-white text-xs font-semibold hover:bg-[#1a3366] cursor-pointer">
            + Manage Institutions
          </button>
          <button type="button" onClick={() => onNavigate('add-new')} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer">
            Add / Import
          </button>
        </div>
      </div>

      {/* Date Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900">{data?.date_label || 'Loading date...'}</span>
            {data?.is_today && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                ● Today (Live){data?.generated_at ? ` · ${new Date(data.generated_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}
              </span>
            )}
            <button
              type="button"
              onClick={() => loadCommandCenter(date || undefined)}
              className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] font-semibold text-slate-700 cursor-pointer"
            >
              ↻ Refresh Live
            </button>
          </div>
          <div className="text-[11px] text-slate-500">All statistics, charts, and audit logs below are strictly filtered for this 24-hour IST window.</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => shiftDay(-1)} className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-700 cursor-pointer">
            ← Previous Day
          </button>
          <button
            type="button"
            onClick={() => {
              setDate('');
              loadCommandCenter('');
            }}
            className={`px-2.5 py-1 rounded-md border text-xs font-semibold cursor-pointer ${
              data?.is_today ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            Today
          </button>
          <button type="button" onClick={() => shiftDay(1)} className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-700 cursor-pointer">
            Next Day →
          </button>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              loadCommandCenter(e.target.value);
            }}
            className="px-2 py-1 rounded-md border border-slate-200 text-xs text-slate-700"
          />
        </div>
      </div>

      {/* 6 Date-Wise KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'New Users', val: kpis.new_users, sub: `Students: ${kpis.students} · Owners: ${kpis.owners}`, color: 'text-slate-900' },
          { label: 'Registrations', val: kpis.registrations, sub: 'New institution accounts', color: 'text-blue-700' },
          { label: 'Approvals', val: kpis.approvals, sub: 'Decisions made on date', color: 'text-emerald-700' },
          { label: 'Rejections', val: kpis.rejections, sub: 'Rejected on date', color: 'text-rose-700' },
          { label: 'Enquiries', val: kpis.enquiries, sub: 'Student leads received', color: 'text-indigo-700' },
          { label: 'Audit Events', val: kpis.audit_events, sub: loading ? 'Syncing...' : 'Recorded actions', color: 'text-slate-900' },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
            <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
            <div className={`text-2xl font-bold mt-1 tabular-nums ${k.color}`}>{k.val}</div>
            <div className="text-[10px] text-slate-400 mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* 7-Day Activity Trajectory + User Breakdown & Decisions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold text-slate-900">7-Day Activity &amp; Growth Trajectory</h2>
              <p className="text-[10px] text-slate-500">User registrations, institution submissions &amp; student enquiries up to {data?.date_label || 'selected date'}.</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-slate-600">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-600 inline-block" /> Users</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Registrations</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Enquiries</span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4 border-t border-slate-100">
            {trajectory.map((t) => (
              <div key={t.date} className="flex flex-col items-center justify-end h-full gap-1.5">
                <div className="flex items-end gap-1 h-24 w-full justify-center">
                  <div title={`Users: ${t.users}`} className="w-2.5 bg-blue-600 rounded-t transition-all" style={{ height: `${Math.max(6, Math.round((t.users / maxBar) * 100))}%` }} />
                  <div title={`Registrations: ${t.registrations}`} className="w-2.5 bg-emerald-500 rounded-t transition-all" style={{ height: `${Math.max(6, Math.round((t.registrations / maxBar) * 100))}%` }} />
                  <div title={`Enquiries: ${t.enquiries}`} className="w-2.5 bg-amber-500 rounded-t transition-all" style={{ height: `${Math.max(6, Math.round((t.enquiries / maxBar) * 100))}%` }} />
                </div>
                <span className="text-[10px] font-medium text-slate-500">{t.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">User Registration Breakdown</h3>
            {[
              { label: 'Students & Parents', val: breakdown.students, color: 'bg-blue-600' },
              { label: 'Institution Owners', val: breakdown.owners, color: 'bg-emerald-600' },
              { label: 'System Admins', val: breakdown.admins, color: 'bg-indigo-600' },
            ].map((row) => {
              const pct = Math.round((row.val / (breakdown.total || 1)) * 100);
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 font-medium">{row.label}</span>
                    <span className="text-slate-500 tabular-nums">{row.val} ({pct}%)</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Approval Decisions on Date</h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] text-emerald-700 font-semibold">Approved</div>
                <div className="text-lg font-bold text-emerald-900 tabular-nums">{decisions.approved}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                <div className="text-[10px] text-amber-700 font-semibold">Pending</div>
                <div className="text-lg font-bold text-amber-900 tabular-nums">{decisions.pending}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200">
                <div className="text-[10px] text-rose-700 font-semibold">Rejected</div>
                <div className="text-lg font-bold text-rose-900 tabular-nums">{decisions.rejected}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Historical Audit & Activity Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold text-slate-900">Historical Audit &amp; Activity Log ({data?.date_label || 'Today'})</h2>
            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-semibold">
              {filteredLogs.length} records
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'institutions', 'users', 'security'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setLogFilter(f)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                  logFilter === f ? 'bg-[#0f1e3d] text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {f === 'all' ? 'All Activities' : f}
              </button>
            ))}
            <input
              value={logQuery}
              onChange={(e) => setLogQuery(e.target.value)}
              placeholder="Search audit trail..."
              className="px-2.5 py-1 rounded-md border border-slate-200 text-xs bg-white"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Timestamp</th>
                <th className="px-4 py-2">Actor / User</th>
                <th className="px-4 py-2">Activity Type</th>
                <th className="px-4 py-2">Module</th>
                <th className="px-4 py-2">Target ID</th>
                <th className="px-4 py-2">Details / IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    No audit events recorded for this filter/date.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l: any) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2 text-slate-500 whitespace-nowrap">
                      {new Date(l.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="px-4 py-2 font-medium text-slate-900">{l.actor_email || 'System'}</td>
                    <td className="px-4 py-2">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold">
                        {l.action}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-slate-700">{l.target_type || '—'}</td>
                    <td className="px-4 py-2 font-mono text-[11px] text-slate-600">{l.target_id || '—'}</td>
                    <td className="px-4 py-2 text-[11px] text-slate-500 max-w-[260px] truncate">{JSON.stringify(l.details || {})}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
