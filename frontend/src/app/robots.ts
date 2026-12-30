import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const publicAllow = [
    '/',
    '/colleges',
    '/engineering-colleges',
    '/management-colleges',
    '/boarding-schools',
    '/engineering-college/',
    '/management-college/',
    '/boarding-school/',
    '/affiliated/',
    '/exams',
    '/scholarships',
    '/top-schools',
    '/compare',
    '/admissions',
    '/blogs',
    '/guides',
    '/stories',
    '/videos',
    '/careers',
    '/about',
    '/counselling',
    '/enquire',
    '/faq',
    '/refund',
    '/institution/register',
    '/list-your-school',
    '/llms.txt',
  ];

  const privateDisallow = ['/super-admin', '/owner', '/account', '/api/', '/search/'];

  return {
    rules: [
      {
        userAgent: '*',
        allow: publicAllow,
        disallow: privateDisallow,
      },
      {
        userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended'],
        allow: publicAllow,
        disallow: privateDisallow,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
