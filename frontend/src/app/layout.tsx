import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import WebVitalsReporter from '@/components/WebVitalsReporter';
import DynamicFavicon from '@/components/DynamicFavicon';

export const metadata: Metadata = {
  title: 'AdmissionQuest – Find the right school or college',
  description:
    'Compare verified fees, admission dates and rankings across management, engineering colleges and boarding schools in India.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <meta name="theme-color" content="#040d1a" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&family=Fraunces:wght@500;600;700&family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..600&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" type="image/png" href="/logo.png" />
      </head>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=location.pathname||'/';if(p==='/'){document.body.classList.add('aq-home-light');}else if(p.indexOf('/colleges')===0||p.indexOf('/boarding-schools')===0||p.indexOf('/top-schools')===0){document.body.classList.add('aq-listing-light');}}catch(e){}})();`,
          }}
        />
        <DynamicFavicon />
        {children}
        <WebVitalsReporter />
        <Script src="/three.min.js" strategy="beforeInteractive" />
        <Script src="/home-fx.js" strategy="afterInteractive" />
        <Script src="/aq-home-girl-fx.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
