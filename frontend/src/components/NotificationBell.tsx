'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Download, Volume2 } from 'lucide-react';
import { api, getStoredUser } from '@/lib/api';

interface NotificationItem {
  id: number;
  title: string;
  body: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

let sharedAudioCtx: AudioContext | null = null;

function ensureAudioCtx(): AudioContext | null {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playNotificationChime() {
  try {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playNote = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.linearRampToValueAtTime(0.14, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };

    playNote(784, 0, 0.22);
    playNote(1046.5, 0.14, 0.35);
  } catch {
    // Browser autoplay policy may block until user interacts
  }
}

export function NotificationBell({ dark = false }: { dark?: boolean }) {
  const [hasToken, setHasToken] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [viewTab, setViewTab] = useState<'unread' | 'history'>('unread');
  const [pulse, setPulse] = useState(false);
  const knownIdsRef = useRef<Set<number>>(new Set());
  const initializedRef = useRef(false);
  const pendingChimeRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const triggerBell = useCallback(() => {
    const ctx = ensureAudioCtx();
    if (ctx && ctx.state === 'running') {
      playNotificationChime();
      pendingChimeRef.current = false;
    } else {
      pendingChimeRef.current = true;
      playNotificationChime();
    }
    setPulse(true);
    setTimeout(() => setPulse(false), 3000);
  }, []);

  const fetchNotifications = useCallback(async () => {
    const user = getStoredUser();
    if (!user) {
      setHasToken(false);
      return;
    }
    setHasToken(true);
    try {
      const res = await api.get('/auth/notifications/');
      const list: NotificationItem[] = Array.isArray(res.data)
        ? res.data
        : res.data?.results || [];
      if (!initializedRef.current) {
        if (list.some((n) => !n.is_read)) {
          triggerBell();
        }
      } else {
        const hasNewUnread = list.some(
          (n) => !n.is_read && !knownIdsRef.current.has(n.id)
        );
        if (hasNewUnread) {
          triggerBell();
        }
      }
      list.forEach((n) => knownIdsRef.current.add(n.id));
      initializedRef.current = true;
      setItems(list);
    } catch {
      // Ignore transient polling errors
    }
  }, [triggerBell]);

  useEffect(() => {
    const unlock = () => {
      ensureAudioCtx();
      if (pendingChimeRef.current) {
        pendingChimeRef.current = false;
        playNotificationChime();
      }
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 5000);
    window.addEventListener('focus', fetchNotifications);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', fetchNotifications);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!hasToken) return null;

  const unreadCount = items.filter((n) => !n.is_read).length;
  const displayedItems = viewTab === 'unread' ? items.filter((n) => !n.is_read) : items;

  const downloadNotifications = (fmt: 'csv' | 'json') => {
    if (items.length === 0) return;
    let content = '';
    let mime = 'application/json';
    if (fmt === 'json') {
      content = JSON.stringify(items, null, 2);
    } else {
      mime = 'text/csv;charset=utf-8;';
      const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['id', 'title', 'body', 'link', 'is_read', 'created_at'].join(',');
      const rows = items.map((n) => [esc(n.id), esc(n.title), esc(n.body), esc(n.link || ''), esc(n.is_read ? 'Read' : 'Unread'), esc(n.created_at)].join(','));
      content = [header, ...rows].join('\n');
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notifications_history.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const markAllRead = async () => {
    try {
      await api.post('/auth/notifications/mark-all-read/');
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {}
  };

  const markRead = async (id: number) => {
    try {
      await api.patch(`/auth/notifications/${id}/`, { is_read: true });
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {}
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          fetchNotifications();
        }}
        aria-label="Notifications"
        className={`relative p-2 rounded-xl border transition-colors ${
          dark
            ? 'border-white/15 bg-white/10 text-white hover:bg-white/20'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
        } ${pulse ? 'ring-2 ring-cyan-400 animate-bounce' : ''}`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 w-80 sm:w-96 max-h-[420px] flex flex-col rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[11px] font-bold">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => downloadNotifications('csv')}
                title="Download notification history CSV"
                className="px-1.5 py-0.5 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-600 hover:text-blue-600 inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" /> CSV
              </button>
              <button
                type="button"
                onClick={() => downloadNotifications('json')}
                title="Download notification history JSON"
                className="px-1.5 py-0.5 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-600 hover:text-blue-600 cursor-pointer"
              >
                JSON
              </button>
              <button
                type="button"
                onClick={() => playNotificationChime()}
                title="Test notification sound"
                className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                </button>
              )}
            </div>
          </div>

          <div className="flex border-b border-slate-100 bg-white text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewTab('unread')}
              className={`flex-1 py-2 border-b-2 cursor-pointer ${
                viewTab === 'unread' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
              }`}
            >
              Unread ({unreadCount})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('history')}
              className={`flex-1 py-2 border-b-2 cursor-pointer ${
                viewTab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
              }`}
            >
              History ({items.length})
            </button>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
            {displayedItems.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                {viewTab === 'unread' ? 'All caught up! Switch to History to view or download past notifications.' : 'No notification history yet.'}
              </div>
            ) : (
              displayedItems.slice(0, 50).map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && markRead(n.id)}
                  className={`p-3.5 cursor-pointer transition-colors ${
                    n.is_read ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/60 hover:bg-blue-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-xs text-slate-900">{n.title}</div>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1" />}
                  </div>
                  {n.body && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.body}</p>}
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{new Date(n.created_at).toLocaleString()}</span>
                    {n.link && (
                      <Link href={n.link} onClick={() => setOpen(false)} className="text-blue-600 font-semibold hover:underline">
                        Open &rarr;
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
