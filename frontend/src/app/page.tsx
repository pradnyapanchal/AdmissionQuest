'use client';

import React, { useEffect } from 'react';
import Script from 'next/script';
import homepageData from '@/data/homepage-html.json';

export default function HomePage() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any)._aq_v53_initialized = false;
    }
    const timer = setTimeout(() => {
      if (typeof window !== 'undefined' && typeof (window as any).initAdmissionQuest === 'function') {
        (window as any).initAdmissionQuest();
      }
    }, 120);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* Exact DOM structure matching AdmissionQuest v53 */}
      <div
        id="aq-homepage-wrapper"
        dangerouslySetInnerHTML={{ __html: homepageData.html }}
      />

      {/* AdmissionQuest v53 Interactive Script Engine */}
      <Script
        src="/admissionquest-homepage.js"
        strategy="afterInteractive"
        onLoad={() => {
          if (typeof window !== 'undefined' && typeof (window as any).initAdmissionQuest === 'function') {
            (window as any).initAdmissionQuest();
          }
        }}
      />
    </>
  );
}
