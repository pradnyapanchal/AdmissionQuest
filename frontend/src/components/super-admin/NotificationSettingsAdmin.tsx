'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Mail, Moon, Save, ShieldCheck, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';

type EventPref = { in_app: boolean; email: boolean };

interface NotificationSettingsState {
  master_enabled: boolean;
  in_app_enabled: boolean;
  email_enabled: boolean;
  event_preferences: Record<string, EventPref>;
  email_digest: 'instant' | 'daily' | 'weekly';
  quiet_hours_enabled: boolean;
  quiet_start: string;
  quiet_end: string;
}

const EVENT_ROWS: Array<{ key: string; label: string; description: string }> = [
  {
    key: 'new_approval_request',
    label: 'New approval request received',
    description: 'Triggered when an institution owner verifies their 6-digit OTP and submits a change request.',
  },
  {
    key: 'request_approved',
    label: 'Request approved',
    description: 'Triggered when a Super Admin approves an owner change request.',
  },
  {
    key: 'request_rejected',
    label: 'Request rejected',
    description: 'Triggered when a Super Admin rejects an owner change request with a reason.',
  },
  {
    key: 'otp_failed_or_expired',
    label: 'OTP failed or expired',
    description: 'Optional alert when an owner OTP expires or exceeds the 5 wrong-attempt limit.',
  },
  {
    key: 'new_owner_registration',
    label: 'New owner registration & approval wait',
    description: 'Triggered when an owner registers for the first time or claims an institution and waits for approval.',
  },
  {
    key: 'new_enquiry',
    label: 'New student enquiry / counselling lead',
    description: 'Triggered when a student or parent submits an enquiry or free counselling request.',
  },
  {
    key: 'new_review',
    label: 'New review submitted',
    description: 'Triggered when a student or parent posts a new review on an institution profile.',
  },
  {
    key: 'profile_change',
    label: 'Profile change & updates',
    description: 'Triggered on direct institution profile or listing modifications.',
  },
  {
    key: 'other_events',
    label: 'Other platform events',
    description: 'General administrative alerts, tickets, and system notices.',
  },
];

const DEFAULT_STATE: NotificationSettingsState = {
  master_enabled: true,
  in_app_enabled: true,
  email_enabled: true,
  event_preferences: {
    new_approval_request: { in_app: true, email: true },
    request_approved: { in_app: true, email: true },
    request_rejected: { in_app: true, email: true },
    otp_failed_or_expired: { in_app: true, email: false },
    new_owner_registration: { in_app: true, email: true },
    new_enquiry: { in_app: true, email: true },
    new_review: { in_app: true, email: true },
    profile_change: { in_app: true, email: true },
    other_events: { in_app: true, email: false },
  },
  email_digest: 'instant',
  quiet_hours_enabled: false,
  quiet_start: '22:00',
  quiet_end: '07:00',
};

export function NotificationSettingsAdmin() {
  const [settings, setSettings] = useState<NotificationSettingsState>(DEFAULT_STATE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await api.get<NotificationSettingsState>('/auth/notification-settings/');
      if (res.data) {
        setSettings({
          ...DEFAULT_STATE,
          ...res.data,
          event_preferences: {
            ...DEFAULT_STATE.event_preferences,
            ...(res.data.event_preferences || {}),
          },
        });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Failed to load notification settings.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await api.put('/auth/notification-settings/', settings);
      setStatusMsg({ type: 'ok', text: 'Notification controls saved successfully.' });
    } catch {
      setStatusMsg({ type: 'err', text: 'Could not save notification settings. Please retry.' });
    } finally {
      setSaving(false);
    }
  };

  const toggleEvent = (key: string, channel: 'in_app' | 'email') => {
    setSettings((prev) => {
      const cur = prev.event_preferences[key] || { in_app: true, email: true };
      return {
        ...prev,
        event_preferences: {
          ...prev.event_preferences,
          [key]: { ...cur, [channel]: !cur[channel] },
        },
      };
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading notification controls...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-600" />
              Super Admin Notification Controls
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Control which in-panel bell alerts and email notifications you receive. Pending approval requests always remain visible in your Approval Queue even when alerts are muted.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`mt-4 flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {statusMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {statusMsg.text}
          </div>
        )}

        {/* Important Policy Banner */}
        <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-3 text-xs text-amber-900">
          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Protected Flow Guarantee:</span> Owner 6-digit OTP verification emails can{' '}
            <span className="underline font-semibold">never</span> be turned off. These switches only control your own Super Admin alerts, and approval requests are never lost or hidden from your queue.
          </div>
        </div>

        {/* Master & Channel Switches */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
            <div>
              <div className="text-sm font-bold text-slate-900">Master Switch</div>
              <div className="text-[11px] text-slate-500">Turn all Super Admin notifications ON or OFF at once</div>
            </div>
            <input
              type="checkbox"
              checked={settings.master_enabled}
              onChange={(e) => setSettings((s) => ({ ...s, master_enabled: e.target.checked }))}
              className="w-5 h-5 accent-blue-600 rounded"
            />
          </label>

          <label className={`flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer ${!settings.master_enabled ? 'opacity-50' : 'bg-white'}`}>
            <div>
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-blue-600" /> In-Panel Bell
              </div>
              <div className="text-[11px] text-slate-500">Receive alerts in the top notification bell</div>
            </div>
            <input
              type="checkbox"
              disabled={!settings.master_enabled}
              checked={settings.in_app_enabled}
              onChange={(e) => setSettings((s) => ({ ...s, in_app_enabled: e.target.checked }))}
              className="w-5 h-5 accent-blue-600 rounded"
            />
          </label>

          <label className={`flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer ${!settings.master_enabled ? 'opacity-50' : 'bg-white'}`}>
            <div>
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-indigo-600" /> Email Alerts
              </div>
              <div className="text-[11px] text-slate-500">Receive notifications at your Super Admin email</div>
            </div>
            <input
              type="checkbox"
              disabled={!settings.master_enabled}
              checked={settings.email_enabled}
              onChange={(e) => setSettings((s) => ({ ...s, email_enabled: e.target.checked }))}
              className="w-5 h-5 accent-blue-600 rounded"
            />
          </label>
        </div>

        {/* Per-Event Matrix */}
        <div className="mt-6">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Per-Event Notification Controls</h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="px-4 py-3">Event Type</th>
                  <th className="px-4 py-3 text-center w-32">In-Panel Bell</th>
                  <th className="px-4 py-3 text-center w-32">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {EVENT_ROWS.map((ev) => {
                  const pref = settings.event_preferences[ev.key] || { in_app: true, email: true };
                  return (
                    <tr key={ev.key} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{ev.label}</div>
                        <div className="text-[11px] text-slate-500">{ev.description}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          disabled={!settings.master_enabled || !settings.in_app_enabled}
                          checked={pref.in_app}
                          onChange={() => toggleEvent(ev.key, 'in_app')}
                          className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          disabled={!settings.master_enabled || !settings.email_enabled}
                          checked={pref.email}
                          onChange={() => toggleEvent(ev.key, 'email')}
                          className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Digest & Quiet Hours */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
            <label className="block text-sm font-bold text-slate-900 mb-1">Email Digest Frequency</label>
            <p className="text-[11px] text-slate-500 mb-3">Choose how frequently Super Admin email notifications are delivered.</p>
            <select
              value={settings.email_digest}
              onChange={(e) => setSettings((s) => ({ ...s, email_digest: e.target.value as 'instant' | 'daily' | 'weekly' }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <option value="instant">Instant (send immediately)</option>
              <option value="daily">Daily Digest</option>
              <option value="weekly">Weekly Digest</option>
            </select>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-slate-700" /> Quiet Hours / Do Not Disturb
              </div>
              <input
                type="checkbox"
                checked={settings.quiet_hours_enabled}
                onChange={(e) => setSettings((s) => ({ ...s, quiet_hours_enabled: e.target.checked }))}
                className="w-4 h-4 accent-blue-600 rounded"
              />
            </div>
            <p className="text-[11px] text-slate-500 mb-3">Pause email notifications during quiet hours (in-panel bell still logs updates).</p>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">From</span>
                <input
                  type="time"
                  disabled={!settings.quiet_hours_enabled}
                  value={settings.quiet_start}
                  onChange={(e) => setSettings((s) => ({ ...s, quiet_start: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs disabled:opacity-50"
                />
              </div>
              <div className="flex-1">
                <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">To</span>
                <input
                  type="time"
                  disabled={!settings.quiet_hours_enabled}
                  value={settings.quiet_end}
                  onChange={(e) => setSettings((s) => ({ ...s, quiet_end: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs disabled:opacity-50"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
