import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const isStaging = SITE_URL.includes('191.215.52.117') || SITE_URL.includes('localhost');

  if (isStaging) {
    return {
      rules: [
        {
          userAgent: '*',
          disallow: '/',
        },
      ],
    };
  }

  const publicAllow = [
    '/',
    '/colleges',
    '/engineering-colleges',
    '/management-colleges',
    '/boarding-schools',
    '/college/',
    '/boarding-school/',
    '/affiliated/',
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
