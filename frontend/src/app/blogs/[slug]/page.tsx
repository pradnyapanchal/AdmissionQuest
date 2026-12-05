'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Calendar, Clock, Tag, User, ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicPageShell } from '@/components/PublicPageShell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';

export default function BlogDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || '');
  const [blog, setBlog] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .get(`/sections/blogs/${encodeURIComponent(slug)}/`)
      .then((res) => setBlog(res.data))
      .catch(() => setBlog(null))
      .finally(() => setLoading(false));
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

  return (
    <PublicPageShell title={blog.title} subtitle={blog.snippet} badge={blog.category || 'AdmissionQuest Blog'}>
      <article className="max-w-4xl mx-auto bg-[#08193d] border border-blue-400/25 rounded-3xl overflow-hidden shadow-2xl">
        {(blog.image || blog.image_url) && (
          <img
            src={blog.image || blog.image_url}
            alt={blog.title}
            className="w-full max-h-[420px] object-cover border-b border-blue-400/20"
          />
        )}
        <div className="p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 border-b border-blue-400/20 pb-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 text-[#7db4ff] font-semibold">
              <Tag className="w-3.5 h-3.5" /> {blog.category || 'Admissions'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-cyan-300" /> {blog.author || 'AdmissionQuest Editorial Team'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-300" /> {blog.read_time || '4 min read'}
            </span>
            {blog.published_at && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-cyan-300" /> {new Date(blog.published_at).toLocaleDateString()}
              </span>
            )}
          </div>

          <div
            className="prose prose-invert max-w-none prose-headings:text-white prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl prose-p:text-slate-200 prose-p:leading-relaxed prose-a:text-[#7db4ff] prose-img:rounded-2xl"
            dangerouslySetInnerHTML={{ __html: blog.content || `<p>${blog.snippet || ''}</p>` }}
          />

          <div className="pt-6 border-t border-blue-400/20 flex items-center justify-between">
            <Link href="/blogs" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7db4ff] hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" /> All Blogs
            </Link>
            <Link href="/counselling" className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold">
              Talk to a Free Counsellor &rarr;
            </Link>
          </div>
        </div>
      </article>
    </PublicPageShell>
  );
}
