import { LegalDocumentClient } from '@/components/LegalDocumentClient';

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
