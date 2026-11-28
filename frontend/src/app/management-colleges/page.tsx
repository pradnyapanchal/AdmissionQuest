import React, { Suspense } from 'react';
import ListingView from '@/components/ListingView';

export const metadata = {
  title: 'Top Management Colleges & B-Schools in India (2027–28) | AdmissionQuest',
  description: 'Find premier MBA, PGDM, and BBA business schools. Compare CAT, XAT, and SNAP cutoffs, average packages, and top corporate recruiters.',
};

export default function ManagementCollegesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-deep pt-32 text-center text-cream">Loading listings...</div>}>
      <ListingView initialCategory="management_college" />
    </Suspense>
  );
}
