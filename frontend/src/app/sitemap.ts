import type { MetadataRoute } from 'next';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import { API_ORIGIN, SITE_URL } from '@/lib/seo';
import seoPages867 from '@/data/seo_pages_867.json';
import redirects301 from '@/data/redirects_301.json';

export const revalidate = 1800;

const EXCLUDED_EXACT = new Set<string>([
  'about-us',
  'privacy-policy',
  'terms-and-conditions',
  'contact-us',
]);

for (const rule of redirects301 as Array<{ old_path?: string }>) {
  const cleaned = String(rule.old_path || '').split('?')[0].replace(/^\/+|\/+$/g, '').toLowerCase();
  if (cleaned) EXCLUDED_EXACT.add(cleaned);
}

function isExcludedSlug(slug: string): boolean {
  const s = slug.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!s) return true;
  if (EXCLUDED_EXACT.has(s)) return true;
  if (
    s.startsWith('search/search_result_list') ||
    s.startsWith('search/') ||
    s.startsWith('affilated/') ||
    s.startsWith('explore/')
  ) {
    return true;
  }
  return false;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const seenUrls = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  const pushEntry = (
    path: string,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: number,
    lastModified: Date = now
  ) => {
    const normalized = path === '/' ? '/' : `/${path.replace(/^\/+/, '')}`;
    const fullUrl = `${SITE_URL}${normalized}`;
    if (seenUrls.has(fullUrl)) return;
    seenUrls.add(fullUrl);
    entries.push({ url: fullUrl, lastModified, changeFrequency, priority });
  };

  // Core static & directory routes
  pushEntry('/', 'daily', 1.0);
  pushEntry('/colleges', 'daily', 0.9);
  pushEntry('/engineering-colleges', 'daily', 0.9);
  pushEntry('/management-colleges', 'daily', 0.9);
  pushEntry('/boarding-schools', 'daily', 0.9);
  pushEntry('/exams', 'weekly', 0.85);
  pushEntry('/scholarships', 'weekly', 0.85);
  pushEntry('/top-schools', 'weekly', 0.85);
  pushEntry('/compare', 'weekly', 0.75);
  pushEntry('/admissions', 'weekly', 0.8);
  pushEntry('/blogs', 'weekly', 0.8);
  pushEntry('/guides', 'weekly', 0.75);
  pushEntry('/stories', 'weekly', 0.75);
  pushEntry('/videos', 'weekly', 0.7);
  pushEntry('/careers', 'monthly', 0.65);
  pushEntry('/about', 'monthly', 0.7);
  pushEntry('/counselling', 'monthly', 0.75);
  pushEntry('/enquire', 'monthly', 0.7);
  pushEntry('/faq', 'monthly', 0.65);
  pushEntry('/institution/register', 'monthly', 0.7);
  pushEntry('/list-your-school', 'monthly', 0.7);
  pushEntry('/privacy', 'yearly', 0.4);
  pushEntry('/terms', 'yearly', 0.4);
  pushEntry('/refund', 'yearly', 0.4);

  // Seed all 867 bundled state & city SEO landing pages
  for (const p of seoPages867 as Array<{ url_path?: string; page_key?: string }>) {
    const slug = String(p.url_path || p.page_key || '').replace(/^\/+|\/+$/g, '');
    if (!slug || isExcludedSlug(slug)) continue;
    pushEntry(`/${slug}`, 'weekly', 0.85, now);
  }

  // Merge live SEO pages, institution profiles, curated top-lists, and blogs from Django API
  try {
    const res = await fetch(`${API_ORIGIN}/api/sections/sitemap-urls/`, { next: { revalidate: 1800, tags: ['sitemap'] } });
    if (res.ok) {
      const data = await res.json();
      for (const p of data.seo_pages || []) {
        const slug = String(p.url_path || p.page_key || '').replace(/^\/+|\/+$/g, '');
        if (!slug || isExcludedSlug(slug)) continue;
        pushEntry(`/${slug}`, 'weekly', 0.85, p.updated_at ? new Date(p.updated_at) : now);
      }
      for (const c of data.colleges || []) {
        if (c.slug) {
          const lm = c.updated_at ? new Date(c.updated_at) : now;
          const secs = Array.isArray(c.sections) ? c.sections.map((s: any) => String(s).toLowerCase()) : [];
          pushEntry(getInstitutionProfilePath({ kind: 'college', sections: c.sections, slug: c.slug }), 'weekly', 0.8, lm);
          if (secs.some((s: string) => s.includes('eng')) && secs.some((s: string) => s.includes('manage'))) {
            pushEntry(`/management-college/${c.slug}`, 'weekly', 0.8, lm);
          }
        }
      }
      for (const s of data.boarding_schools || []) {
        if (s.slug) {
          pushEntry(`/boarding-school/${s.slug}`, 'weekly', 0.8, s.updated_at ? new Date(s.updated_at) : now);
        }
      }
      for (const b of data.blogs || []) {
        if (b.slug) {
          pushEntry(`/blogs/${b.slug}`, 'weekly', 0.75, b.updated_at ? new Date(b.updated_at) : now);
        }
      }
      for (const tl of data.top_lists || []) {
        if (tl.slug) {
          pushEntry(`/top-schools/${tl.slug}`, 'weekly', 0.8, tl.updated_at ? new Date(tl.updated_at) : now);
        }
      }
    }
  } catch {
    // Fallback to bundled 867 SEO URLs + static URLs if API is unreachable during build
  }

  return entries;
}
