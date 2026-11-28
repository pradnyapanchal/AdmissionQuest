'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search, GraduationCap, Building2, TrendingUp, Award, Star,
  ArrowRight, ShieldCheck, CheckCircle2, ChevronRight, BookOpen,
  MapPin, Sparkles, Flame, Users, Calendar
} from 'lucide-react';
import { fetchHomepageSections, submitCounsellingLead } from '../api/client';

export const HomePage: React.FC = () => {
  const router = useRouter();
  const [stream, setStream] = useState<'Engineering' | 'Management'>('Engineering');
  const [searchQuery, setSearchQuery] = useState('');
  const [sectionsData, setSectionsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Counselling lead form states
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadState, setLeadState] = useState('');
  const [leadSuccess, setLeadSuccess] = useState(false);
  const [leadSubmitting, setLeadSubmitting] = useState(false);

  useEffect(() => {
    loadSections(stream);
  }, [stream]);

  const loadSections = async (selectedStream: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchHomepageSections(selectedStream);
      setSectionsData(data);
    } catch (err: any) {
      console.error('Failed to load homepage sections:', err);
      setError('Unable to connect to Django API backend. Ensure Django is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/colleges?stream=${stream}&search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push(`/colleges?stream=${stream}`);
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName || !leadPhone || !leadEmail) return;
    setLeadSubmitting(true);
    try {
      await submitCounsellingLead({
        name: leadName,
        phone: leadPhone,
        email: leadEmail,
        stream,
        state: leadState,
        message: `Inquiry from homepage for ${stream}`,
      });
      setLeadSuccess(true);
      setLeadName('');
      setLeadPhone('');
      setLeadEmail('');
      setLeadState('');
    } catch (err) {
      console.error('Lead submission failed', err);
    } finally {
      setLeadSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#040d1a] text-slate-100 selection:bg-cyan-500 selection:text-white">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 border-b border-cyan-900/30">
        <div className="absolute inset-0 bg-radial-gradient from-cyan-950/30 via-slate-950/80 to-[#040d1a] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 lg:px-8 relative z-10 text-center">
          {/* Stream Switcher Tabs */}
          <div className="inline-flex p-1.5 rounded-2xl bg-slate-900/90 border border-cyan-500/30 backdrop-blur-md mb-8 shadow-xl shadow-cyan-950/40">
            <button
              onClick={() => setStream('Engineering')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                stream === 'Engineering'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Engineering Colleges</span>
            </button>
            <button
              onClick={() => setStream('Management')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                stream === 'Management'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Management & B-Schools</span>
            </button>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white font-serif max-w-4xl mx-auto leading-tight">
            Discover Top <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">{stream}</span> Campuses with Transparent Real Data
          </h1>
          <p className="mt-5 text-base md:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Zero sponsored biases. Explore genuine cutoffs, audited placement records, category-wise fees, and faculty credentials from verified institutional disclosures.
          </p>

          {/* Search Form */}
          <form onSubmit={handleHeroSearch} className="mt-8 max-w-2xl mx-auto relative flex items-center">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${stream} colleges by name, city or exam (e.g. Bombay, Delhi)...`}
                className="w-full pl-12 pr-32 py-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 text-white placeholder-slate-400 text-sm md:text-base focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/30 shadow-2xl backdrop-blur-xl transition-all"
              />
              <Search className="w-5 h-5 text-cyan-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-1.5"
              >
                <span>Explore</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Quick Metrics */}
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto pt-6 border-t border-slate-800/80">
            <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800">
              <div className="text-xl md:text-2xl font-bold text-cyan-400">100%</div>
              <div className="text-xs text-slate-400">PostgreSQL Verified</div>
            </div>
            <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800">
              <div className="text-xl md:text-2xl font-bold text-blue-400">₹ 2 LPA+</div>
              <div className="text-xs text-slate-400">Audited Salaries</div>
            </div>
            <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800">
              <div className="text-xl md:text-2xl font-bold text-emerald-400">NIRF Tier 1</div>
              <div className="text-xs text-slate-400">Rankings Included</div>
            </div>
            <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800">
              <div className="text-xl md:text-2xl font-bold text-purple-400">Direct Contact</div>
              <div className="text-xs text-slate-400">Admissions Desk</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED COLLEGES SECTION */}
      <section className="py-16 border-b border-cyan-900/20">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Database-Driven Highlights</span>
              </div>
              <h2 className="text-3xl font-bold text-white font-serif tracking-tight">
                Featured Institutions
              </h2>
            </div>
            <Link
              href={`/colleges?stream=${stream}`}
              className="text-sm font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 group"
            >
              <span>View all {stream} colleges</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-72 rounded-2xl bg-slate-900/60 animate-pulse border border-slate-800" />
              ))}
            </div>
          ) : sectionsData?.featured?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {sectionsData.featured.map((item: any) => {
                const col = item.college_detail;
                if (!col) return null;
                return (
                  <Link
                    key={item.id}
                    href={`/college/${col.slug}`}
                    className="group bg-slate-900/60 hover:bg-slate-900/90 border border-slate-800 hover:border-cyan-500/50 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-cyan-950/50 flex flex-col"
                  >
                    <div className="h-40 relative bg-slate-950 overflow-hidden">
                      <img
                        src={col.cover_url || 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=80'}
                        alt={col.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-75 group-hover:opacity-100"
                      />
                      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-cyan-950/80 backdrop-blur-md border border-cyan-500/40 text-[11px] font-semibold text-cyan-300">
                        {item.badge || 'Featured'}
                      </div>
                      <div className="absolute top-3 right-3 px-2 py-0.5 rounded-lg bg-amber-500/90 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-md">
                        <Star className="w-3 h-3 fill-slate-950" />
                        <span>{col.rating}</span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-xs text-slate-400 flex items-center gap-1 mb-1.5">
                          <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{col.city}, {col.state}</span>
                        </div>
                        <h3 className="font-bold text-white group-hover:text-cyan-400 transition-colors line-clamp-2 text-base">
                          {col.short_name || col.name}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                          {col.nirf_listing || `${col.ownership} Institute`}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                        <div>
                          <div className="text-[10px] uppercase text-slate-500 tracking-wider">Avg Package</div>
                          <div className="font-semibold text-emerald-400">{col.avg_package || '₹ 18.5 LPA'}</div>
                        </div>
                        <span className="text-cyan-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                          Profile <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400">No featured colleges found for this stream.</div>
          )}
        </div>
      </section>

      {/* 3. TRANSPARENT RANKINGS SECTION */}
      <section className="py-16 bg-[#030917] border-b border-cyan-900/20">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-2">
              <Award className="w-3.5 h-3.5" />
              <span>Verified Benchmarks</span>
            </div>
            <h2 className="text-3xl font-bold text-white font-serif tracking-tight">
              Transparent Ranking & Performance
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              Rankings verified against official NIRF, NAAC scores, and verified student-faculty ratios.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sectionsData?.transparent_rankings?.map((tr: any) => {
              const col = tr.college_detail;
              if (!col) return null;
              return (
                <div
                  key={tr.id}
                  className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/30 flex items-center justify-center font-bold text-lg text-cyan-400 font-serif">
                        {tr.rank_display || '#1'}
                      </div>
                      <div>
                        <Link
                          href={`/college/${col.slug}`}
                          className="font-bold text-white hover:text-cyan-400 transition-colors line-clamp-1"
                        >
                          {col.short_name || col.name}
                        </Link>
                        <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          <span>{col.city}, {col.state}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="my-5 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-slate-400">{tr.metric_label || 'Composite Score'}</div>
                      <div className="text-sm font-bold text-cyan-300">{tr.metric_value || '98.5 / 100'}</div>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{tr.badge || 'Verified'}</span>
                    </div>
                  </div>

                  <Link
                    href={`/college/${col.slug}`}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-cyan-600 hover:text-white text-xs font-semibold text-slate-200 transition-all text-center"
                  >
                    View Complete Report
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. TOP COLLEGES & TRENDING SECTIONS */}
      <section className="py-16 border-b border-cyan-900/20">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Top Colleges */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white font-serif flex items-center gap-2">
                  <GraduationCap className="w-6 h-6 text-cyan-400" />
                  <span>Top {stream} Choices</span>
                </h3>
                <Link href={`/colleges?stream=${stream}`} className="text-xs text-cyan-400 font-semibold hover:underline">
                  See full list
                </Link>
              </div>

              <div className="space-y-4">
                {sectionsData?.top_colleges?.map((item: any) => {
                  const col = item.college_detail;
                  if (!col) return null;
                  return (
                    <Link
                      key={item.id}
                      href={`/college/${col.slug}`}
                      className="p-4 rounded-xl bg-slate-900/50 hover:bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 transition-all flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-cyan-400 text-sm">
                          {col.short_name?.substring(0, 3) || 'AQ'}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-white group-hover:text-cyan-400 transition-colors">
                            {col.name}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {col.city}, {col.state} • {col.ownership}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold text-amber-400 flex items-center gap-1 justify-end">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span>{col.rating}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{col.fee_display || 'Fee on request'}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Trending Colleges */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white font-serif flex items-center gap-2">
                  <Flame className="w-6 h-6 text-orange-400" />
                  <span>Trending This Week</span>
                </h3>
                <span className="text-xs text-slate-400">By student searches</span>
              </div>

              <div className="space-y-4">
                {sectionsData?.trending?.map((item: any) => {
                  const col = item.college_detail;
                  if (!col) return null;
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-orange-500/40 transition-all flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/college/${col.slug}`}
                            className="font-bold text-sm text-white hover:text-orange-400 transition-colors"
                          >
                            {col.name}
                          </Link>
                          <span className="px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/30 text-[10px] font-semibold text-orange-400">
                            {item.badge || 'Trending'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                          <span>{item.views_or_applicants || '12k views'}</span>
                          <span>•</span>
                          <span className="text-emerald-400 font-semibold">{col.highest_package ? `Peak: ${col.highest_package}` : 'Top Placements'}</span>
                        </div>
                      </div>
                      <Link
                        href={`/college/${col.slug}`}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. VERIFIED TESTIMONIALS */}
      <section className="py-16 bg-[#030917] border-b border-cyan-900/20">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-white font-serif">What Students Say</h2>
            <p className="mt-2 text-sm text-slate-400">Verified reviews and experiences from students studying at top campuses.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {sectionsData?.testimonials?.map((t: any) => (
              <div
                key={t.id}
                className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-400 mb-4">
                    {[...Array(5)].map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed italic">"{t.quote}"</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center gap-3">
                  <img
                    src={t.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                    alt={t.student_name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border border-cyan-500/30"
                  />
                  <div>
                    <div className="font-bold text-sm text-white">{t.student_name}</div>
                    <div className="text-[11px] text-cyan-400">{t.course_or_role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. NEWS & ADMISSIONS GUIDANCE */}
      <section className="py-16 border-b border-cyan-900/20">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl font-bold text-white font-serif">Admissions News & Guides</h2>
              <p className="text-sm text-slate-400 mt-1">Stay updated with official counseling dates, seat matrices, and cutoffs.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {sectionsData?.news_blogs?.map((blog: any) => (
              <div
                key={blog.id}
                className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden flex flex-col justify-between"
              >
                <div className="h-44 bg-slate-950 overflow-hidden">
                  <img
                    src={blog.image_url || 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=600&q=80'}
                    alt={blog.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-cyan-400 mb-2">
                      <span className="font-semibold uppercase tracking-wider">{blog.category}</span>
                      <span>•</span>
                      <span>{blog.read_time}</span>
                    </div>
                    <h3 className="font-bold text-base text-white hover:text-cyan-400 transition-colors line-clamp-2">
                      {blog.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                      {blog.snippet}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(blog.published_at).toLocaleDateString()}</span>
                    </span>
                    <span className="text-cyan-400 font-semibold cursor-pointer hover:underline">Read article</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. COUNSELLING LEAD / ENQUIRY SECTION */}
      <section className="py-20 relative bg-gradient-to-b from-[#030814] to-[#040d1a]">
        <div className="max-w-4xl mx-auto px-4 lg:px-8">
          <div className="p-8 md:p-12 rounded-3xl bg-slate-900/90 border border-cyan-500/30 shadow-2xl relative overflow-hidden">
            <div className="text-center max-w-xl mx-auto mb-8">
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs font-semibold text-cyan-400 uppercase tracking-wider">
                Expert Guidance
              </span>
              <h2 className="text-2xl md:text-3xl font-bold text-white font-serif mt-3">
                Need Help Choosing the Right {stream} College?
              </h2>
              <p className="text-xs md:text-sm text-slate-400 mt-2">
                Get free, unbiased counseling guidance matched with your score and preferences.
              </p>
            </div>

            {leadSuccess ? (
              <div className="p-6 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-2" />
                <h4 className="text-lg font-bold text-white">Thank You for Reaching Out!</h4>
                <p className="text-xs text-emerald-300 mt-1">Our expert academic counselor will contact you shortly.</p>
                <button
                  onClick={() => setLeadSuccess(false)}
                  className="mt-4 px-4 py-2 rounded-xl bg-slate-800 text-xs text-white hover:bg-slate-700"
                >
                  Submit Another Query
                </button>
              </div>
            ) : (
              <form onSubmit={handleLeadSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="e.g. Priya Sharma"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="priya@example.com"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">State / Location</label>
                    <input
                      type="text"
                      value={leadState}
                      onChange={(e) => setLeadState(e.target.value)}
                      placeholder="e.g. Maharashtra, Delhi"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="pt-2 text-center">
                  <button
                    type="submit"
                    disabled={leadSubmitting}
                    className="w-full md:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm shadow-xl shadow-cyan-500/25 transition-all disabled:opacity-50"
                  >
                    {leadSubmitting ? 'Submitting...' : 'Request Free Counseling Call'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
