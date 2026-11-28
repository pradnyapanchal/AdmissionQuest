'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import { Footer } from '@/components/Footer';
import CompareDrawer from '@/components/CompareDrawer';
import ThreeCanvas from '@/components/ThreeCanvas';
import { AuthProvider } from '@/context/AuthContext';

export default function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isAdmin = pathname?.startsWith('/admin');

  if (isAdmin) {
    return (
      <AuthProvider>
        {children}
      </AuthProvider>
    );
  }

  if (isHome) {
    return (
      <AuthProvider>
        {children}
        <CompareDrawer />
      </AuthProvider>
    );
  }

  return (
    <AuthProvider>
      <ThreeCanvas />
      <Header />
      <main className="min-h-screen" style={{ position: 'relative', zIndex: 10 }}>
        {children}
      </main>
      <CompareDrawer />
      <Footer />
    </AuthProvider>
  );
}
