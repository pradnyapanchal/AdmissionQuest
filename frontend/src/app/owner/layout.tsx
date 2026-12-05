'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAuthSession, getStoredUser, PortalUser } from '@/lib/api';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { NotificationBell } from '@/components/NotificationBell';

const OWNER_SIDEBAR = [
  { href: '/owner/dashboard', label: 'Dashboard', perm: null },
  { href: '/owner/analytics', label: 'Analytics', perm: 'view_analytics' },
  { href: '/owner/institutions', label: 'My Institutions', perm: 'edit_profile' },
  { href: '/owner/schools/new', label: 'Add Institution', perm: 'edit_profile' },
  { href: '/owner/profile', label: 'Edit Profile (Approval)', perm: 'edit_profile' },
  { href: '/owner/media', label: 'Media & Gallery', perm: 'manage_media' },
  { href: '/owner/results', label: 'Results & Placements', perm: 'edit_profile' },
  { href: '/owner/announcements', label: 'Announcements', perm: 'edit_profile' },
  { href: '/owner/approvals', label: 'Approval Status', perm: null },
  { href: '/owner/leads', label: 'Leads CRM', perm: 'view_leads' },
  { href: '/owner/enquiries', label: 'Enquiries', perm: 'view_leads' },
  { href: '/owner/admissions', label: 'Admissions', perm: 'manage_admissions' },
  { href: '/owner/selection', label: 'Selection Queue', perm: 'manage_admissions' },
  { href: '/owner/reviews', label: 'Reviews', perm: null },
  { href: '/owner/subscription', label: 'Subscription Plans', perm: 'view_billing' },
  { href: '/owner/checkout', label: 'Test Checkout', perm: 'view_billing' },
  { href: '/owner/billing', label: 'Invoices & Billing', perm: 'view_billing' },
  { href: '/owner/team', label: 'Team & Access', perm: 'manage_team' },
  { href: '/owner/support', label: 'Enquiry Tickets', perm: null },
  { href: '/owner/appearance', label: 'Appearance', perm: null },
];

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
  if (!ready) return <PortalLoadingLogo label="Loading Partner Portal..." />;

  const isTeamMember = Boolean((user as any)?.team_member_id);
  const teamPerms: string[] = (user as any)?.team_permissions || [];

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
          <Link href="/owner/dashboard" className="text-xs font-bold text-white flex items-center gap-2">
            <img src="/logo.png" alt="AdmissionQuest" className="h-6 w-auto" />
            <span>Admission<b className="text-[#f4c95d]">Quest</b></span>
          </Link>
          <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
            Partner Portal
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
          <Link href="/" className="hidden sm:inline-block px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200">
            Public Site
          </Link>
          <span className="text-slate-300 font-medium hidden md:inline">{user?.organization_name || user?.name}</span>
          <button
            onClick={() => {
              clearAuthSession();
              router.push('/owner/login');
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
            Institution Partner
          </div>
          <nav className="space-y-0.5">
            {OWNER_SIDEBAR.map((item) => {
              const active = pathname === item.href;
              const locked = isTeamMember && item.perm && !teamPerms.includes(item.perm);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-[11px] font-medium transition ${
                    active
                      ? 'bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white font-semibold shadow'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {locked && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">Locked</span>}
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
