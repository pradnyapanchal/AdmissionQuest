import { Suspense } from 'react';
import { ListingPage } from '@/views/ListingPage';

export const metadata = {
  title: 'Top Engineering Colleges in India (2027–28) | AdmissionQuest',
  description: 'Discover AICTE approved B.Tech, M.Tech, Diploma, and Ph.D. engineering colleges. Filter by branches, cutoffs, packages, and accreditations.',
};

export default function EngineeringCollegesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#040d1a] pt-32 text-center text-cyan-400">Loading listings...</div>}>
      <ListingPage defaultStream="Engineering" />
    </Suspense>
  );
}
