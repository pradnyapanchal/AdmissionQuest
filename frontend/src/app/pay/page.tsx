'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getStoredUser } from '@/lib/api';

export default function PayRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const u = getStoredUser();
    const role = String(u?.role || '').toLowerCase();
    if (u?.is_superuser || u?.is_staff || role === 'admin') {
      router.replace('/super-admin?tab=plans-billing');
    } else if (role === 'owner' || u?.owner_id) {
      router.replace('/owner/billing');
    } else {
      router.replace('/');
    }
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
      Redirecting to billing panel&hellip;
    </div>
  );
}
