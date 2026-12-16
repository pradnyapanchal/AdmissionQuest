import type { Metadata } from 'next';
import { LegalDocumentClient } from '@/components/LegalDocumentClient';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'AdmissionQuest.com Privacy Policy – How We Respect and Protect Your Data',
  description:
    'Your privacy matters at AdmissionQuest.com. Learn how we collect, use, and protect your personal information while keeping your admission journey secure and transparent.',
  keywords:
    'AdmissionQuest.com, Admission Quest, privacy policy India, student data privacy India, secure admission portal, online education platform security',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/privacy` },
};

export default function PrivacyPage() {
  return (
    <LegalDocumentClient
      slug="legal-privacy"
      defaultTitle="Privacy Policy"
      subtitle="How AdmissionQuest protects student, parent, and institution data."
      defaultClauses={[
        {
          title: 'Information We Collect',
          text: 'When students, parents, or institution owners use AdmissionQuest, we collect names, verified mobile numbers, official email addresses, academic stream preferences, and city of residence. For institutions, we collect registration certificates and official accreditation IDs.',
        },
        {
          title: 'Student & Child Data Protection',
          text: 'In compliance with child data privacy standards and the Digital Personal Data Protection Act, student profiles are never sold, rented, or broadcast to unauthorized third parties. Lead contact details (phone numbers and emails) are strictly masked on free institution views and only unlocked for verified subscribed partners.',
        },
      ]}
    />
  );
}
