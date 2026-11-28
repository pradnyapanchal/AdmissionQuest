'use client';

import React from 'react';
import Link from 'next/link';
import { AQ_LOGO_BASE64 } from '@/data/logoBase64';

export default function Footer() {
  return (
    <footer>
      <div className="w">
        <div className="fg">
          <div>
            <div className="logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="lg-mark"
                src="/logo.png"
                alt=""
                width={83}
                height={42}
              />
              <span>
                Admission<b>Quest</b>
              </span>
            </div>
            <p>Better choices. Brighter futures.</p>
          </div>

          <div>
            <h5>Explore</h5>
            <Link href="/boarding-schools">Boarding Schools</Link>
            <Link href="/management-colleges">Management Colleges</Link>
            <Link href="/engineering-colleges">Engineering Colleges</Link>
            <Link href="/compare">Compare</Link>
          </div>

          <div>
            <h5>For parents &amp; students</h5>
            <Link href="/#journey">Admission guide</Link>
            <Link href="/#exams">Important exams</Link>
            <Link href="/#blogs">Blogs</Link>
            <Link href="/#faq">FAQs</Link>
          </div>

          <div>
            <h5>For institutions</h5>
            <Link href="/#help">List your institution</Link>
            <Link href="/#help">Claim your profile</Link>
            <Link href="/#help">Advertise</Link>
          </div>
        </div>

        <div className="cp">
          &copy; 2026 AdmissionQuest &middot; Privacy &middot; Terms &middot; Refund
        </div>
      </div>
    </footer>
  );
}
