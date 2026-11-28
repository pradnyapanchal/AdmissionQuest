import { Suspense } from 'react';
import { ListingPage } from '@/views/ListingPage';

export default function ManagementCollegesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#040d1a] flex items-center justify-center text-cyan-400">Loading Management Directory...</div>}>
      <ListingPage defaultStream="Management" />
    </Suspense>
  );
}
