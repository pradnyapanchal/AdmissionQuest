import type { Metadata } from 'next';
import { LegalDocumentClient } from '@/components/LegalDocumentClient';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Terms and Conditions - AdmissionQuest.com | Your Admission Quest, Your Way',
  description:
    'Dive into the terms and conditions of AdmissionQuest.com. Learn how Admission Quest works, keeps you safe, and helps parents and students explore top schools in India with clarity and confidence.',
  keywords:
    'AdmissionQuest.com terms and conditions, Admission Quest rules, User agreement India, Educational portal terms of use, AdmissionQuest.com policies, Admission Quest guidelines',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/terms` },
};

export default function TermsPage() {
  return (
    <LegalDocumentClient
      slug="legal-terms"
      defaultTitle="Terms of Use"
      subtitle="Platform terms governing students, parents, and partner institutions on AdmissionQuest."
      defaultClauses={[
        {
          title: 'Acceptance of Terms',
          text: 'By accessing or using AdmissionQuest, you agree to provide accurate academic and institutional information and comply with applicable education, privacy, and anti-spam laws.',
        },
        {
          title: 'Institution Listings & Verification',
          text: 'Partner colleges and boarding schools must submit authentic affiliation, fee, and placement disclosures. AdmissionQuest reserves the right to moderate, suspend, or remove unverified or misleading listings.',
        },
      ]}
    />
  );
}
