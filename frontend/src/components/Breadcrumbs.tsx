import React from 'react';
import Link from 'next/link';
import { SITE_URL } from '@/lib/seo';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export const Breadcrumbs: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      ...(item.href ? { item: `${SITE_URL}${item.href}` } : {}),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[#9db0ca]">
        {items.map((item, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-[#35d0c0] transition">
                {item.label}
              </Link>
            ) : (
              <span className="text-[#e8f0fb] font-medium">{item.label}</span>
            )}
          </React.Fragment>
        ))}
      </nav>
    </>
  );
};
