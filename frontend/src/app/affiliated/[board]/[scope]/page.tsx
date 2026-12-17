import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AffiliatedDirectoryClient } from '@/components/AffiliatedDirectoryClient';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'https://admissionquest-backend.onrender.com/api'
).replace(/\/+$/, '');

const BOARD_MAP: Record<string, string> = {
  cbse: 'CBSE',
  ib: 'IB',
  icse: 'ICSE',
  igcse: 'IGCSE',
  state: 'State',
  'state-board': 'State',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ board: string; scope: string }>;
}): Promise<Metadata> {
  const { board, scope } = await params;
  const boardLabel = BOARD_MAP[board.toLowerCase()];
  if (!boardLabel || (scope !== 'state' && scope !== 'city')) {
    return { title: 'Not Found | AdmissionQuest' };
  }
  const scopeTitle = scope === 'city' ? 'City Wise' : 'State Wise';
  const title = `${scopeTitle} ${boardLabel} Boarding Schools in India | AdmissionQuest.com`;
  const description = `Explore verified ${boardLabel} affiliated boarding schools in India by ${scope}. Compare annual fees, hostel facilities, and admission timelines on AdmissionQuest.com.`;
  const keywords = `${boardLabel} boarding schools India, ${scopeTitle} ${boardLabel} boarding schools, affiliated boarding schools India, AdmissionQuest.com`;
  const canonical = `${SITE_URL}/affiliated/${board.toLowerCase()}/${scope}`;
  return {
    title,
    description,
    keywords,
    robots: { index: true, follow: true },
    alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: 'AdmissionQuest', type: 'website' },
  };
}

export default async function AffiliatedBoardPage({
  params,
}: {
  params: Promise<{ board: string; scope: string }>;
}) {
  const { board, scope } = await params;
  const boardSlug = board.toLowerCase();
  const boardLabel = BOARD_MAP[boardSlug];
  if (!boardLabel || (scope !== 'state' && scope !== 'city')) {
    notFound();
  }

  let items: string[] = [];
  try {
    const res = await fetch(
      `${API_BASE}/boarding-schools/?board=${encodeURIComponent(boardLabel)}&page_size=1`,
      { cache: 'no-store' },
    );
    if (res.ok) {
      const data = await res.json();
      const facets = data?.facets || {};
      items = Array.isArray(scope === 'city' ? facets.cities : facets.states)
        ? (scope === 'city' ? facets.cities : facets.states)
        : [];
    }
  } catch {
    items = [];
  }

  return (
    <AffiliatedDirectoryClient
      boardSlug={boardSlug}
      boardLabel={boardLabel}
      scope={scope}
      items={items}
    />
  );
}
