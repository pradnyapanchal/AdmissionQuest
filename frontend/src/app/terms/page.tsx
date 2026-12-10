import { LegalDocumentClient } from '@/components/LegalDocumentClient';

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
