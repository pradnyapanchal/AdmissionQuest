import type { Metadata } from 'next';
import './globals.css';
import { LayoutClient } from '@/components/LayoutClient';

export const metadata: Metadata = {
  title: 'AdmissionQuest - Premier Higher Education & Admissions Portal',
  description: 'Explore engineering and management institutions, verified cutoffs, fee structures, faculty, and placements in India.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#040d1a] text-slate-100 font-sans antialiased">
        <LayoutClient>{children}</LayoutClient>
      </body>
    </html>
  );
}
