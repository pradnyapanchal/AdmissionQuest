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
        const fav = res.data?.site_config?.favicon_url || res.data?.content?.course_images?._site_config?.favicon_url;
        if (fav) applyFavicon(fav);
      })
      .catch(() => {});
  }, [faviconUrl]);

  return null;
}
