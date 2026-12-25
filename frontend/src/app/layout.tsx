import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { Suspense } from 'react';
import WebVitalsReporter from '@/components/WebVitalsReporter';
import DynamicFavicon from '@/components/DynamicFavicon';
import GlobalScrollAndTop from '@/components/GlobalScrollAndTop';

export const metadata: Metadata = {
  title: 'Find Top Boarding Schools & Colleges in India | AdmissionQuest.com',
  description:
    'Simplify your search with AdmissionQuest.com. Explore top boarding schools, engineering colleges, and management institutes in India. View fees, and academic details, and apply online with ease. Find the perfect educational institution today! Updated 15 September 2026',
  keywords:
    'AdmissionQuest.com, Admission Quest, boarding schools India, engineering colleges India, management colleges India, admissions India, online application India, best colleges India',
  icons: {
    icon: '/logo.webp?v=2',
    shortcut: '/logo.webp?v=2',
    apple: '/logo.png?v=2',
  },
  robots:
    process.env.NEXT_PUBLIC_SITE_URL?.includes('191.215.52.117') || process.env.NEXT_PUBLIC_STAGING === 'true'
      ? { index: false, follow: false }
      : { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <meta name="theme-color" content="#040d1a" />
        <link rel="preload" as="image" href="/hero/girl-mobile.webp" media="(max-width: 767px)" fetchPriority="high" />
        <link rel="preload" as="image" href="/hero/girl-fg.webp" media="(min-width: 768px)" fetchPriority="high" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          id="aq-gfonts"
          href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Fraunces:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Source+Serif+4:wght@400;600;700&display=swap"
          rel="stylesheet"
          media="print"
        />
        <link rel="icon" type="image/webp" href="/logo.webp?v=2" />
        <link rel="shortcut icon" href="/logo.webp?v=2" />
        <link rel="apple-touch-icon" href="/logo.png?v=2" />
        <link rel="ard" type="application/json" href="/.well-known/ard.json" />
        <link rel="ai-catalog" type="application/json" href="/.well-known/ai-catalog.json" />
      </head>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=location.pathname||'/';if(p==='/'){document.body.classList.add('aq-home-light');}else if(p.indexOf('/colleges')===0||p.indexOf('/boarding-schools')===0||p.indexOf('/top-schools')===0||p.indexOf('/mba-colleges')===0||p.indexOf('/engineering-colleges')===0||p.indexOf('/management-colleges')===0||p.indexOf('-colleges')!==-1||p.indexOf('-boarding-schools')!==-1||p.indexOf('-in-')!==-1){document.body.classList.add('aq-listing-light');}}catch(e){}})();`,
          }}
        />
        <DynamicFavicon />
        {children}
        <Suspense fallback={null}>
          <GlobalScrollAndTop />
        </Suspense>
        <WebVitalsReporter />
        <Script id="aq-gfonts-activate" strategy="afterInteractive">
          {`(function(){var l=document.getElementById('aq-gfonts');if(l)l.media='all';})();`}
        </Script>
      </body>
    </html>
  );
}
