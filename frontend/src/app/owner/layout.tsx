'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, clearAuthSession, getStoredUser, PortalUser } from '@/lib/api';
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
  const [ownerApprovalStatus, setOwnerApprovalStatus] = useState<string>('pending');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
    if (u.role === 'owner') {
      api
        .get('/owner/overview/')
        .then((res) => {
          const st = res.data?.owner?.status;
          setOwnerApprovalStatus(st === 'approved' ? 'approved' : st === 'rejected' ? 'rejected' : 'pending');
        })
        .catch((err) => {
          if (err?.response?.status === 401 || err?.response?.status === 403) {
            clearAuthSession();
            router.replace('/owner/login');
          } else {
            setOwnerApprovalStatus('pending');
          }
        })
        .finally(() => setReady(true));
    } else {
      setOwnerApprovalStatus('approved');
      setReady(true);
    }
  }, [isAuthPage, router]);

  // Owner Panel Session Expiration: 10-min inactivity / away-from-page timeout + 8-hour max session
  useEffect(() => {
    if (isAuthPage || !ready || typeof window === 'undefined') return;
    const IDLE_TIMEOUT_MS = 10 * 60 * 1000;
    const MAX_SESSION_MS = 8 * 60 * 60 * 1000;

    if (!localStorage.getItem('aq_owner_login_ts')) {
      localStorage.setItem('aq_owner_login_ts', String(Date.now()));
    }
    localStorage.setItem('aq_owner_last_activity', String(Date.now()));

    const touchActivity = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      localStorage.setItem('aq_owner_last_activity', String(Date.now()));
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'focus'];
    events.forEach((ev) => window.addEventListener(ev, touchActivity, { passive: true }));

    const checkInterval = setInterval(() => {
      const now = Date.now();
      const loginTs = Number(localStorage.getItem('aq_owner_login_ts') || now);
      const lastAct = Number(localStorage.getItem('aq_owner_last_activity') || now);
      if (now - lastAct >= IDLE_TIMEOUT_MS || now - loginTs >= MAX_SESSION_MS) {
        clearAuthSession();
        localStorage.removeItem('aq_owner_login_ts');
        localStorage.removeItem('aq_owner_last_activity');
        router.replace('/owner/login?expired=1');
      }
    }, 10000);

    return () => {
      clearInterval(checkInterval);
      events.forEach((ev) => window.removeEventListener(ev, touchActivity));
    };
  }, [isAuthPage, ready, router]);

  if (isAuthPage) return <>{children}</>;
  if (!ready) return <PortalLoadingLogo label="Verifying Partner Approval..." />;

  if (ownerApprovalStatus && ownerApprovalStatus !== 'approved') {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white border border-amber-300 rounded-2xl p-8 shadow-lg text-center space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase">
            {ownerApprovalStatus === 'rejected' ? 'Account Rejected' : 'Pending Super Admin Approval'}
          </span>
          <h1 className="text-xl font-extrabold text-slate-900">
            {ownerApprovalStatus === 'rejected'
              ? 'Your Institution Account Was Not Approved'
              : 'Owner Panel Locked Until Super Admin Approves'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {ownerApprovalStatus === 'rejected'
              ? 'Your registration was rejected by Super Admin. Please contact AdmissionQuest support or submit a new registration.'
              : 'Your institution registration is under review by Super Admin. You will receive an approval email once verified, and only then will your Owner Panel unlock.'}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                clearAuthSession();
                router.push('/owner/login');
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Logout
            </button>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isTeamMember = Boolean((user as any)?.team_member_id);
  const teamPerms: string[] = (user as any)?.team_permissions || [];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 border border-slate-200"
          >
            {mobileOpen ? 'Close Menu' : 'Menu'}
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Close Sidebar' : 'Open Sidebar'}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 border border-slate-200 transition cursor-pointer"
          >
            <span>{sidebarOpen ? '« Close Sidebar' : '» Open Sidebar'}</span>
          </button>
          <Link href="/owner/dashboard" className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <img src="/logo.png" alt="AdmissionQuest" className="h-6 w-auto" />
            <span>Admission<b className="text-blue-600">Quest</b></span>
          </Link>
          <span className="hidden sm:inline-block text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Partner Portal
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <NotificationBell />
          <button
            type="button"
            onClick={() => router.back()}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium border border-slate-200 cursor-pointer"
          >
            &larr; Back
          </button>
          <Link href="/" className="hidden sm:inline-block px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium border border-slate-200">
            Public Site
          </Link>
          <span className="text-slate-700 font-semibold hidden md:inline px-2">{user?.organization_name || user?.name}</span>
          <button
            onClick={() => {
              clearAuthSession();
              router.push('/owner/login');
            }}
            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold border border-rose-200 cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex flex-1 max-w-[1480px] w-full mx-auto">
        <aside
          className={`${
            mobileOpen ? 'fixed inset-y-14 left-0 z-40 block w-60 shadow-xl' : 'hidden'
          } ${sidebarOpen ? 'lg:block lg:w-60' : 'lg:hidden'} shrink-0 bg-white border-r border-slate-200 p-3 overflow-y-auto`}
        >
          <div className="flex items-center justify-between px-2.5 mb-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
              Institution Partner
            </div>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setMobileOpen(false);
              }}
              className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 px-1.5 py-0.5 rounded hover:bg-slate-100 cursor-pointer"
            >
              Close
            </button>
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
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-semibold shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {locked && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">Locked</span>}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 min-w-0 p-4 sm:p-6 bg-[#f8fafc]">{children}</main>
      </div>
    </div>
  );
}
