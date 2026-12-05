'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAuthSession, getStoredUser, PortalUser } from '@/lib/api';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { NotificationBell } from '@/components/NotificationBell';

const STUDENT_SIDEBAR = [
  { href: '/account', label: 'Dashboard' },
  { href: '/account/profile', label: 'My Profile' },
  { href: '/account/children', label: 'Student Profiles' },
  { href: '/account/saved', label: 'Saved Shortlist' },
  { href: '/account/compare', label: 'Compare Institutions' },
  { href: '/account/basket', label: 'Application Basket' },
  { href: '/account/apply', label: 'Apply Now' },
  { href: '/account/applications', label: 'My Applications' },
  { href: '/account/offers', label: 'Admission Offers' },
  { href: '/account/counselling', label: 'Counselling' },
  { href: '/account/enquiries', label: 'My Enquiries' },
  { href: '/account/calendar', label: 'Admission Calendar' },
  { href: '/account/reviews', label: 'My Reviews' },
  { href: '/account/notifications', label: 'Notifications' },
  { href: '/account/support', label: 'Enquiry Tickets' },
  { href: '/account/appearance', label: 'Appearance' },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    const token = typeof window !== 'undefined' ? localStorage.getItem('aq_access_token') : null;
    if (!u || !token) {
      router.replace('/login');
      return;
    }
    setUser(u);
    setReady(true);
  }, [router]);

  if (!ready) return <PortalLoadingLogo label="Loading Student Portal..." />;

  return (
    <div className="min-h-screen bg-[#040d1a] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 h-12 bg-[#071633]/95 backdrop-blur border-b border-blue-400/20 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden px-2 py-1 rounded bg-slate-800 text-xs text-slate-200"
          >
            Menu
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

      <div className="flex flex-1 max-w-[1440px] w-full mx-auto">
        <aside
          className={`${
            mobileOpen ? 'fixed inset-y-12 left-0 z-40 block' : 'hidden'
          } lg:block w-56 shrink-0 bg-[#061229] border-r border-blue-400/15 p-3 overflow-y-auto`}
        >
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold px-2.5 mb-2">
            Student Navigation
          </div>
          <nav className="space-y-0.5">
            {STUDENT_SIDEBAR.map((item) => {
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
          </nav>
        </aside>
        <main className="flex-1 min-w-0 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
