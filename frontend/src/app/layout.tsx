import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { CompareProvider } from '@/context/CompareContext';
import ConditionalLayout from '@/components/ConditionalLayout';

export const metadata: Metadata = {
  title: 'AdmissionQuest – Choose the campus that shapes your future',
  description: 'India’s transparent educational discovery portal. Compare verified Boarding Schools, Engineering Colleges, and Management Institutions with real fees, cutoffs, and placements.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,500;1,9..144,600&family=Inter:wght@300;400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600;8..60,700&display=swap"
          rel="stylesheet"
        />
        <Script src="/three.min.js" strategy="beforeInteractive" />
      </head>
      <body className="antialiased selection:bg-amber selection:text-navy">
        <CompareProvider>
          <ConditionalLayout>
            {children}
          </ConditionalLayout>
        </CompareProvider>
      </body>
    </html>
  );
}
