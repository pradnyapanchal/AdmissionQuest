'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Building2, PlusCircle, Layers, Users,
  UploadCloud, ExternalLink, LogOut, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && pathname !== '/admin/login') {
      router.push('/admin/login');
    }
  }, [isLoading, isAuthenticated, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#040d1a] flex items-center justify-center text-cyan-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400" />
      </div>
    );
  }

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (!isAuthenticated) {
    return null;
  }

  const navLinks = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/colleges', label: 'All Institutions', icon: Building2 },
    { href: '/admin/colleges/new', label: 'Add New College', icon: PlusCircle },
    { href: '/admin/sections', label: 'Homepage Sections', icon: Layers },
    { href: '/admin/leads', label: 'Student Leads', icon: Users },
    { href: '/admin/import-export', label: 'Bulk Import / Export', icon: UploadCloud },
  ];

  return (
    <div className="min-h-screen bg-[#040d1a] flex flex-col md:flex-row text-slate-100">
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-[#061122] border-r border-cyan-900/30 flex flex-col shrink-0">
        <div className="p-5 border-b border-cyan-900/30 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center shadow-md">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="font-bold text-white text-sm font-serif">Super Admin</div>
              <div className="text-[10px] text-cyan-400">AdmissionQuest</div>
            </div>
          </Link>
        </div>

        <nav className="p-4 space-y-1 flex-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/10 text-cyan-400 border border-cyan-500/30 shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Badge & Logout */}
        <div className="p-4 border-t border-cyan-900/30 bg-slate-950/40">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs">
              <div className="font-bold text-white line-clamp-1">{user?.username || 'SuperAdmin'}</div>
              <div className="text-[10px] text-emerald-400 font-semibold">Superuser Verified</div>
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <Link
            href="/"
            target="_blank"
            className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors border border-slate-800"
          >
            <span>View Live Website</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 overflow-y-auto min-h-screen p-4 md:p-8">
        {children}
      </main>
    </div>
  );
};
