'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCompare } from '@/context/CompareContext';
import { AQ_LOGO_BASE64 } from '@/data/logoBase64';

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { selectedIds } = useCompare();

  return (
    <header className="nv" id="nv">
      {/* BRAND LOGO */}
      <Link href="/" className="logo" aria-label="AdmissionQuest home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="lg-mark"
          src={AQ_LOGO_BASE64}
          alt="AdmissionQuest Logo"
          width={83}
          height={42}
        />
        <span>
          Admission<b>Quest</b>
        </span>
      </Link>

      {/* DESKTOP NAV LINKS */}
      <nav className={`nl ${mobileMenuOpen ? 'open' : ''}`} id="nl">
        <Link href="/" onClick={() => setMobileMenuOpen(false)}>
          Home
        </Link>
        <Link href="/#paths" onClick={() => setMobileMenuOpen(false)}>
          Choose a path
        </Link>
        <Link href="/#journey" onClick={() => setMobileMenuOpen(false)}>
          Admission journey
        </Link>
        <Link href="/#exams" onClick={() => setMobileMenuOpen(false)}>
          Exams
        </Link>
        <Link
          href="/engineering-colleges"
          className={
            pathname.startsWith('/engineering-colleges') ||
            pathname.startsWith('/management-colleges') ||
            pathname.startsWith('/boarding-schools')
              ? 'cur'
              : ''
          }
          onClick={() => setMobileMenuOpen(false)}
        >
          Listings
        </Link>
        <Link href="/#blogs" onClick={() => setMobileMenuOpen(false)}>
          Blogs
        </Link>

        {/* Mobile dropdown extras */}
        <div className="mx mxb">
          <Link className="mx-lg" href="/#help" onClick={() => setMobileMenuOpen(false)}>
            Login
          </Link>
          <Link className="mx-gs" href="/#help" onClick={() => setMobileMenuOpen(false)}>
            Get started
          </Link>
        </div>
      </nav>

      {/* ACTIONS */}
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <Link className="lg hl header-login" href="/#help">
          <span className="av">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
            </svg>
          </span>
          Login
        </Link>
        <Link className="gs" href="/#help">
          <span>Get started</span>
          <b className="ar">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </b>
        </Link>
        <button
          className="mb"
          id="mb"
          aria-label="Menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="nl"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </header>
  );
}
