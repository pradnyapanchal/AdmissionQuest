'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Calendar, Tag, Search, PlayCircle, ArrowRight } from 'lucide-react';
import { api, normalizeMediaUrl } from '@/lib/api';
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
  const [activeCat, setActiveCat] = useState('All');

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

  const categories = ['All', 'Engineering', 'Management', 'Boarding Schools', 'Admissions & Dates', 'Fees & Budgeting', 'Scholarships'];

  const filtered = items.filter((it) => {
    if (activeCat !== 'All' && !(it.category || '').toLowerCase().includes(activeCat.toLowerCase())) return false;
    if (!search.trim()) return true;
    return (
      it.title?.toLowerCase().includes(search.toLowerCase()) ||
      it.category?.toLowerCase().includes(search.toLowerCase()) ||
      (it.snippet || it.excerpt || '')?.toLowerCase().includes(search.toLowerCase())
    );
  });

  const featuredPost = filtered[0];
  const gridPosts = filtered.length > 1 ? filtered.slice(1) : [];

  return (
    <PublicPageShell title={title} subtitle={subtitle} badge={badge}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCat(c)}
              className={`px-3.5 py-1.5 rounded-full border transition cursor-pointer ${
                activeCat === c
                  ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white shadow-sm'
                  : 'bg-white border-blue-200 text-[#1e3a8a] hover:border-[#1d4ed8] hover:bg-[#eff6ff]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#4d6288] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}...`}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-blue-200 bg-white text-[#0e2140] placeholder-[#64748b] text-xs focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25 focus:border-[#1d4ed8]"
          />
        </div>
      </div>

      {loading ? (
        <PortalLoadingLogo inline label={`Loading ${title}...`} />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-blue-200 p-10 text-center shadow-sm">
          <BookOpen className="w-10 h-10 text-[#1d4ed8] mx-auto mb-3" />
          <h3 className="text-lg font-bold text-[#0e2140]">Published {title} Appear Here Automatically</h3>
          <p className="text-sm text-[#4d6288] mt-1 max-w-md mx-auto">
            Add or schedule Engineering, Management &amp; Boarding School {title.toLowerCase()} from the AdmissionQuest Super Admin Panel.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/colleges" className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#0d9488] text-white text-sm font-semibold">Explore Colleges</Link>
            <Link href="/boarding-schools" className="px-4 py-2 rounded-xl border border-blue-200 text-[#1e3a8a] text-sm font-semibold hover:bg-[#eff6ff]">Explore Boarding Schools</Link>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {featuredPost && (
            <article className="bg-[#f8fbff] rounded-3xl border border-blue-200/80 p-5 sm:p-8 shadow-[0_18px_40px_-24px_rgba(14,33,64,0.2)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 h-60 sm:h-72 rounded-2xl overflow-hidden bg-gradient-to-br from-[#e0ecff] to-[#dbeafe] border border-blue-200/60 flex items-center justify-center">
                {normalizeMediaUrl(featuredPost.cover_image || featuredPost.image || featuredPost.image_url) ? (
                  <img
                    src={normalizeMediaUrl(featuredPost.cover_image || featuredPost.image || featuredPost.image_url)}
                    alt={featuredPost.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.dataset.fallbackApplied) return;
                      img.dataset.fallbackApplied = '1';
                      img.src = '/images/eng-panel.jpg';
                    }}
                  />
                ) : (
                  <img
                    src="/images/eng-panel.jpg"
                    alt={featuredPost.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#4d6288] font-medium">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e0ecff] text-[#1d4ed8] font-bold uppercase tracking-wider text-[10.5px]">
                      Featured · {featuredPost.category || 'Editorial'}
                    </span>
                    {(featuredPost.published_at || featuredPost.created_at) && (
                      <span>{new Date(featuredPost.published_at || featuredPost.created_at || '').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    )}
                    {(featuredPost.author || featuredPost.author_name) && (
                      <span>· By {featuredPost.author || featuredPost.author_name}</span>
                    )}
                  </div>
                  <h2
                    className="text-2xl sm:text-3xl font-semibold text-[#1d4ed8] leading-snug"
                    style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
                  >
                    {featuredPost.title}
                  </h2>
                  <p className="text-sm text-[#36507a] leading-relaxed line-clamp-4">
                    {featuredPost.snippet || featuredPost.excerpt || featuredPost.summary || 'Explore comprehensive guides on admissions, fee structures, and top institutions.'}
                  </p>
                </div>
                <div>
                  <Link
                    href={featuredPost.slug ? `/blogs/${featuredPost.slug}` : '/blogs'}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e0ecff] text-[#1d4ed8] hover:bg-[#1d4ed8] hover:text-white text-xs font-bold transition"
                  >
                    Read more <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          )}

          {gridPosts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {gridPosts.map((item) => {
            const imgSrc = normalizeMediaUrl(item.cover_image || item.image || item.image_url);
            const href = item.slug ? `/blogs/${item.slug}` : '/blogs';
            return (
              <article key={item.id} className="bg-white rounded-2xl border border-blue-200/80 overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-[#1d4ed8]/45 transition-all flex flex-col">
                <div className="h-44 w-full bg-[#e8f1ff] overflow-hidden">
                  <img
                    src={imgSrc || '/images/bs-panel.jpg'}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.dataset.fallbackApplied) return;
                      img.dataset.fallbackApplied = '1';
                      img.src = '/images/bs-panel.jpg';
                    }}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-[#4d6288] mb-2">
                    {item.category && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eef4ff] text-[#1d4ed8] font-semibold">
                        <Tag className="w-3 h-3" /> {item.category}
                      </span>
                    )}
                    {(item.published_at || item.created_at) && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {new Date(item.published_at || item.created_at || '').toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <h2
                    className="font-semibold text-[#0e2140] text-lg leading-snug"
                    style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
                  >
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#4d6288] mt-2 line-clamp-3 flex-1">
                    {item.snippet || item.excerpt || item.summary || 'Read detailed insights on admissions, fees, cutoffs, and campus life.'}
                  </p>
                  <div className="mt-4 pt-3 border-t border-blue-100 flex items-center justify-between">
                    <Link href={href} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#eef4ff] text-xs font-bold text-[#1d4ed8] hover:bg-[#1d4ed8] hover:text-white transition">
                      Read more <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {item.video_url && (
                      <a href={item.video_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d9488] hover:underline">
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
        </div>
      )}
    </PublicPageShell>
  );
}
