'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Calendar, Tag, Search, PlayCircle, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicPageShell } from './PublicPageShell';
import { PortalLoadingLogo } from './PortalLoadingLogo';

interface EditorialItem {
  id: number | string;
  title: string;
  slug?: string;
  content_type?: string;
  category?: string;
  excerpt?: string;
  snippet?: string;
  summary?: string;
  content?: string;
  body?: string;
  cover_image?: string;
  image?: string;
  image_url?: string;
  video_url?: string;
  author?: string;
  author_name?: string;
  published_at?: string;
  created_at?: string;
}

interface EditorialHubClientProps {
  title: string;
  subtitle: string;
  badge: string;
  contentType: 'blog' | 'guide' | 'news' | 'video' | 'story';
}

export function EditorialHubClient({ title, subtitle, badge, contentType }: EditorialHubClientProps) {
  const [items, setItems] = useState<EditorialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [edRes, blogRes] = await Promise.allSettled([
          api.get(`/sections/editorial-content/?content_type=${contentType}`),
          contentType === 'blog' ? api.get('/sections/blogs/') : Promise.resolve({ data: [] }),
        ]);
        const list: EditorialItem[] = [];
        if (blogRes.status === 'fulfilled') {
          const b = Array.isArray(blogRes.value.data) ? blogRes.value.data : blogRes.value.data?.results || [];
          list.push(...b);
        }
        if (edRes.status === 'fulfilled') {
          const d = Array.isArray(edRes.value.data) ? edRes.value.data : edRes.value.data?.results || [];
          d.forEach((x: EditorialItem) => {
            if (!list.some((it) => it.title === x.title)) list.push(x);
          });
        }
        if (active) setItems(list);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [contentType]);

  const filtered = items.filter((it) =>
    !search.trim() ||
    it.title?.toLowerCase().includes(search.toLowerCase()) ||
    it.category?.toLowerCase().includes(search.toLowerCase()) ||
    (it.snippet || it.excerpt || '')?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PublicPageShell title={title} subtitle={subtitle} badge={badge}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}...`}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blue-400/25 bg-[#08193d] text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#7db4ff]"
          />
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <Link href="/blogs" className="px-3 py-1.5 rounded-lg bg-[#08193d] border border-blue-400/30 text-slate-200 hover:border-[#7db4ff]">Blogs</Link>
          <Link href="/guides" className="px-3 py-1.5 rounded-lg bg-[#08193d] border border-blue-400/30 text-slate-200 hover:border-[#7db4ff]">Guides</Link>
          <Link href="/news" className="px-3 py-1.5 rounded-lg bg-[#08193d] border border-blue-400/30 text-slate-200 hover:border-[#7db4ff]">News</Link>
          <Link href="/videos" className="px-3 py-1.5 rounded-lg bg-[#08193d] border border-blue-400/30 text-slate-200 hover:border-[#7db4ff]">Videos</Link>
          <Link href="/stories" className="px-3 py-1.5 rounded-lg bg-[#08193d] border border-blue-400/30 text-slate-200 hover:border-[#7db4ff]">Stories</Link>
        </div>
      </div>

      {loading ? (
        <PortalLoadingLogo inline label={`Loading ${title}...`} />
      ) : filtered.length === 0 ? (
        <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-10 text-center">
          <BookOpen className="w-10 h-10 text-[#7db4ff] mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">Published {title} Appear Here Automatically</h3>
          <p className="text-sm text-slate-300 mt-1 max-w-md mx-auto">
            Add or schedule Engineering, Management &amp; Boarding School {title.toLowerCase()} from the AdmissionQuest Super Admin Panel.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/colleges" className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-sm font-semibold">Explore Colleges</Link>
            <Link href="/boarding-schools" className="px-4 py-2 rounded-xl border border-blue-400/35 text-slate-200 text-sm font-semibold">Explore Boarding Schools</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const imgSrc = item.cover_image || item.image || item.image_url;
            const href = item.slug ? `/blogs/${item.slug}` : '/blogs';
            return (
              <article key={item.id} className="bg-[#08193d] rounded-2xl border border-blue-400/25 overflow-hidden shadow-lg hover:border-[#7db4ff]/60 transition-all flex flex-col">
                {imgSrc ? (
                  <img src={imgSrc} alt={item.title} className="w-full h-44 object-cover" />
                ) : (
                  <div className="w-full h-36 bg-gradient-to-br from-[#0B1C3D] to-[#1D4ED8] flex items-center justify-center text-white/80">
                    {contentType === 'video' ? <PlayCircle className="w-10 h-10" /> : <BookOpen className="w-9 h-9" />}
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-slate-300 mb-2">
                    {item.category && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/20 text-[#7db4ff] font-semibold">
                        <Tag className="w-3 h-3" /> {item.category}
                      </span>
                    )}
                    {(item.published_at || item.created_at) && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {new Date(item.published_at || item.created_at || '').toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <h2 className="font-bold text-white text-lg leading-snug">{item.title}</h2>
                  <p className="text-sm text-slate-300 mt-2 line-clamp-3 flex-1">
                    {item.snippet || item.excerpt || item.summary || 'Read detailed insights on admissions, fees, cutoffs, and campus life.'}
                  </p>
                  <div className="mt-4 pt-3 border-t border-blue-400/15 flex items-center justify-between">
                    <Link href={href} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7db4ff] hover:underline">
                      Read Full Article <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {item.video_url && (
                      <a href={item.video_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:underline">
                        <PlayCircle className="w-3.5 h-3.5" /> Watch
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PublicPageShell>
  );
}
