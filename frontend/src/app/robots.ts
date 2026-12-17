import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/colleges',
          '/engineering-colleges',
          '/management-colleges',
          '/boarding-schools',
          '/college/',
          '/boarding-school/',
          '/exams',
          '/scholarships',
          '/top-schools',
          '/compare',
          '/admissions',
          '/blogs',
          '/about',
          '/counselling',
          '/enquire',
          '/faq',
        ],
        disallow: ['/super-admin', '/owner', '/account', '/api/', '/search/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
