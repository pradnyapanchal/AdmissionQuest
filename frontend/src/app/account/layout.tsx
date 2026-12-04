'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clearAuthSession, getStoredUser, PortalUser } from '@/lib/api';

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);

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

  function handleLogout() {
    clearAuthSession();
    router.push('/login');
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-xs">
        Loading Student Portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-xs font-bold text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-blue-600 flex items-center justify-center text-[11px] font-extrabold">AQ</span>
              <span>Student Portal</span>
            </Link>
            <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              {user?.name || user?.email}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <Link href="/colleges" className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200">
              Browse Colleges
            </Link>
            <Link href="/boarding-schools" className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200">
              Boarding Schools
            </Link>
            <Link href="/counselling" className="px-2.5 py-1 rounded-md bg-blue-600/20 text-blue-300 border border-blue-500/30">
              Counselling
            </Link>
            <button
              onClick={handleLogout}
              className="px-2.5 py-1 rounded-md bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-5">{children}</main>
    </div>
  );
}
