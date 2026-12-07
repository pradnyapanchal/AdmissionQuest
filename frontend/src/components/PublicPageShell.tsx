'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SiteFooter } from './SiteFooter';
import { NotificationBell } from './NotificationBell';

interface PublicPageShellProps {
  title: string;
  subtitle?: string;
  badge?: string;
  hideStudentAuth?: boolean;
  children: React.ReactNode;
}

export function PublicPageShell({
  title,
  subtitle,
  badge,
  hideStudentAuth = false,
  children,
}: PublicPageShellProps) {
  const router = useRouter();
  return (
    <div className="min-h-screen flex flex-col bg-[#040d1f] text-slate-100">
      <header className="sticky top-0 z-40 bg-[#051028]/95 backdrop-blur border-b border-blue-400/20 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img src="/logo.png" alt="AdmissionQuest" className="h-9 w-auto object-contain" />
            <span className="font-extrabold text-lg tracking-tight text-white">
              Admission<b className="text-[#7db4ff]">Quest</b>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200 whitespace-nowrap">
            <Link href="/" className="hover:text-[#7db4ff] transition-colors">Home</Link>
            <Link href="/about" className="hover:text-[#7db4ff] transition-colors">About Us</Link>
            <Link href="/top-schools" className="hover:text-[#7db4ff] transition-colors">Top Schools</Link>
            <Link href="/compare" className="hover:text-[#7db4ff] transition-colors">Compare</Link>
            <Link href="/admissions" className="hover:text-[#7db4ff] transition-colors">Admissions Guide</Link>
            <Link href="/blogs" className="hover:text-[#7db4ff] transition-colors">Blogs</Link>
            <Link href="/institution/register" className="hover:text-[#7db4ff] transition-colors">For Institutions</Link>
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell dark />
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-blue-400/30 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            {hideStudentAuth ? (
              <>
                <Link
                  href="/owner/login"
                  className="px-3.5 py-2 rounded-xl border border-blue-400/35 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  Owner Login
                </Link>
                <Link
                  href="/institution/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-sm transition-all hover:brightness-110"
                >
                  Register Institution <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-xl border border-blue-400/35 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-sm transition-all hover:brightness-110"
                >
                  Get Started <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#04112c] via-[#082052] to-[#0c3178] border-b border-blue-400/20 text-white py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          {badge && (
            <span className="inline-block px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 text-xs font-semibold uppercase tracking-wider mb-3">
              {badge}
            </span>
          )}
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && (
            <p className="mt-3 text-slate-200/90 max-w-3xl text-base sm:text-lg leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
