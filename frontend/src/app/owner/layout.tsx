'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, clearAuthSession, getAccessToken, getStoredUser, PortalUser } from '@/lib/api';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { NotificationBell } from '@/components/NotificationBell';

interface OwnerNavGroup {
  key: string;
  label: string;
  items: { href: string; label: string; aliases?: string[]; perm: string | null }[];
}

const OWNER_NAV_GROUPS: OwnerNavGroup[] = [
  {
    key: 'overview',
    label: 'OVERVIEW',
    items: [
      { href: '/owner/dashboard', label: 'Dashboard', perm: null },
      { href: '/owner/analytics', label: 'Analytics & Insights', perm: 'view_analytics' },
      { href: '/owner/notifications', label: 'Notifications', perm: null },
    ],
  },
  {
    key: 'institution',
    label: 'INSTITUTION & PROFILE',
    items: [
      { href: '/owner/institutions', label: 'Institution Profile', aliases: ['/owner/profile', '/owner/schools/new'], perm: 'edit_profile' },
      { href: '/owner/media', label: 'Media & Gallery', perm: 'manage_media' },
      { href: '/owner/results', label: 'Results & Achievements', perm: 'edit_profile' },
      { href: '/owner/announcements', label: 'Announcements', perm: 'edit_profile' },
      { href: '/owner/approvals', label: 'Approval Status', perm: null },
    ],
  },
  {
    key: 'leads',
    label: 'LEADS & ADMISSIONS',
    items: [
      { href: '/owner/leads', label: 'Leads & Enquiries CRM', aliases: ['/owner/enquiries'], perm: 'view_leads' },
      { href: '/owner/admissions', label: 'Applications & Admissions', aliases: ['/owner/selection'], perm: 'manage_admissions' },
      { href: '/owner/reviews', label: 'Reviews & Replies', perm: null },
    ],
  },
  {
    key: 'billing',
    label: 'PLANS & BILLING',
    items: [
      { href: '/owner/subscription', label: 'Plans & Subscription', aliases: ['/owner/checkout'], perm: 'view_billing' },
      { href: '/owner/billing', label: 'Invoices & Billing', perm: 'view_billing' },
    ],
  },
  {
    key: 'team',
    label: 'TEAM & SUPPORT',
    items: [
      { href: '/owner/team', label: 'Staff & Team', perm: 'manage_team' },
      { href: '/owner/support', label: 'Support Tickets', perm: null },
    ],
  },
  {
    key: 'settings',
    label: 'ACCOUNT & SETTINGS',
    items: [
      { href: '/owner/my-profile', label: 'My Owner Profile', perm: null },
      { href: '/owner/appearance', label: 'Appearance & Theme', perm: null },
    ],
  },
];

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [ownerApprovalStatus, setOwnerApprovalStatus] = useState<string>('pending');
  const [mySiteUrl, setMySiteUrl] = useState<string>('');
  const [myInstName, setMyInstName] = useState<string>('');
  const [themeAccent, setThemeAccent] = useState<string>('cyan-blue');
  const [themeCfg, setThemeCfg] = useState<{ bg: string; gradient: boolean; fontSize: string; fontFamily: string }>({
    bg: 'sky',
    gradient: true,
    fontSize: 'normal',
    fontFamily: 'Inter',
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    institution: true,
    leads: true,
    billing: false,
    team: false,
    settings: false,
  });

  const isAuthPage = pathname === '/owner/login';

  useEffect(() => {
    if (isAuthPage) {
      setReady(true);
      return;
    }
    const u = getStoredUser();
    const token = getAccessToken();
    if (!u || !token || (u.role !== 'owner' && u.role !== 'admin')) {
      router.replace('/owner/login');
      return;
    }
    setUser(u);
    const syncTheme = () => {
      const saved = localStorage.getItem('aq_owner_theme');
      if (saved) setThemeAccent(saved);
      try {
        const rawCfg = localStorage.getItem('aq_owner_theme_cfg');
        if (rawCfg) {
          const parsed = JSON.parse(rawCfg);
          setThemeCfg((prev) => ({ ...prev, ...parsed }));
          if (typeof document !== 'undefined') {
            document.documentElement.style.fontSize =
              parsed.fontSize === 'small' ? '14px' : parsed.fontSize === 'large' ? '18px' : '16px';
          }
        }
      } catch {}
    };
    syncTheme();
    window.addEventListener('aq-owner-theme-change', syncTheme);

    const loadSiteUrl = async () => {
      try {
        const regRes = await api.get('/auth/registrations/');
        const regs = Array.isArray(regRes.data) ? regRes.data : regRes.data?.results || [];
        const approved = regs.find((x: any) => x.status === 'approved') || regs[0];
        if (approved) {
          setMyInstName(approved.institution_name || '');
          const isSchool = approved.kind === 'boarding_school' || approved.section === 'boarding_school';
          if (isSchool && approved.boarding_school) {
            const d = await api.get(`/boarding-schools/${approved.boarding_school}/`);
            if (d.data?.slug) setMySiteUrl(`/boarding-school/${d.data.slug}`);
          } else if (!isSchool && approved.college) {
            const d = await api.get(`/colleges/${approved.college}/`);
            if (d.data?.slug) setMySiteUrl(getInstitutionProfilePath({ kind: 'college', sections: d.data.sections, slug: d.data.slug }));
          } else if (approved.institution_name) {
            const ep = isSchool ? '/boarding-schools/' : '/colleges/';
            const sRes = await api.get(`${ep}?search=${encodeURIComponent(approved.institution_name)}&page_size=1`);
            const list = Array.isArray(sRes.data) ? sRes.data : sRes.data?.results || [];
            if (list[0]?.slug) {
              setMySiteUrl(getInstitutionProfilePath({ kind: isSchool ? 'boarding_school' : 'college', sections: list[0].sections, slug: list[0].slug }));
            }
          }
        }
      } catch {
        // ignore
      }
    };
    loadSiteUrl();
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
    const IDLE_TIMEOUT_MS = 12 * 60 * 60 * 1000;
    const MAX_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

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

  if (ownerApprovalStatus === 'rejected') {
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

  const navBg = themeAccent === 'emerald' ? 'bg-[#06241f]' : themeAccent === 'royal-navy' ? 'bg-[#0a1128]' : 'bg-[#06142e]';
  const sideBg = themeAccent === 'emerald' ? 'bg-[#082d26]' : themeAccent === 'royal-navy' ? 'bg-[#0d1836]' : 'bg-[#081938]';
  const activeItemGrad = themeAccent === 'emerald' ? 'from-emerald-600 to-teal-500' : themeAccent === 'royal-navy' ? 'from-indigo-600 to-blue-500' : 'from-blue-600 to-cyan-500';
  const pageBgClass =
    themeCfg.bg === 'mint'
      ? themeCfg.gradient ? 'bg-gradient-to-br from-[#d1fae5] via-[#ecfdf5] to-[#f0fdfa]' : 'bg-[#ecfdf5]'
      : themeCfg.bg === 'lavender'
      ? themeCfg.gradient ? 'bg-gradient-to-br from-[#e0e7ff] via-[#ede9fe] to-[#faf5ff]' : 'bg-[#f5f3ff]'
      : themeCfg.bg === 'ivory'
      ? themeCfg.gradient ? 'bg-gradient-to-br from-[#fef3c7] via-[#fffbeb] to-[#fff7ed]' : 'bg-[#fffbeb]'
      : themeCfg.gradient ? 'bg-gradient-to-br from-[#dbeafe] via-[#eff6ff] to-[#f8fafc]' : 'bg-[#eff6ff]';
  const fontSizeStyle = themeCfg.fontSize === 'small' ? '13px' : themeCfg.fontSize === 'large' ? '16px' : '14px';

  return (
    <div
      className={`aq-panel-shell min-h-screen ${pageBgClass} text-slate-900 flex flex-col`}
      style={{ fontSize: fontSizeStyle, fontFamily: themeCfg.fontFamily }}
    >
      <header className={`sticky top-0 z-30 min-h-14 ${navBg} border-b border-white/10 px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-white shadow-md`}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 cursor-pointer"
          >
            {mobileOpen ? 'Close Menu' : 'Menu'}
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Close Sidebar' : 'Open Sidebar'}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 transition cursor-pointer"
          >
            <span>{sidebarOpen ? '« Close Sidebar' : '» Open Sidebar'}</span>
          </button>
          <Link href="/owner/dashboard" className="text-sm font-bold text-white flex items-center gap-2">
            <img src="/logo.png" alt="AdmissionQuest" className="h-6 w-auto" />
            <span>Admission<b className="text-cyan-400">Quest</b></span>
          </Link>
          <span className="hidden sm:inline-block text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
            Partner Portal
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <NotificationBell dark />
          <button
            type="button"
            onClick={() => router.back()}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium border border-white/15 cursor-pointer"
          >
            &larr; Back
          </button>
          {mySiteUrl ? (
            <Link
              href={mySiteUrl}
              target="_blank"
              title="Open my institution public profile"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold border border-blue-400/30 max-w-[220px]"
            >
              <span className="truncate">{myInstName || user?.organization_name || 'My School Profile'}</span>
              <span>↗</span>
            </Link>
          ) : (
            <span className="text-slate-200 font-semibold hidden md:inline px-2 truncate max-w-[180px]">
              {myInstName || user?.organization_name || user?.name}
            </span>
          )}
          <button
            onClick={() => {
              clearAuthSession();
              router.push('/owner/login');
            }}
            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold border border-rose-400/30 cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex flex-1 w-full relative">
        {mobileOpen && (
          <div
            className="fixed inset-0 top-14 z-30 bg-slate-950/55 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          className={`${
            mobileOpen ? 'fixed inset-y-14 left-0 z-40 block w-72 max-w-[85vw] shadow-2xl overscroll-contain' : 'hidden'
          } ${sidebarOpen ? 'lg:block lg:w-64' : 'lg:hidden'} shrink-0 ${sideBg} border-r border-white/10 text-slate-200 p-3 overflow-y-auto`}
        >
          <div className="flex items-center justify-between px-2.5 mb-3">
            <div className="text-[10px] uppercase tracking-wider text-cyan-300/80 font-bold">
              Partner Navigation
            </div>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setMobileOpen(false);
              }}
              className="text-[10px] font-semibold text-slate-300 hover:text-white px-1.5 py-0.5 rounded hover:bg-white/10 cursor-pointer"
            >
              Close
            </button>
          </div>
          <nav className="space-y-2">
            {OWNER_NAV_GROUPS.map((group) => {
              const isOpen = openGroups[group.key] !== false;
              return (
                <div key={group.key} className="border-b border-white/10 pb-2 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => setOpenGroups((prev) => ({ ...prev, [group.key]: !isOpen }))}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 hover:text-white cursor-pointer"
                  >
                    <span>{group.label}</span>
                    <span>{isOpen ? '▾' : '▸'}</span>
                  </button>
                  {isOpen && (
                    <div className="mt-1 space-y-0.5">
                      {group.items.map((item) => {
                        const active = pathname === item.href || Boolean(item.aliases?.includes(pathname));
                        const locked = isTeamMember && item.perm && !teamPerms.includes(item.perm);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                              active
                                ? `bg-gradient-to-r ${activeItemGrad} text-white font-semibold shadow-sm`
                                : 'text-slate-300 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span>{item.label}</span>
                            {locked && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 font-semibold">Locked</span>}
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
        <main className="flex-1 min-w-0 overflow-x-hidden p-3 sm:p-6 bg-[#f8fafc]">{children}</main>
      </div>
    </div>
  );
}
