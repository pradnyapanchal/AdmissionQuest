'use client';

import React from 'react';
import Link from 'next/link';

export const SiteFooter: React.FC = () => {
  return (
    <footer className="border-t border-[#8cafeb]/20 bg-[#040d1a]/95 text-[#e8f0fb] py-10 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-[#8cafeb]/15">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img src="/logo.png" alt="AdmissionQuest" width={72} height={36} className="h-8 w-auto" />
              <span className="text-lg font-bold tracking-tight text-white">
                Admission<b className="text-[#35d0c0]">Quest</b>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-[#9db0ca]">
              Better choices. Brighter futures. Verified colleges, fees, cutoffs, placements, and boarding schools across India.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-white mb-1">Explore</h5>
            <Link href="/colleges?section=management" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Management Colleges
            </Link>
            <Link href="/colleges?section=engineering" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Engineering Colleges
            </Link>
            <Link href="/boarding-schools" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Boarding Schools
            </Link>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-white mb-1">
              For parents &amp; students
            </h5>
            <Link href="/login" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Student Login
            </Link>
            <Link href="/register" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Create Student Account
            </Link>
            <Link href="/account" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Student Dashboard
            </Link>
            <Link href="/counselling" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Book Free Counselling
            </Link>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-white mb-1">For institutions &amp; admin</h5>
            <Link href="/owner/login" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Institution Owner Login
            </Link>
            <Link href="/institution/register" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Register / Claim Institution
            </Link>
            <Link href="/owner/subscription" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Partner Plans &amp; Checkout
            </Link>
            <Link href="/super-admin" className="text-[#9db0ca] hover:text-[#35d0c0] transition">
              Super Admin Panel
            </Link>
          </div>
        </div>

        <div className="pt-5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9db0ca]">
          <span>&copy; 2026 AdmissionQuest. All rights reserved.</span>
          <span>Privacy · Terms · Refund</span>
        </div>
      </div>
    </footer>
  );
};
