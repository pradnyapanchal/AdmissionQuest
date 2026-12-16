import type { MetadataRoute } from 'next';
import { API_ORIGIN, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/colleges`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/colleges?section=management`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/colleges?section=engineering`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/boarding-schools`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
  ];

  try {
    const res = await fetch(`${API_ORIGIN}/api/sections/sitemap-urls/`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      for (const p of data.seo_pages || []) {
        const slug = String(p.url_path || p.page_key || '').replace(/^\/+|\/+$/g, '');
        if (slug) {
          entries.push({
            url: `${SITE_URL}/${slug}`,
            lastModified: p.updated_at ? new Date(p.updated_at) : now,
            changeFrequency: 'weekly',
            priority: 0.85,
          });
        }
      }
      for (const c of data.colleges || []) {
        if (c.slug) {
          entries.push({
            url: `${SITE_URL}/college/${c.slug}`,
            lastModified: c.updated_at ? new Date(c.updated_at) : now,
            changeFrequency: 'weekly',
            priority: 0.8,
          });
        }
      }
      for (const s of data.boarding_schools || []) {
        if (s.slug) {
          entries.push({
            url: `${SITE_URL}/boarding-school/${s.slug}`,
            lastModified: s.updated_at ? new Date(s.updated_at) : now,
            changeFrequency: 'weekly',
            priority: 0.8,
          });
        }
      }
    }
  } catch {
    // Fallback to static URLs if API is unreachable during build
  }

  return entries;
}
