'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Calendar, Clock, Tag, User, ArrowLeft, ExternalLink } from 'lucide-react';
import { api, normalizeMediaUrl } from '@/lib/api';
import { PublicPageShell } from '@/components/PublicPageShell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';

export default function BlogDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || '');
  const [blog, setBlog] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    api
      .get(`/sections/blogs/${encodeURIComponent(slug)}/`)
      .then((res) => {
        if (active) setBlog(res.data);
      })
      .catch(async () => {
        try {
          const edRes = await api.get(`/sections/editorial-content/?slug=${encodeURIComponent(slug)}`);
          const rows = Array.isArray(edRes.data) ? edRes.data : edRes.data?.results || [];
          const match = rows.find((r: any) => r.slug === slug) || rows[0] || null;
          if (active) {
            setBlog(
              match
                ? {
                    ...match,
                    snippet: match.summary || match.snippet || '',
                    content: match.body || match.content || `<p>${match.summary || ''}</p>`,
                  }
                : null
            );
          }
        } catch {
          if (active) setBlog(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <PortalLoadingLogo label="Loading Blog Article..." />;
  }

  if (!blog) {
    return (
      <PublicPageShell title="Article Not Found" subtitle="This blog may be scheduled for a future date or moved." badge="Blogs">
        <div className="bg-[#08193d] border border-blue-400/25 rounded-2xl p-8 text-center space-y-4">
          <p className="text-slate-300 text-sm">We could not find a published article for &ldquo;{slug}&rdquo;.</p>
          <Link href="/blogs" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to All Blogs
          </Link>
        </div>
      </PublicPageShell>
    );
  }

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: blog.title,
    description: blog.snippet || blog.title,
    image: blog.image || blog.image_url || 'https://www.admissionquest.com/logo.png',
    datePublished: blog.published_at || blog.created_at || undefined,
    dateModified: blog.updated_at || blog.published_at || blog.created_at || undefined,
    author: {
      '@type': 'Person',
      name: blog.author || 'AdmissionQuest Editorial Team',
    },
    publisher: {
      '@type': 'Organization',
      name: 'AdmissionQuest',
      logo: { '@type': 'ImageObject', url: 'https://www.admissionquest.com/logo.png' },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://www.admissionquest.com/blogs/${slug}`,
    },
  };

  return (
    <PublicPageShell title={blog.title} subtitle={blog.snippet} badge={blog.category || 'AdmissionQuest Blog'}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <article className="w-full bg-white border border-[#bfdbfe] rounded-2xl overflow-hidden shadow-sm">
        {(blog.banner_url || blog.image || blog.image_url) && (
          <img
            src={normalizeMediaUrl(blog.banner_url || blog.image || blog.image_url) || (blog.banner_url || blog.image || blog.image_url)}
            alt={blog.title}
            className="w-full max-h-[420px] object-cover border-b border-[#dbeafe]"
          />
        )}
        <div className="p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#475569] border-b border-[#e2e8f0] pb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] font-bold">
              <Tag className="w-3.5 h-3.5" /> {blog.category || 'Admissions'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0b1e4d]">
              <User className="w-3.5 h-3.5 text-[#1d4ed8]" /> {blog.author || 'AdmissionQuest Editorial Team'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#0d9488]" /> {blog.read_time || '4 min read'}
            </span>
            {blog.published_at && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#1d4ed8]" /> {new Date(blog.published_at).toLocaleDateString()}
              </span>
            )}
          </div>

          <style>{`
            .aq-article-body { color: #1e293b; font-size: 16.5px; line-height: 1.8; }
            .aq-article-body h1, .aq-article-body h2, .aq-article-body h3, .aq-article-body h4 { color: #0b1e4d; font-weight: 800; margin-top: 1.5rem; margin-bottom: 0.75rem; line-height: 1.3; }
            .aq-article-body h2 { font-size: 1.45rem; }
            .aq-article-body h3 { font-size: 1.2rem; }
            .aq-article-body p { color: #334155; margin-bottom: 1rem; }
            .aq-article-body ul, .aq-article-body ol { color: #334155; padding-left: 1.5rem; margin-bottom: 1rem; }
            .aq-article-body li { margin-bottom: 0.45rem; }
            .aq-article-body a { color: #1d4ed8; font-weight: 600; text-decoration: underline; }
            .aq-article-body strong { color: #0b1e4d; }
            .aq-article-body .post-banner { width: 100%; max-height: 360px; object-fit: cover; border-radius: 16px; margin: 16px 0; }
            .aq-article-body .post-gallery { display: grid; gap: 14px; margin: 16px 0; }
            .aq-article-body .post-gallery.cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .aq-article-body .post-gallery.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
            .aq-article-body .post-gallery img { width: 100%; height: 220px; object-fit: cover; border-radius: 14px; margin: 0; }
            @media (max-width: 640px) { .aq-article-body .post-gallery.cols-2, .aq-article-body .post-gallery.cols-3 { grid-template-columns: 1fr; } }
          `}</style>
          <div
            className="aq-article-body max-w-none"
            dangerouslySetInnerHTML={{ __html: blog.content || `<p>${blog.snippet || ''}</p>` }}
          />

          {(() => {
            const rawTags = Array.isArray(blog.tags)
              ? blog.tags
              : typeof blog.tags === 'string'
                ? blog.tags.split(',').map((t: string) => t.trim())
                : [];
            const tags = rawTags.filter(Boolean);
            const relatedSlugs: string[] = Array.isArray(blog.related_slugs) ? blog.related_slugs.filter(Boolean) : [];
            const internalLinks: Array<{ label?: string; url?: string }> = Array.isArray(blog.internal_links)
              ? blog.internal_links.filter((l: any) => l && (l.url || l.href))
              : [];
            const externalLinks: Array<{ label?: string; url?: string }> = Array.isArray(blog.external_links)
              ? blog.external_links.filter((l: any) => l && (l.url || l.href))
              : [];
            if (!tags.length && !relatedSlugs.length && !internalLinks.length && !externalLinks.length) return null;
            return (
              <div className="pt-5 border-t border-[#e2e8f0] space-y-4">
                {tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#4d6288]">Tags:</span>
                    {tags.map((t: string) => (
                      <Link
                        key={t}
                        href={`/blogs?search=${encodeURIComponent(t)}`}
                        className="px-2.5 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-xs font-semibold no-underline hover:bg-[#dbeafe]"
                      >
                        #{t}
                      </Link>
                    ))}
                  </div>
                )}
                {(internalLinks.length > 0 || relatedSlugs.length > 0 || externalLinks.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#f8fbff] border border-[#dbeafe] rounded-xl p-4">
                    {(internalLinks.length > 0 || relatedSlugs.length > 0) && (
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#0b1e4d] mb-2">Related Reading on AdmissionQuest</div>
                        <ul className="space-y-1.5 text-xs">
                          {internalLinks.map((lnk: any, i: number) => (
                            <li key={`il-${i}`}>
                              <Link href={lnk.url || lnk.href || '/blogs'} className="text-[#1d4ed8] font-semibold hover:underline">
                                {lnk.label || lnk.title || lnk.url}
                              </Link>
                            </li>
                          ))}
                          {relatedSlugs.map((rs: string) => (
                            <li key={`rs-${rs}`}>
                              <Link href={`/blogs/${encodeURIComponent(rs)}`} className="text-[#1d4ed8] font-semibold hover:underline">
                                {rs.replace(/-/g, ' ')}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {externalLinks.length > 0 && (
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#0b1e4d] mb-2">Official References</div>
                        <ul className="space-y-1.5 text-xs">
                          {externalLinks.map((lnk: any, i: number) => (
                            <li key={`el-${i}`}>
                              <a
                                href={lnk.url || lnk.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#0d9488] font-semibold hover:underline"
                              >
                                <span>{lnk.label || lnk.title || lnk.url}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="pt-6 border-t border-[#e2e8f0] flex flex-wrap items-center justify-between gap-3">
            <Link href="/blogs" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1d4ed8] hover:underline no-underline">
              <ArrowLeft className="w-4 h-4" /> All Blogs
            </Link>
            <Link href="/counselling" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#0b1e4d] text-white text-sm font-bold shadow-sm no-underline hover:brightness-110">
              Talk to a Free Counsellor &rarr;
            </Link>
          </div>
        </div>
      </article>
    </PublicPageShell>
  );
}
