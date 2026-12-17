import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'About AdmissionQuest.com | Your Trusted Partner for School and College Admissions',
  description:
    'Discover how AdmissionQuest.com simplifies your search for top boarding schools, engineering, and management colleges in India. Get expert guidance and apply today.',
  keywords:
    'AdmissionQuest.com, Admission Quest, educational admissions India, boarding schools India, engineering colleges India, management institutes India, student guidance India',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: {
    title: 'About AdmissionQuest.com | Your Trusted Partner for School and College Admissions',
    description:
      'Discover how AdmissionQuest.com simplifies your search for top boarding schools, engineering, and management colleges in India. Get expert guidance and apply today.',
    url: `${SITE_URL}/about`,
    siteName: 'AdmissionQuest',
    type: 'website',
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
