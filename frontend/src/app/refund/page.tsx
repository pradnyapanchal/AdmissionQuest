import type { Metadata } from 'next';
import { LegalDocumentClient } from '@/components/LegalDocumentClient';
import { buildSimplePageJsonLd, SITE_URL } from '@/lib/seo';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy - AdmissionQuest.com',
  description:
    'Subscription billing, cancellation, and refund rules for AdmissionQuest partner institutions.',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/refund` },
};

async function fetchLegalDoc(slug: string) {
  const origin =
    process.env.NEXT_PUBLIC_API_ORIGIN ||
    (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://127.0.0.1:8000');
  try {
    const res = await fetch(`${origin}/api/sections/editorial/?kind=legal`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const raw = await res.json();
    const rows = Array.isArray(raw) ? raw : raw?.results || [];
    const doc = rows.find((x: any) => x.slug === slug);
    if (!doc) return null;
    let parsedClauses: Array<{ title: string; text: string }> | undefined;
    try {
      const parsed = JSON.parse(doc.body || '{}');
      if (Array.isArray(parsed.clauses) && parsed.clauses.length > 0) parsedClauses = parsed.clauses;
    } catch {}
    return {
      title: doc.title || undefined,
      sub: doc.summary && !String(doc.summary).startsWith('Legal policy document for /') ? doc.summary : undefined,
      clauses: parsedClauses,
    };
  } catch {
    return null;
  }
}

export default async function RefundPage() {
  const ssr = await fetchLegalDoc('legal-refund');
  const jsonLd = buildSimplePageJsonLd({
    title: ssr?.title || 'Refund & Cancellation Policy – AdmissionQuest',
    description: 'Subscription billing, cancellation, and refund rules for AdmissionQuest partner institutions.',
    path: '/refund',
    breadcrumbName: 'Refund Policy',
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LegalDocumentClient
      slug="legal-refund"
      defaultTitle="Refund & Cancellation Policy"
      subtitle="Subscription billing, cancellation, and refund rules for AdmissionQuest partner institutions."
      initialTitle={ssr?.title}
      initialSub={ssr?.sub}
      initialClauses={ssr?.clauses}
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
    </>
  );
}
