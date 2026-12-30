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
        <link rel="preload" as="image" href="/hero/girl-mobile.webp" media="(max-width: 960px)" fetchPriority="high" />
        <link rel="preload" as="image" href="/hero/girl-fg.webp" media="(min-width: 961px)" fetchPriority="high" />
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
        <style>{`html.aq-restoring-scroll,html.aq-restoring-scroll body{scroll-behavior:auto!important;}html.aq-restoring-scroll #main-content,html.aq-restoring-scroll main,html.aq-restoring-scroll footer,html.aq-restoring-scroll .jt,html.aq-restoring-scroll [data-aq-loading]{opacity:0!important;}`}</style>
      </head>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=location.pathname||'/';if(p==='/'){document.body.classList.add('aq-home-light');}else if(p.indexOf('/colleges')===0||p.indexOf('/boarding-schools')===0||p.indexOf('/top-schools')===0||p.indexOf('/mba-colleges')===0||p.indexOf('/engineering-colleges')===0||p.indexOf('/management-colleges')===0||p.indexOf('-colleges')!==-1||p.indexOf('-boarding-schools')!==-1||p.indexOf('-in-')!==-1){document.body.classList.add('aq-listing-light');}if('scrollRestoration' in window.history){window.history.scrollRestoration='manual';}var key='aq_scroll_'+p+(location.search||'');var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];var isReloadOrBack=!nav||nav.type==='reload'||nav.type==='back_forward';var raw=sessionStorage.getItem(key);var hasSaved=false;if(raw){try{var st=raw.charAt(0)==='{'?JSON.parse(raw):{y:Number(raw)};hasSaved=Boolean(st&&((st.y>20)||st.secId));}catch(e){}}var hasHash=Boolean(location.hash&&location.hash.length>1);if((isReloadOrBack&&hasSaved)||(!hasSaved&&hasHash)){document.documentElement.classList.add('aq-restoring-scroll');setTimeout(function(){document.documentElement.classList.remove('aq-restoring-scroll');},1800);}}catch(e){}})();`,
          }}
        />
        <DynamicFavicon />
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var r=document.documentElement;var done=false;try{if(!r.classList.contains('aq-restoring-scroll'))return;if(document.querySelector('[data-aq-loading]'))return;var key='aq_scroll_'+(location.pathname||'/')+(location.search||'');var raw=sessionStorage.getItem(key);var targetY=-1;if(raw){var st=raw.charAt(0)==='{'?JSON.parse(raw):{y:Number(raw)};if(st&&st.secId){var el=document.getElementById(st.secId);if(el&&el.getBoundingClientRect().height>=24){targetY=Math.max(0,Math.round(el.getBoundingClientRect().top+window.scrollY-128+(st.secOffset||0)));}}if(targetY<0&&st&&st.y>0)targetY=Math.round(st.y);}else if(location.hash&&location.hash.length>1){var id=location.hash.slice(1);var el2=id==='paths'?(document.getElementById('p-b')||document.getElementById('paths')):(id==='faq'?(document.getElementById('about')||document.getElementById('faq')):document.getElementById(id));if(el2){var nv=document.getElementById('nv'),jt=document.querySelector('.jt');var bars=Math.round((nv?nv.getBoundingClientRect().height:60)+(jt?jt.getBoundingClientRect().height:46));var top2=Math.round(el2.getBoundingClientRect().top+window.scrollY);targetY=id==='why'?Math.max(0,top2+Math.round((el2.offsetHeight-window.innerHeight)*0.78)):(id==='journey'?top2+2:Math.max(0,top2-bars));}}var maxS=Math.max(0,r.scrollHeight-window.innerHeight);if(targetY>=0&&maxS>=targetY-60){window.__aqRestoredReloadScroll=true;window.__aqPreRestoredY=targetY;var prev=r.style.scrollBehavior;r.style.scrollBehavior='auto';window.scrollTo(0,Math.min(targetY,maxS));r.style.scrollBehavior=prev;var vh=window.innerHeight+220;var nodes=document.querySelectorAll('.rv:not(.in),.rl:not(.in),.rr:not(.in),.rz:not(.in)');for(var i=0;i<nodes.length;i++){if(nodes[i].getBoundingClientRect().top<vh)nodes[i].classList.add('in');}if(location.hash==='#why'){var zc=document.getElementById('zc'),zbg=document.getElementById('zbg');if(zc)zc.style.opacity='1';if(zbg)zbg.style.clipPath='inset(0% 0% round 0px)';}done=true;}}catch(e){done=true;}finally{if(done)r.classList.remove('aq-restoring-scroll');}})();`,
          }}
        />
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
