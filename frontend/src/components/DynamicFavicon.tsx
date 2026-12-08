'use client';

import { useEffect } from 'react';
import { api } from '@/lib/api';

function applyFavicon(url: string) {
  if (!url || typeof document === 'undefined') return;
  let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = url;
  let shortcut = document.querySelector("link[rel='shortcut icon']") as HTMLLinkElement | null;
  if (!shortcut) {
    shortcut = document.createElement('link');
    shortcut.rel = 'shortcut icon';
    document.head.appendChild(shortcut);
  }
  shortcut.href = url;
}

export default function DynamicFavicon({ faviconUrl }: { faviconUrl?: string }) {
  useEffect(() => {
    if (faviconUrl) {
      applyFavicon(faviconUrl);
      return;
    }
    api('/colleges/homepage/')
      .then((res) => {
        const sc = res.data?.site_config || res.data?.content?.course_images?._site_config || {};
        if (sc.favicon_url) applyFavicon(sc.favicon_url);
        if (sc.theme && typeof document !== 'undefined') {
          const root = document.documentElement;
          const t = sc.theme;
          if (t.primary) root.style.setProperty('--aq-primary', t.primary);
          if (t.accent) root.style.setProperty('--aq-accent', t.accent);
          if (t.heroBg) root.style.setProperty('--aq-hero-bg', t.heroBg);
          if (t.headerBg) root.style.setProperty('--aq-header-bg', t.headerBg);
          if (t.headerText) root.style.setProperty('--aq-header-text', t.headerText);
          if (t.footerBg) root.style.setProperty('--aq-footer-bg', t.footerBg);
          if (t.footerText) root.style.setProperty('--aq-footer-text', t.footerText);
          if (t.btnRadius) root.style.setProperty('--aq-btn-radius', t.btnRadius);
          if (t.headingFont) root.style.setProperty('--aq-font-heading', t.headingFont);
          if (t.bodyFont) root.style.setProperty('--aq-font-body', t.bodyFont);
        }
      })
      .catch(() => {});
  }, [faviconUrl]);

  return null;
}
