import React, { Suspense } from 'react';
import ListingView from '@/components/ListingView';

export const metadata = {
  title: 'All Colleges & Institutions Directory | AdmissionQuest',
  description: 'Discover verified colleges and institutions in India. Filter by streams, fees, ratings, packages, and accreditations.',
};

export default function CollegesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-deep pt-32 text-center text-cream">Loading listings...</div>}>
      <ListingView initialCategory="engineering_college" />
    </Suspense>
  );
}
