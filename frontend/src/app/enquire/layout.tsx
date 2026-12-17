import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Contact AdmissionQuest.com | School & College Admission Enquiry',
  description:
    'Get in touch with AdmissionQuest.com for free admission guidance, fee details, and application support for boarding schools, engineering, and management colleges in India.',
  keywords:
    'contact AdmissionQuest, AdmissionQuest enquiry, boarding school admissions help, college admissions counselling India',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/enquire` },
  openGraph: {
    title: 'Contact AdmissionQuest.com | School & College Admission Enquiry',
    description:
      'Get in touch with AdmissionQuest.com for free admission guidance, fee details, and application support for boarding schools, engineering, and management colleges in India.',
    url: `${SITE_URL}/enquire`,
    siteName: 'AdmissionQuest',
    type: 'website',
  },
};

export default function EnquireLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
