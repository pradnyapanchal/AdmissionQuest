'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CompareDrawer from '@/components/CompareDrawer';
import ThreeCanvas from '@/components/ThreeCanvas';

export default function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === '/';

  if (isHome) {
    return (
      <>
        {children}
        <CompareDrawer />
      </>
    );
  }

  return (
    <>
      <ThreeCanvas />
      <Header />
      <main className="min-h-screen" style={{ position: 'relative', zIndex: 10 }}>
        {children}
      </main>
      <CompareDrawer />
      <Footer />
    </>
  );
}
