'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, CheckCheck, Volume2 } from 'lucide-react';
import { api, getStoredUser } from '@/lib/api';

interface NotificationItem {
  id: number;
  title: string;
  body: string;
  link?: string;
  is_read: boolean;
  created_at: string;
  meta?: Record<string, any>;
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

export function pushPanelNotification(title: string, body = '', link = '') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('aq:notify', { detail: { title, body, link } }));
}

export function NotificationBell({ dark = false }: { dark?: boolean }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [hasToken, setHasToken] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [serverUnreadCount, setServerUnreadCount] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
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

  const isAllowedInCurrentPortal = useCallback((role?: string) => {
    const r = (role || '').toLowerCase();
    if (pathname.startsWith('/super-admin')) {
      return r === 'admin' || r === 'superadmin' || r === 'super_admin' || r === 'staff';
    }
    if (pathname.startsWith('/owner')) return r === 'owner' || r === 'institution_owner' || r === 'admin';
    // Public website & Student panel (/account/*): allow student/parent/user roles, never admin/owner
    if (!r) return pathname.startsWith('/account');
    return r === 'student' || r === 'parent' || r === 'user';
  }, [pathname]);

  const fetchNotifications = useCallback(async () => {
    const user = getStoredUser();
    if (!user || !isAllowedInCurrentPortal(user.role)) {
      setHasToken(false);
      return;
    }
    setHasToken(true);
    try {
      const res = await api.get(`/auth/notifications/?_t=${Date.now()}`);
      const list: NotificationItem[] = Array.isArray(res.data)
        ? res.data
        : res.data?.results || [];
      if (typeof res.data?.unread_count === 'number') {
        setServerUnreadCount(res.data.unread_count);
      } else {
        setServerUnreadCount(null);
      }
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
      setItems((prev) => {
        const localUnread = prev.filter((x) => x.id < 0 && !x.is_read);
        return [...localUnread, ...list];
      });
    } catch {
      // Ignore transient polling errors
    }
  }, [triggerBell, isAllowedInCurrentPortal]);

  useEffect(() => {
    const unlock = () => {
      ensureAudioCtx();
      if (pendingChimeRef.current) {
        pendingChimeRef.current = false;
        playNotificationChime();
      }
    };
    const onInstant = (ev: Event) => {
      const detail = (ev as CustomEvent<{ title: string; body?: string; link?: string }>).detail;
      if (!detail?.title) return;
      const localItem: NotificationItem = {
        id: -Date.now(),
        title: detail.title,
        body: detail.body || '',
        link: detail.link || '',
        is_read: false,
        created_at: new Date().toISOString(),
      };
      setItems((prev) => [localItem, ...prev].slice(0, 40));
      triggerBell();
    };
    const onSync = () => {
      void fetchNotifications();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('aq:notify', onInstant);
    window.addEventListener('aq:history-updated', onSync);
    window.addEventListener('aq:auth-changed', onSync);
    fetchNotifications();
    const pollIfVisible = () => {
      if (document.visibilityState === 'visible') void fetchNotifications();
    };
    const timer = setInterval(pollIfVisible, 15000);
    window.addEventListener('focus', pollIfVisible);
    document.addEventListener('visibilitychange', pollIfVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', pollIfVisible);
      document.removeEventListener('visibilitychange', pollIfVisible);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('aq:notify', onInstant);
      window.removeEventListener('aq:history-updated', onSync);
      window.removeEventListener('aq:auth-changed', onSync);
    };
  }, [fetchNotifications, triggerBell]);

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

  const localUnreadCount = items.filter((n) => !n.is_read).length;
  const unreadCount = serverUnreadCount !== null ? Math.max(serverUnreadCount, localUnreadCount) : localUnreadCount;
  const unreadItems = items.filter((n) => !n.is_read);

  const handleOpenNotification = async (n: NotificationItem) => {
    if (!n.is_read) await markRead(n.id);
    setOpen(false);
    if (n.link) {
      if (n.link.startsWith('/super-admin') && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('aq-admin-navigate', { detail: { link: n.link } }));
      }
      router.push(n.link);
    }
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setServerUnreadCount(0);
    try {
      await api.post('/auth/notifications/mark-all-read/');
    } catch {}
  };

  const markRead = async (id: number) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    setServerUnreadCount((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    if (id < 0) return;
    try {
      await api.post(`/auth/notifications/${id}/mark-read/`);
    } catch {
      try {
        await api.patch(`/auth/notifications/${id}/`, { is_read: true });
      } catch {}
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => {
          ensureAudioCtx();
          if (!open) playNotificationChime();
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
        <div className="absolute right-0 top-11 w-[min(21rem,calc(100vw-1rem))] sm:w-96 max-h-[420px] flex flex-col rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl z-50 overflow-hidden">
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

          <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
            {items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No notifications yet. Changes across panels appear here automatically.
              </div>
            ) : (
              [...unreadItems, ...items.filter((n) => n.is_read)].slice(0, 30).map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleOpenNotification(n)}
                  className={`p-3.5 cursor-pointer transition-colors ${
                    n.is_read ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/60 hover:bg-blue-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-xs text-slate-900">{n.title}</div>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1" />}
                  </div>
                  {n.body && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.body}</p>}
                  {n.meta && (n.meta.school_name || n.meta.owner_name || n.meta.status || n.meta.changed_count) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                      {n.meta.school_name && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                          {n.meta.school_name}
                        </span>
                      )}
                      {n.meta.owner_name && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                          {n.meta.owner_name}
                        </span>
                      )}
                      {typeof n.meta.changed_count === 'number' && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold">
                          {n.meta.changed_count} field{n.meta.changed_count === 1 ? '' : 's'}
                        </span>
                      )}
                      {n.meta.status && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold uppercase">
                          {String(n.meta.status).replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{new Date(n.created_at).toLocaleString()}</span>
                    {n.link && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenNotification(n);
                        }}
                        className="text-blue-600 font-semibold hover:underline cursor-pointer"
                      >
                        Open &rarr;
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                const dest = pathname.startsWith('/super-admin')
                  ? '/super-admin?tab=notifications-history'
                  : pathname.startsWith('/owner')
                  ? '/owner/notifications'
                  : '/account/notifications';
                router.push(dest);
              }}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              View All Notifications &rarr;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
