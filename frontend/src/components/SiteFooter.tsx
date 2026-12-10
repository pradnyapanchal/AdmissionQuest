'use client';

import React from 'react';
import Link from 'next/link';

interface SiteFooterProps {
  siteConfig?: {
    logo_url?: string;
    logo_name?: string;
    footer_desc?: string;
    footer_copyright?: string;
    social_facebook?: string;
    social_instagram?: string;
    social_linkedin?: string;
    social_youtube?: string;
    social_twitter?: string;
    social_whatsapp?: string;
    support_email?: string;
    support_phone?: string;
    office_address_1?: string;
    office_address_2?: string;
    office_address_icon_url?: string;
  };
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ siteConfig }) => {
  const logoUrl = siteConfig?.logo_url || '/logo.png';
  const logoName = siteConfig?.logo_name || 'AdmissionQuest';
  const footerDesc =
    siteConfig?.footer_desc ||
    'Verified fees, cutoffs, placements, and admission guidance across Engineering Colleges, Management Colleges, and Boarding Schools in India.';
  const footerCopyright =
    siteConfig?.footer_copyright || '© 2026 AdmissionQuest. All rights reserved.';

  return (
    <footer className="border-t border-[#8cafeb]/20 bg-[#081734]/95 text-[#e8f0fb] py-10 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-7 pb-8 border-b border-[#8cafeb]/15">
          <div className="space-y-3 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img src={logoUrl} alt={logoName} width={72} height={36} className="h-8 w-auto object-contain" />
              <span className="text-base font-bold tracking-tight text-white">
                {logoName === 'AdmissionQuest' ? (
                  <>Admission<b className="text-[#7db4ff]">Quest</b></>
                ) : (
                  logoName
                )}
              </span>
            </Link>
            <p className="text-[11px] leading-relaxed text-[#9db0ca]">
              {footerDesc}
            </p>
            {(siteConfig?.support_email || siteConfig?.support_phone || siteConfig?.office_address_1) && (
              <div className="text-[11px] text-[#b8cae4] space-y-1 pt-1">
                {siteConfig.office_address_1 && (
                  <div className="flex items-start gap-1.5">
                    {siteConfig.office_address_icon_url ? (
                      <img src={siteConfig.office_address_icon_url} alt="Address" className="h-3.5 w-3.5 mt-0.5 object-contain shrink-0" />
                    ) : (
                      <span className="text-[#7db4ff] shrink-0">📍</span>
                    )}
                    <span>
                      {siteConfig.office_address_1}
                      {siteConfig.office_address_2 ? <><br />{siteConfig.office_address_2}</> : null}
                    </span>
                  </div>
                )}
                {siteConfig.support_email && <div>Email: <a href={`mailto:${siteConfig.support_email}`} className="hover:text-[#35d0c0]">{siteConfig.support_email}</a></div>}
                {siteConfig.support_phone && <div>Phone: <a href={`tel:${siteConfig.support_phone}`} className="hover:text-[#35d0c0]">{siteConfig.support_phone}</a></div>}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                ['Facebook', siteConfig?.social_facebook],
                ['Instagram', siteConfig?.social_instagram],
                ['LinkedIn', siteConfig?.social_linkedin],
                ['YouTube', siteConfig?.social_youtube],
                ['X', siteConfig?.social_twitter],
                ['WhatsApp', siteConfig?.social_whatsapp],
              ]
                .filter(([, url]) => Boolean(url && String(url).trim()))
                .map(([label, url]) => (
                  <a
                    key={label}
                    href={String(url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-[#35d0c0]/20 text-[10px] text-[#e8f0fb] hover:text-[#35d0c0] transition"
                  >
                    {label}
                  </a>
                ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-[11px]">
            <h5 className="text-[11px] font-semibold uppercase tracking-wider text-white mb-1">Explore Categories</h5>
            <Link href="/colleges?section=engineering" className="text-[#9db0ca] hover:text-[#35d0c0]">Engineering Colleges</Link>
            <Link href="/colleges?section=management" className="text-[#9db0ca] hover:text-[#35d0c0]">Management Colleges</Link>
            <Link href="/boarding-schools" className="text-[#9db0ca] hover:text-[#35d0c0]">Boarding Schools</Link>
            <Link href="/top-schools" className="text-[#9db0ca] hover:text-[#35d0c0]">Top Ranked Lists</Link>
            <Link href="/compare" className="text-[#9db0ca] hover:text-[#35d0c0]">Compare Institutions</Link>
          </div>

          <div className="flex flex-col gap-1.5 text-[11px]">
            <h5 className="text-[11px] font-semibold uppercase tracking-wider text-white mb-1">Admissions Guide</h5>
            <Link href="/admissions" className="text-[#9db0ca] hover:text-[#35d0c0]">Admissions Overview</Link>
            <Link href="/admissions/dates" className="text-[#9db0ca] hover:text-[#35d0c0]">Important Dates</Link>
            <Link href="/admissions/process" className="text-[#9db0ca] hover:text-[#35d0c0]">Admission Process</Link>
            <Link href="/admissions/scholarships" className="text-[#9db0ca] hover:text-[#35d0c0]">Scholarships</Link>
            <Link href="/counselling" className="text-[#9db0ca] hover:text-[#35d0c0]">Free Counselling</Link>
          </div>

          <div className="flex flex-col gap-1.5 text-[11px]">
            <h5 className="text-[11px] font-semibold uppercase tracking-wider text-white mb-1">Resources &amp; About</h5>
            <Link href="/blogs" className="text-[#9db0ca] hover:text-[#35d0c0]">Blogs &amp; Articles</Link>
            <Link href="/guides" className="text-[#9db0ca] hover:text-[#35d0c0]">Parent &amp; Student Guides</Link>
            <Link href="/videos" className="text-[#9db0ca] hover:text-[#35d0c0]">Videos &amp; Webinars</Link>
            <Link href="/faq" className="text-[#9db0ca] hover:text-[#35d0c0]">FAQs</Link>
            <Link href="/about" className="text-[#9db0ca] hover:text-[#35d0c0]">About AdmissionQuest</Link>
          </div>

          <div className="flex flex-col gap-1.5 text-[11px]">
            <h5 className="text-[11px] font-semibold uppercase tracking-wider text-white mb-1">For Students &amp; Institutions</h5>
            <Link href="/login" className="text-[#9db0ca] hover:text-[#35d0c0]">Student / Parent Login</Link>
            <Link href="/register" className="text-[#9db0ca] hover:text-[#35d0c0]">Create Student Account</Link>
            <Link href="/owner/login" className="text-[#9db0ca] hover:text-[#35d0c0]">Institution Owner Login</Link>
            <Link href="/institution/register" className="text-[#9db0ca] hover:text-[#35d0c0]">Register / Claim Institution</Link>
            <Link href="/list-your-school" className="text-[#9db0ca] hover:text-[#35d0c0]">Partner With Us</Link>
          </div>
        </div>

        <div className="pt-5 flex flex-col items-center justify-center text-center gap-2 text-[11px] text-[#9db0ca]">
          <span>{footerCopyright}</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/privacy" className="hover:text-[#35d0c0]">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#35d0c0]">Terms of Use</Link>
            <Link href="/refund" className="hover:text-[#35d0c0]">Refund Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
