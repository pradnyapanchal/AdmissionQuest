import type { Metadata } from 'next';
import { LegalDocumentClient } from '@/components/LegalDocumentClient';
import { buildSimplePageJsonLd, SITE_URL } from '@/lib/seo';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Terms and Conditions - AdmissionQuest.com | Your Admission Quest, Your Way',
  description:
    'Dive into the terms and conditions of AdmissionQuest.com. Learn how Admission Quest works, keeps you safe, and helps parents and students explore top schools in India with clarity and confidence.',
  keywords:
    'AdmissionQuest.com terms and conditions, Admission Quest rules, User agreement India, Educational portal terms of use, AdmissionQuest.com policies, Admission Quest guidelines',
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/terms` },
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

export default async function TermsPage() {
  const ssr = await fetchLegalDoc('legal-terms');
  const jsonLd = buildSimplePageJsonLd({
    title: ssr?.title || 'Terms of Use – AdmissionQuest',
    description: 'Platform terms governing students, parents, and partner institutions on AdmissionQuest.',
    path: '/terms',
    breadcrumbName: 'Terms of Use',
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LegalDocumentClient
      slug="legal-terms"
      defaultTitle="Terms of Use"
      subtitle="Platform terms governing students, parents, and partner institutions on AdmissionQuest."
      initialTitle={ssr?.title}
      initialSub={ssr?.sub}
      initialClauses={ssr?.clauses}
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
    </>
  );
}
