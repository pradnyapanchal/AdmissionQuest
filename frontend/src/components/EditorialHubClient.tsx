'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Calendar, Tag, Search, PlayCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicPageShell } from './PublicPageShell';

interface EditorialItem {
  id: number | string;
  title: string;
  slug?: string;
  content_type?: string;
  category?: string;
  excerpt?: string;
  summary?: string;
  content?: string;
  body?: string;
  cover_image?: string;
  video_url?: string;
  author_name?: string;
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
        if (edRes.status === 'fulfilled') {
          const d = Array.isArray(edRes.value.data) ? edRes.value.data : edRes.value.data?.results || [];
          list.push(...d);
        }
        if (blogRes.status === 'fulfilled') {
          const b = Array.isArray(blogRes.value.data) ? blogRes.value.data : blogRes.value.data?.results || [];
          b.forEach((x: EditorialItem) => {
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
    it.excerpt?.toLowerCase().includes(search.toLowerCase())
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
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <Link href="/blogs" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400">Blogs</Link>
          <Link href="/guides" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400">Guides</Link>
          <Link href="/news" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400">News</Link>
          <Link href="/videos" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400">Videos</Link>
          <Link href="/stories" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400">Stories</Link>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse p-6" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <BookOpen className="w-10 h-10 text-blue-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">Curated {title} Coming Soon</h3>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            Our editorial team publishes Engineering, Management &amp; Boarding School {title.toLowerCase()} directly from the AdmissionQuest Editorial CMS.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/colleges" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">Explore Colleges</Link>
            <Link href="/boarding-schools" className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold">Explore Boarding Schools</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <article key={item.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
              {item.cover_image ? (
                <img src={item.cover_image} alt={item.title} className="w-full h-44 object-cover" />
              ) : (
                <div className="w-full h-36 bg-gradient-to-br from-[#0B1C3D] to-[#1D4ED8] flex items-center justify-center text-white/80">
                  {contentType === 'video' ? <PlayCircle className="w-10 h-10" /> : <BookOpen className="w-9 h-9" />}
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                  {item.category && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">
                      <Tag className="w-3 h-3" /> {item.category}
                    </span>
                  )}
                  {item.created_at && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <h2 className="font-bold text-slate-900 text-lg leading-snug">{item.title}</h2>
                <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">
                  {item.excerpt || item.summary || item.content || item.body || 'Read detailed insights on admissions, fees, cutoffs, and campus life.'}
                </p>
                {item.video_url && (
                  <a
                    href={item.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline"
                  >
                    <PlayCircle className="w-4 h-4" /> Watch Video
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </PublicPageShell>
  );
}
