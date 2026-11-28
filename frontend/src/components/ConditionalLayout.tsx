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
  const isProfile = pathname?.startsWith('/institution') || pathname?.startsWith('/college');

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

  // Profile page: newest profile page, NOT 3D designs
  if (isProfile) {
    return (
      <AuthProvider>
        <Header />
        <main className="min-h-screen pt-[60px]" style={{ position: 'relative', zIndex: 10 }}>
          {children}
        </main>
        <CompareDrawer />
        <Footer />
      </AuthProvider>
    );
  }

  // Listing page: renders with the 4K cyber technology wallpaper
  return (
    <AuthProvider>
      <ThreeCanvas />
      <Header />
      <main className="min-h-screen pt-[60px]" style={{ position: 'relative', zIndex: 10 }}>
        {children}
      </main>
      <CompareDrawer />
      <Footer />
    </AuthProvider>
  );
}
