import React, { Suspense } from 'react';
import ListingView from '@/components/ListingView';

export const metadata = {
  title: 'Top Boarding Schools in India (2027–28) | AdmissionQuest',
  description: 'Explore verified residential boarding schools in India. Compare CBSE, ICSE, and IB schools, fee structures, pastoral care, and admissions.',
};

export default function BoardingSchoolsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-deep pt-32 text-center text-cream">Loading listings...</div>}>
      <ListingView initialCategory="boarding_school" />
    </Suspense>
  );
}
