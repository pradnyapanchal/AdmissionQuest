'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NotificationBell } from '@/components/NotificationBell';

export interface SiteHeaderProps {
  brandLogoUrl?: string;
  brandName?: string;
  brandNameColor?: string;
  headerBg?: string;
  headerText?: string;
  hideStudentAuth?: boolean;
}

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/top-schools', label: 'Top Schools' },
  { href: '/compare', label: 'Compare' },
  { href: '/admissions', label: 'Admissions Guide' },
  { href: '/blogs', label: 'Blogs' },
  { href: '/institution/register', label: 'For Institutions' },
] as const;

/**
 * Single Unified AdmissionQuest Navigation Bar — exact homepage navy-blue header design
 * reused across every public page (Homepage, Listings, Profiles, Top Schools, About, Blogs, Legal, etc.).
 */
export const SiteHeader: React.FC<SiteHeaderProps> = ({
  brandLogoUrl = '/logo.png',
  brandName = 'AdmissionQuest',
  brandNameColor,
  headerBg,
  headerText,
  hideStudentAuth = false,
}) => {
  const pathname = usePathname() || '/';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isPopRef = useRef(false);
  const prevPathRef = useRef(pathname);
  const didMountRef = useRef(false);
  const restoringRef = useRef(false);

  useEffect(() => {
    const key = `aq_scroll_${pathname}`;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const writePos = () => {
      if (restoringRef.current) return;
      try {
        sessionStorage.setItem(key, String(window.scrollY));
      } catch {}
    };
    const savePos = () => {
      if (restoringRef.current || timer) return;
      timer = setTimeout(() => {
        timer = null;
        writePos();
      }, 200);
    };
    window.addEventListener('scroll', savePos, { passive: true });
    window.addEventListener('pagehide', writePos);
    window.addEventListener('beforeunload', writePos);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', savePos);
      window.removeEventListener('pagehide', writePos);
      window.removeEventListener('beforeunload', writePos);
    };
  }, [pathname]);

  useEffect(() => {
    const onPop = () => {
      isPopRef.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const restoreSaved = () => {
      try {
        const saved = Number(sessionStorage.getItem(`aq_scroll_${pathname}`) || '0');
        if (saved > 0) {
          restoringRef.current = true;
          const jump = () => window.scrollTo({ top: saved, left: 0, behavior: 'auto' });
          jump();
          requestAnimationFrame(jump);
          setTimeout(() => {
            jump();
            restoringRef.current = false;
          }, 120);
        }
      } catch {
        restoringRef.current = false;
      }
    };

    if (!didMountRef.current) {
      didMountRef.current = true;
      try {
        sessionStorage.setItem('aq_in_app', '1');
      } catch {}
      const navEntry = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
      if (navEntry?.type === 'reload' || navEntry?.type === 'back_forward') {
        restoreSaved();
      }
      return;
    }

    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;
    if (typeof window !== 'undefined' && (window as any).__aqSkipNextScrollTop) {
      (window as any).__aqSkipNextScrollTop = false;
      return;
    }
    if (isPopRef.current) {
      isPopRef.current = false;
      restoreSaved();
      return;
    }
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      id="nv"
      className="nv aq-shared-nv sticky top-0 z-50 w-full flex items-center justify-between gap-2 sm:gap-4 px-2.5 sm:px-5 lg:px-8 h-[58px] sm:h-[64px] text-white"
      style={{
        background: headerBg || 'linear-gradient(90deg, #0b1e4d 0%, #132d6e 52%, #0e245c 100%)',
        color: headerText || '#ffffff',
        borderBottom: '1px solid rgba(147, 197, 253, 0.22)',
        boxShadow: '0 8px 26px -14px rgba(5, 16, 48, 0.65)',
      }}
    >
      {/* Brand Logo */}
      <Link
        className="logo flex items-center gap-1 sm:gap-2.5 shrink-0 no-underline"
        href="/"
        aria-label={`${brandName} home`}
      >
        <img
          className="lg-mark h-[20px] sm:h-[36px] w-auto object-contain shrink-0"
          src={brandLogoUrl}
          alt={brandName}
          width={83}
          height={42}
          loading="eager"
          fetchPriority="high"
        />
        <span
          className="brand-txt text-[11px] sm:text-[17px] font-bold tracking-[-0.02em] whitespace-nowrap text-white shrink-0"
          style={{ color: brandNameColor || '#ffffff' }}
        >
          {brandName === 'AdmissionQuest' ? (
            <>
              Admission<b style={{ color: brandNameColor || '#cfe1ff', fontWeight: 800 }}>Quest</b>
            </>
          ) : (
            <b style={{ color: brandNameColor || '#ffffff' }}>{brandName.slice(0, 26)}</b>
          )}
        </span>
      </Link>

      {/* Desktop Navigation Links */}
      <nav
        aria-label="Primary navigation"
        className="hidden xl:flex items-center gap-5 2xl:gap-6 text-[0.86rem] font-medium whitespace-nowrap"
      >
        {NAV_LINKS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative py-1 transition-colors no-underline ${
                active ? 'text-[#7dd3fc] font-semibold' : 'text-[#ebf4ff]/90 hover:text-[#93c5fd]'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-1 h-[2px] rounded-full bg-[#38bdf8]"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Right Actions + Mobile Menu Button */}
      <div className="nv-actions flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <NotificationBell dark />
        {hideStudentAuth ? (
          <>
            <Link
              href="/owner/login"
              className="inline-flex items-center justify-center h-[28px] sm:h-[38px] px-2.5 sm:px-4 rounded-lg sm:rounded-xl border border-white/35 bg-white/10 hover:bg-white/20 text-[11px] sm:text-[13px] font-semibold text-white transition whitespace-nowrap no-underline"
            >
              Owner Login
            </Link>
            <Link
              href="/institution/register"
              className="inline-flex items-center justify-center gap-1.5 h-[28px] sm:h-[38px] px-2.5 sm:px-4 rounded-lg sm:rounded-xl bg-white hover:bg-[#eff6ff] text-[#173a96] text-[11px] sm:text-[13px] font-bold shadow-sm transition whitespace-nowrap no-underline"
            >
              <span>Register</span>
            </Link>
          </>
        ) : (
          <>
            <Link
              className="lg hl header-login inline-flex items-center justify-center gap-1 !h-[26px] sm:!h-[36px] !px-2 sm:!px-3.5 !py-0 rounded-lg sm:rounded-xl border border-white/35 bg-white/10 hover:bg-white/20 !text-[10px] sm:!text-[13px] font-semibold text-white transition whitespace-nowrap no-underline"
              href="/login"
            >
              <span
                className="av hidden sm:inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/15"
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-none stroke-white" strokeWidth="2">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
                </svg>
              </span>
              <span>Login</span>
            </Link>
            <Link
              className="gs inline-flex items-center justify-center gap-1.5 !h-[26px] sm:!h-[36px] !px-2 sm:!pl-4 sm:!pr-2 !py-0 rounded-lg sm:rounded-xl bg-white hover:brightness-105 text-[#173a96] !text-[10px] sm:!text-[13px] font-bold shadow-sm transition whitespace-nowrap no-underline"
              href="/register"
            >
              <span>Get Started</span>
              <b
                className="ar hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-lg text-white"
                style={{ background: 'linear-gradient(135deg, #2a62ee, #173a96)' }}
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-none stroke-white" strokeWidth="2.2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </b>
            </Link>
          </>
        )}

        {/* Mobile / Tablet Hamburger Toggle */}
        <button
          type="button"
          className="mb xl:hidden inline-flex flex-col items-center justify-center gap-[4px] w-[30px] h-[30px] sm:w-[38px] sm:h-[38px] rounded-lg sm:rounded-xl border border-white/35 bg-white/12 hover:bg-white/20 text-white cursor-pointer"
          id="mb"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((v) => !v)}
        >
          <span className="block w-4 h-[1.8px] bg-white rounded-full" />
          <span className="block w-4 h-[1.8px] bg-white rounded-full" />
          <span className="block w-4 h-[1.8px] bg-white rounded-full" />
        </button>
      </div>

      {/* Mobile / Tablet Dropdown Drawer */}
      {mobileMenuOpen && (
        <div
          className="xl:hidden fixed inset-x-0 top-[58px] sm:top-[64px] z-50 border-b border-blue-300/25 shadow-2xl px-4 py-4"
          style={{
            background: 'linear-gradient(180deg, #0c2154 0%, #08173c 100%)',
          }}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1 max-w-md mx-auto">
            {NAV_LINKS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-medium transition no-underline ${
                    active
                      ? 'bg-[#2563eb]/30 text-[#7dd3fc] font-semibold'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-3 pt-3 border-t border-white/15 grid grid-cols-2 gap-2">
              <Link
                href="/management-colleges"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl bg-white/10 text-center text-xs font-semibold text-white hover:bg-white/15 no-underline"
              >
                Management
              </Link>
              <Link
                href="/engineering-colleges"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl bg-white/10 text-center text-xs font-semibold text-white hover:bg-white/15 no-underline"
              >
                Engineering
              </Link>
              <Link
                href="/boarding-schools"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl bg-white/10 text-center text-xs font-semibold text-white hover:bg-white/15 no-underline"
              >
                Boarding Schools
              </Link>
              <Link
                href="/owner/login"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl bg-white/10 text-center text-xs font-semibold text-[#7dd3fc] hover:bg-white/15 no-underline"
              >
                Owner Portal
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
