'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAuthSession, getStoredUser, PortalUser } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/owner/dashboard', label: 'Overview' },
  { href: '/owner/institutions', label: 'Institutions' },
  { href: '/owner/leads', label: 'Leads CRM' },
  { href: '/owner/admissions', label: 'Admissions' },
  { href: '/owner/visits', label: 'Visits' },
  { href: '/owner/reviews', label: 'Reviews' },
  { href: '/owner/subscription', label: 'Plans & Checkout' },
  { href: '/owner/billing', label: 'Invoices' },
  { href: '/owner/support', label: 'Support' },
];

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);

  const isAuthPage = pathname === '/owner/login';

  useEffect(() => {
    if (isAuthPage) {
      setReady(true);
      return;
    }
    const u = getStoredUser();
    const token = typeof window !== 'undefined' ? localStorage.getItem('aq_access_token') : null;
    if (!u || !token || (u.role !== 'owner' && u.role !== 'admin')) {
      router.replace('/owner/login');
      return;
    }
    setUser(u);
    setReady(true);
  }, [isAuthPage, router]);

  if (isAuthPage) return <>{children}</>;
  if (!ready) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-xs">
        Loading Partner Portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link href="/owner/dashboard" className="text-xs font-bold text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-emerald-600 flex items-center justify-center text-[11px] font-extrabold">AQ</span>
              <span>Partner Portal</span>
            </Link>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-emerald-300">
              {user?.organization_name || user?.name}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <Link href="/" className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700">
              Public Site
            </Link>
            <button
              onClick={() => {
                clearAuthSession();
                router.push('/owner/login');
              }}
              className="px-2.5 py-1 rounded bg-rose-600/20 text-rose-300 border border-rose-500/30"
            >
              Logout
            </button>
          </div>
        </div>
        <nav className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto pt-2.5 pb-0.5">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-5">{children}</main>
    </div>
  );
}
