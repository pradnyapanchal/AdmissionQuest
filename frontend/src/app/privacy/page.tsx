import type { Metadata } from 'next';
import { LegalDocumentClient } from '@/components/LegalDocumentClient';
import { buildSimplePageJsonLd, SITE_URL } from '@/lib/seo';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'AdmissionQuest.com Privacy Policy – How We Respect and Protect Your Data',
  description:
    'Your privacy matters at AdmissionQuest.com. Learn how we collect, use, and protect your personal information while keeping your admission journey secure and transparent.',
  keywords:
    'AdmissionQuest.com, Admission Quest, privacy policy India, student data privacy India, secure admission portal, online education platform security',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/privacy` },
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

export default async function PrivacyPage() {
  const ssr = await fetchLegalDoc('legal-privacy');
  const jsonLd = buildSimplePageJsonLd({
    title: ssr?.title || 'Privacy Policy – AdmissionQuest',
    description: 'How AdmissionQuest protects student, parent, and institution data.',
    path: '/privacy',
    breadcrumbName: 'Privacy Policy',
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LegalDocumentClient
      slug="legal-privacy"
      defaultTitle="Privacy Policy"
      subtitle="How AdmissionQuest protects student, parent, and institution data."
      initialTitle={ssr?.title}
      initialSub={ssr?.sub}
      initialClauses={ssr?.clauses}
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
    </>
  );
}
