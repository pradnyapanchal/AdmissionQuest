import { Suspense } from 'react';
import { ListingPage } from '@/views/ListingPage';

export const metadata = {
  title: 'Top Management Colleges in India (2027–28) | AdmissionQuest',
  description: 'Explore top MBA, PGDM, and Executive Management colleges in India.',
};

export default function ManagementCollegesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#040d1a] pt-32 text-center text-cyan-400">Loading listings...</div>}>
      <ListingPage defaultStream="Management" />
    </Suspense>
  );
}
