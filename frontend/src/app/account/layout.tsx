'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, clearAuthSession, getAccessToken, getStoredUser, PortalUser } from '@/lib/api';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { NotificationBell } from '@/components/NotificationBell';

interface StudentNavGroup {
  key: string;
  label: string;
  items: { href: string; label: string }[];
}

const STUDENT_NAV_GROUPS: StudentNavGroup[] = [
  {
    key: 'overview',
    label: 'OVERVIEW',
    items: [
      { href: '/account', label: 'Dashboard' },
      { href: '/account/notifications', label: 'Notifications' },
    ],
  },
  {
    key: 'enquiries',
    label: 'ENQUIRIES & COUNSELLING',
    items: [
      { href: '/account/enquiries', label: 'My Enquiries' },
      { href: '/account/counselling', label: 'Admissions Counselling' },
      { href: '/account/applications', label: 'Applications & Offers' },
      { href: '/account/offers', label: 'Admission Offers' },
      { href: '/account/visits', label: 'Campus Visits' },
      { href: '/account/documents', label: 'Document Vault' },
      { href: '/account/basket', label: 'Application Basket' },
      { href: '/account/apply', label: 'Apply Now' },
    ],
  },
  {
    key: 'shortlists',
    label: 'SHORTLISTS & DATES',
    items: [
      { href: '/account/saved', label: 'Saved Institutions' },
      { href: '/account/compare', label: 'Compare Institutions' },
      { href: '/account/calendar', label: 'Admission Calendar & Dates' },
    ],
  },
  {
    key: 'reviews',
    label: 'REVIEWS & FEEDBACK',
    items: [
      { href: '/account/reviews', label: 'My Reviews' },
    ],
  },
  {
    key: 'settings',
    label: 'PROFILE & SETTINGS',
    items: [
      { href: '/account/children', label: 'My Children / Students' },
      { href: '/account/profile', label: 'Profile & Privacy' },
      { href: '/account/appearance', label: 'Appearance & Themes' },
      { href: '/account/support', label: 'Help & Support' },
    ],
  },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themePrefs, setThemePrefs] = useState<{ bg?: string; card?: string; font?: string; accent?: string }>({});
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    enquiries: true,
    shortlists: true,
    reviews: false,
    settings: false,
  });

  useEffect(() => {
    const u = getStoredUser();
    const token = getAccessToken();
    if (!u || !token) {
      router.replace('/login');
      return;
    }
    const role = String(u.role || '').toLowerCase();
    if (role !== 'student' && role !== 'parent') {
      if (role === 'owner' || role === 'school_owner') {
        router.replace('/owner/dashboard');
      } else if (u.is_superuser || u.is_staff || role === 'super_admin' || role === 'admin') {
        router.replace('/super-admin');
      } else {
        router.replace('/login');
      }
      return;
    }
    setUser(u);
    setReady(true);
    api
      .get('/auth/security-account/')
      .then((res) => {
        const prefs = res.data?.appearance_prefs;
        if (prefs && typeof prefs === 'object') {
          setThemePrefs(prefs);
        }
      })
      .catch(() => {});
  }, [router]);

  useEffect(() => {
    const onTheme = (ev: Event) => {
      const detail = (ev as CustomEvent<Record<string, string>>).detail;
      if (detail && typeof detail === 'object') {
        setThemePrefs(detail);
      }
    };
    window.addEventListener('aq-student-theme-changed', onTheme);
    return () => window.removeEventListener('aq-student-theme-changed', onTheme);
  }, []);

  // Auto-expand the dropdown group containing the current route
  useEffect(() => {
    const match = STUDENT_NAV_GROUPS.find((g) => g.items.some((it) => it.href === pathname));
    if (match) {
      setOpenGroups((prev) => ({ ...prev, [match.key]: true }));
    }
  }, [pathname]);

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!ready) return <PortalLoadingLogo label="Loading Student Portal..." />;

  return (
    <div
      className="aq-panel-shell min-h-screen bg-[#040d1a] text-slate-100 flex flex-col overflow-x-hidden"
      style={
        themePrefs.bg
          ? ({
              backgroundColor: themePrefs.bg,
              color: themePrefs.font || undefined,
              ['--aq-student-card' as string]: themePrefs.card || undefined,
              ['--aq-student-accent' as string]: themePrefs.accent || undefined,
            } as React.CSSProperties)
          : undefined
      }
    >
      <header className="sticky top-0 z-30 min-h-14 bg-[#081938]/95 backdrop-blur border-b border-blue-400/20 px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle student menu"
            className="lg:hidden px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 cursor-pointer"
          >
            {mobileOpen ? '✕ Close' : '☰ Menu'}
          </button>
          <Link href="/" className="text-xs font-bold text-white flex items-center gap-2">
            <img src="/logo.png" alt="AdmissionQuest" className="h-6 w-auto" />
            <span>Admission<b className="text-[#7db4ff]">Quest</b></span>
          </Link>
          <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-cyan-300 border border-cyan-400/25">
            Student Panel
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <NotificationBell dark />
          <button
            type="button"
            onClick={() => router.back()}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            &larr; Back
          </button>
          <Link href="/colleges" className="hidden sm:inline-block px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200">
            Colleges
          </Link>
          <Link href="/boarding-schools" className="hidden sm:inline-block px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200">
            Boarding Schools
          </Link>
          <span className="text-slate-300 font-medium hidden md:inline">{user?.name || user?.email}</span>
          <button
            onClick={() => {
              clearAuthSession();
              router.push('/login');
            }}
            className="px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex flex-1 max-w-[1440px] w-full mx-auto relative">
        {mobileOpen && (
          <div
            className="fixed inset-0 top-12 z-30 bg-black/60 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          className={`${
            mobileOpen ? 'fixed inset-y-14 left-0 z-40 block w-72 max-w-[85vw] shadow-2xl overscroll-contain' : 'hidden'
          } lg:block w-64 shrink-0 bg-[#081938] border-r border-blue-400/15 p-3 overflow-y-auto`}
        >
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold px-2.5 mb-2">
            Student Navigation
          </div>
          <nav className="space-y-2.5">
            {STUDENT_NAV_GROUPS.map((group) => {
              const isOpen = Boolean(openGroups[group.key]);
              const hasActive = group.items.some((it) => pathname === it.href);
              return (
                <div key={group.key} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <span>{group.label}</span>
                      {hasActive && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
                    </span>
                    <span className="text-[10px]">{isOpen ? '▾' : '▸'}</span>
                  </button>
                  {isOpen && (
                    <div className="space-y-0.5 pl-1">
                      {group.items.map((item) => {
                        const active = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`block px-3 py-2 rounded-lg text-[11px] font-medium transition ${
                              active
                                ? 'bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white font-semibold shadow'
                                : 'text-slate-300 hover:bg-white/5 hover:text-white'
                            }`}
                          >
                            {item.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 p-3 sm:p-6 min-w-0 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
