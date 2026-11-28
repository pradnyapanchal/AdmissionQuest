import React, { Suspense } from 'react';
import ListingView from '@/components/ListingView';
import { Category } from '@/types';

interface PageProps {
  params: Promise<{
    category: string;
    state: string;
  }>;
}

function parseCategory(slug: string): Category {
  if (slug.includes('boarding')) return 'boarding_school';
  if (slug.includes('management')) return 'management_college';
  return 'engineering_college';
}

function capitalizeWords(str: string): string {
  return decodeURIComponent(str)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());
}

export async function generateMetadata({ params }: PageProps) {
  const resolvedParams = await params;
  const cat = parseCategory(resolvedParams.category);
  const state = capitalizeWords(resolvedParams.state);
  const catName = cat.replace('_', ' ');

  return {
    title: `Top ${catName}s in ${state} (2027–28) | AdmissionQuest`,
    description: `Browse verified ${catName}s in ${state}. Compare fees, cutoffs, courses, and placements.`,
  };
}

export default async function StateListingPage({ params }: PageProps) {
  const resolvedParams = await params;
  const category = parseCategory(resolvedParams.category);
  const state = capitalizeWords(resolvedParams.state);

  return (
    <Suspense fallback={<div className="min-h-screen bg-deep pt-32 text-center text-cream">Loading listings...</div>}>
      <ListingView
        initialCategory={category}
        initialState={state}
      />
    </Suspense>
  );
}
