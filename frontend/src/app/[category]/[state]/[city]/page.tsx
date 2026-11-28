import React, { Suspense } from 'react';
import ListingView from '@/components/ListingView';
import { Category } from '@/types';

interface PageProps {
  params: Promise<{
    category: string;
    state: string;
    city: string;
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
  const city = capitalizeWords(resolvedParams.city);
  const catName = cat.replace('_', ' ');

  return {
    title: `Top ${catName}s in ${city}, ${state} (2027–28) | AdmissionQuest`,
    description: `Explore top accredited ${catName}s in ${city}, ${state}. Detailed fees, cutoffs, admission criteria, and placement records.`,
  };
}

export default async function CityListingPage({ params }: PageProps) {
  const resolvedParams = await params;
  const category = parseCategory(resolvedParams.category);
  const state = capitalizeWords(resolvedParams.state);
  const city = capitalizeWords(resolvedParams.city);

  return (
    <Suspense fallback={<div className="min-h-screen bg-deep pt-32 text-center text-cream">Loading listings...</div>}>
      <ListingView
        initialCategory={category}
        initialState={state}
        initialCity={city}
      />
    </Suspense>
  );
}
