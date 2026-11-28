import React, { Suspense } from 'react';
import ListingView from '@/components/ListingView';

export const metadata = {
  title: 'Top Engineering Colleges in India (2027–28) | AdmissionQuest',
  description: 'Discover AICTE approved B.Tech, M.Tech, Diploma, and Ph.D. engineering colleges. Filter by branches, cutoffs, packages, and accreditations.',
};

export default function EngineeringCollegesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-deep pt-32 text-center text-cream">Loading listings...</div>}>
      <ListingView initialCategory="engineering_college" />
    </Suspense>
  );
}
