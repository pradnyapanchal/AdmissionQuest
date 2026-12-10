import { LegalDocumentClient } from '@/components/LegalDocumentClient';

export default function RefundPage() {
  return (
    <LegalDocumentClient
      slug="legal-refund"
      defaultTitle="Refund & Cancellation Policy"
      subtitle="Subscription billing, cancellation, and refund rules for AdmissionQuest partner institutions."
      defaultClauses={[
        {
          title: 'Subscription Refunds',
          text: 'Partner institutions may request a full refund within 7 days of an initial paid subscription purchase if no lead unlocks or featured boosts have been consumed.',
        },
        {
          title: 'Cancellation & Renewal',
          text: 'Subscriptions may be cancelled anytime from the Owner Billing Dashboard. Access to paid features continues until the end of the active billing period without automatic renewal charges.',
        },
      ]}
    />
  );
}
