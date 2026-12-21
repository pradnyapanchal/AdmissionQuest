import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AffiliatedDirectoryClient, type AffiliatedBoardTab, type AffiliatedItem } from '@/components/AffiliatedDirectoryClient';
import { buildAffiliatedJsonLd, SITE_URL } from '@/lib/seo';

export const revalidate = 300;

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'https://admissionquest-production.up.railway.app/api'
).replace(/\/+$/, '');

const BOARD_MAP: Record<string, string> = {
  cbse: 'CBSE',
  ib: 'IB',
  'ib-board': 'IB Board',
  icse: 'ICSE',
  cisce: 'CISCE',
  igcse: 'IGCSE',
  cambridge: 'Cambridge',
  state: 'State',
  'state-board': 'State Board',
  nios: 'NIOS',
};

const DEFAULT_BOARDS: AffiliatedBoardTab[] = [
  { slug: 'cbse', name: 'CBSE', count: 0 },
  { slug: 'icse', name: 'ICSE', count: 0 },
  { slug: 'cisce', name: 'CISCE', count: 0 },
  { slug: 'ib', name: 'IB', count: 0 },
  { slug: 'igcse', name: 'IGCSE', count: 0 },
  { slug: 'cambridge', name: 'Cambridge', count: 0 },
  { slug: 'state-board', name: 'State Board', count: 0 },
];

function resolveBoardLabel(boardSlug: string): string {
  const key = boardSlug.toLowerCase();
  if (BOARD_MAP[key]) return BOARD_MAP[key];
  return key
    .split('-')
    .filter(Boolean)
    .map((w) => (w.length <= 4 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

interface SummaryResponse {
  board?: string;
  total_schools?: number;
  boards?: { name: string; slug: string; count: number }[];
  states?: { name: string; slug: string; count: number; top_cities?: string[] }[];
  cities?: { name: string; state?: string; slug: string; count: number }[];
}

async function fetchAffiliatedSummary(boardLabel: string): Promise<SummaryResponse> {
  try {
    const res = await fetch(
      `${API_BASE}/boarding-schools/affiliated-summary/?board=${encodeURIComponent(boardLabel)}`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) return {};
    return (await res.json()) as SummaryResponse;
  } catch {
    return {};
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ board: string; scope: string }>;
}): Promise<Metadata> {
  const { board, scope } = await params;
  const boardSlug = board.toLowerCase();
  const boardLabel = resolveBoardLabel(boardSlug);
  if (scope !== 'state' && scope !== 'city') return {};
  const scopeTitle = scope === 'state' ? 'State Wise' : 'City Wise';
  const title = `${scopeTitle} ${boardLabel} Boarding Schools in India 2027-28 | AdmissionQuest`;
  const description = `Explore verified ${boardLabel} affiliated residential and boarding schools across India ${scope === 'state' ? 'by state' : 'by city'} with live school counts, fees, and admissions for 2027-28.`;
  const canonical = `https://www.admissionquest.com/affiliated/${boardSlug}/${scope}`;

  return {
    title,
    description,
    keywords: `${boardLabel} boarding schools in India, ${scopeTitle} ${boardLabel} schools, best ${boardLabel} residential schools 2027-28, AdmissionQuest`,
    alternates: { canonical },
    robots: 'index, follow',
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
    },
  };
}

export default async function AffiliatedBoardPage({
  params,
}: {
  params: Promise<{ board: string; scope: string }>;
}) {
  const { board, scope } = await params;
  const boardSlug = board.toLowerCase();
  if (scope !== 'state' && scope !== 'city') notFound();

  const boardLabel = resolveBoardLabel(boardSlug);
  const summary = await fetchAffiliatedSummary(boardLabel);

  const apiBoards = Array.isArray(summary.boards) ? summary.boards : [];
  const mergedBoardsMap = new Map<string, AffiliatedBoardTab>();
  for (const b of apiBoards) {
    if (!b?.name || !b?.slug) continue;
    mergedBoardsMap.set(b.slug.toLowerCase(), {
      slug: b.slug.toLowerCase(),
      name: b.name,
      count: Number(b.count || 0),
    });
  }
  for (const def of DEFAULT_BOARDS) {
    if (!mergedBoardsMap.has(def.slug)) {
      mergedBoardsMap.set(def.slug, def);
    }
  }
  if (!mergedBoardsMap.has(boardSlug)) {
    mergedBoardsMap.set(boardSlug, {
      slug: boardSlug,
      name: boardLabel,
      count: Number(summary.total_schools || 0),
    });
  }

  const boards = Array.from(mergedBoardsMap.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const items: AffiliatedItem[] =
    scope === 'state'
      ? (summary.states || []).map((s) => ({
          name: s.name,
          slug: s.slug,
          count: Number(s.count || 0),
          top_cities: Array.isArray(s.top_cities) ? s.top_cities : [],
        }))
      : (summary.cities || []).map((c) => ({
          name: c.name,
          state: c.state || '',
          slug: c.slug,
          count: Number(c.count || 0),
        }));

  const canonicalUrl = `${SITE_URL}/affiliated/${boardSlug}/${scope}`;
  const jsonLd = buildAffiliatedJsonLd({
    boardLabel,
    scope,
    canonicalUrl,
    items,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AffiliatedDirectoryClient
        boardSlug={boardSlug}
        boardLabel={boardLabel}
        scope={scope}
        totalSchools={Number(summary.total_schools || 0)}
        boards={boards}
        items={items}
      />
    </>
  );
}
