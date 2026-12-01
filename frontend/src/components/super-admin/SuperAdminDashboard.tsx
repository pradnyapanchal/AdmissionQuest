'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { InstitutionRepeaterEditor } from './InstitutionRepeaterEditor';
import { AddInstitutionWizard } from './AddInstitutionWizard';

type TabId = 'overview' | 'cms' | 'colleges' | 'schools' | 'review-queue' | 'seo' | 'add-new' | 'leads';
type ImportMode = 'form' | 'excel' | 'csv' | 'json';

export const SuperAdminDashboard: React.FC = () => {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>('overview');
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [colleges, setColleges] = useState<any[]>([]);
  const [flaggedColleges, setFlaggedColleges] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [featured, setFeatured] = useState<any[]>([]);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [rankings, setRankings] = useState<any[]>([]);
  const [seoPages, setSeoPages] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [cms, setCms] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [brokenReport, setBrokenReport] = useState<any>(null);
  const [checkingLinks, setCheckingLinks] = useState(false);

  // Full-width Colleges Manager & Tabbed Editor
  const [instSearch, setInstSearch] = useState('');
  const [instSectionFilter, setInstSectionFilter] = useState('');
  const [instStatusFilter, setInstStatusFilter] = useState('');
  const [editingCollege, setEditingCollege] = useState<any>(null);
  const [editingSchool, setEditingSchool] = useState<any>(null);
  const [selectedCollegeIds, setSelectedCollegeIds] = useState<number[]>([]);
  const [lastCreatedLink, setLastCreatedLink] = useState<string>('');
  const [editTab, setEditTab] = useState<'basic' | 'packages' | 'seo' | 'warnings'>('basic');

  // Add New School / College state
  const [importMode, setImportMode] = useState<ImportMode>('form');
  const [targetSection, setTargetSection] = useState<'management' | 'engineering' | 'boarding_school'>('management');
  const [addToFeatured, setAddToFeatured] = useState(true);
  const [featuredBadge, setFeaturedBadge] = useState('Featured');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [jsonText, setJsonText] = useState('');
  const initialFormData = {
    name: '',
    popular_name: '',
    country: 'India',
    city: '',
    state: '',
    locality: '',
    address: '',
    pincode: '',
    latitude: '',
    longitude: '',
    phone: '',
    email: '',
    website: '',
    streams: '',
    specialties: '',
    institution_type: 'college',
    ownership: 'Private',
    established_year: '',
    affiliation: '',
    accreditation: '',
    rating: '4.5',
    boards: 'CBSE',
    boarding_type: 'Full Boarding',
    gender_type: 'Co-ed',
    grades_offered: 'Class IV to XII',
    medium_of_instruction: 'English',
    annual_fee_min_inr: '',
    annual_fee_max_inr: '',
    degree: '',
    highest_package_lpa: '',
    average_package_lpa: '',
    median_package_lpa: '',
    placement_percent: '',
    logo_url: '',
    cover_image_url: '',
    description: '',
    campus_description: '',
    // Child sections (JSON arrays/objects)
    courses: '',
    fees: '',
    placements: '',
    recruiters: '',
    cutoffs: '',
    rankings: '',
    scholarships: '',
    important_dates: '',
    entrance_exams: '',
    highlights: '',
    facilities: '',
    contacts: '',
    social_links: '',
    documents: '',
    images: '',
    faqs: '',
  };
  const [formData, setFormData] = useState(initialFormData);

  // Showcase (Featured, Top Ranked, Recommended)
  const [showcaseTarget, setShowcaseTarget] = useState<'featured' | 'rankings' | 'recommended'>('featured');
  const [showcaseForm, setShowcaseForm] = useState({
    kind: 'college',
    institution_id: '',
    section: 'management',
    badge: 'Featured',
    rank_display: '#1',
    metric_label: 'Overall Score',
    metric_value: '98.5 / 100',
    order: 0,
  });

  // Per-institution SEO editor
  const [seoInstKind, setSeoInstKind] = useState<'college' | 'boarding_school'>('college');
  const [seoInstId, setSeoInstId] = useState('');
  const [seoInstForm, setSeoInstForm] = useState({
    seo_title: '',
    seo_description: '',
    focus_keyword: '',
    canonical_url: '',
    meta_robots: 'index, follow',
    image_alt_text: '',
  });

  const loadAll = async () => {
    try {
      const [sRes, hpRes, cRes, fRes, bRes, lRes, seoRes] = await Promise.all([
        api.get('/auth/dashboard-stats/'),
        api.get('/sections/homepage/'),
        api.get('/colleges/?page_size=50'),
        api.get('/colleges/?has_warnings=true&page_size=50'),
        api.get('/boarding-schools/?page_size=50'),
        api.get('/leads/?page_size=100'),
        api.get('/sections/seo-pages/'),
      ]);
      setStats(sRes.data);
      setCms(hpRes.data?.content || null);
      setFeatured(hpRes.data?.featured || []);
      setRecommended(hpRes.data?.recommended || []);
      setRankings(hpRes.data?.rankings || []);
      setColleges(cRes.data?.results || cRes.data || []);
      setFlaggedColleges(fRes.data?.results || fRes.data || []);
      setSchools(bRes.data?.results || bRes.data || []);
      setLeads(lRes.data?.results || lRes.data || []);
      setSeoPages(seoRes.data?.results || seoRes.data || []);
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        router.push('/super-admin/login');
      }
    } finally {
      setInitialLoading(false);
    }
  };

  const handleResolveWarning = async (id: number, markVerified: boolean) => {
    await api.patch(`/colleges/${id}/`, {
      data_warnings: [],
      ...(markVerified ? { is_verified: true } : {}),
    });
    setMsg(markVerified ? 'Warnings cleared & college marked Verified!' : 'Warnings cleared.');
    loadAll();
  };

  const handleSaveCollegeEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCollege?.id) return;
    await api.patch(`/colleges/${editingCollege.id}/`, {
      sections: editingCollege.sections || [],
      streams: editingCollege.streams || [],
      name: editingCollege.name,
      popular_name: editingCollege.popular_name,
      slug: editingCollege.slug,
      canonical_key: editingCollege.canonical_key,
      country: editingCollege.country || 'India',
      city: editingCollege.city,
      state: editingCollege.state,
      locality: editingCollege.locality,
      address: editingCollege.address,
      pincode: editingCollege.pincode,
      latitude: editingCollege.latitude || null,
      longitude: editingCollege.longitude || null,
      website: editingCollege.website,
      phone: editingCollege.phone,
      email: editingCollege.email,
      institution_type: editingCollege.institution_type,
      ownership: editingCollege.ownership,
      established_year: editingCollege.established_year || null,
      affiliation: editingCollege.affiliation,
      accreditation: editingCollege.accreditation || [],
      specialties: editingCollege.specialties || [],
      logo_url: editingCollege.logo_url,
      cover_image_url: editingCollege.cover_image_url,
      status: editingCollege.status,
      is_verified: Boolean(editingCollege.is_verified),
      highest_package_lpa: editingCollege.highest_package_lpa || null,
      average_package_lpa: editingCollege.average_package_lpa || null,
      median_package_lpa: editingCollege.median_package_lpa || null,
      placement_percent: editingCollege.placement_percent || null,
      description: editingCollege.description,
      campus_description: editingCollege.campus_description,
      seo_title: editingCollege.seo_title,
      seo_description: editingCollege.seo_description,
      focus_keyword: editingCollege.focus_keyword,
      canonical_url: editingCollege.canonical_url,
      meta_robots: editingCollege.meta_robots,
      image_alt_text: editingCollege.image_alt_text,
    });
    setMsg(`Saved changes for ${editingCollege.name}!`);
    setEditingCollege(null);
    loadAll();
  };

  useEffect(() => {
    if (!localStorage.getItem('aq_access_token')) return;
    const t = setTimeout(async () => {
      const p = new URLSearchParams({ page_size: '50' });
      if (instSearch.trim()) p.set('search', instSearch.trim());
      if (instSectionFilter) p.set('section', instSectionFilter);
      if (instStatusFilter) p.set('status', instStatusFilter);
      const res = await api.get(`/colleges/?${p.toString()}`);
      setColleges(res.data?.results || res.data || []);
    }, 250);
    return () => clearTimeout(t);
  }, [instSearch, instSectionFilter, instStatusFilter]);

  useEffect(() => {
    if (!localStorage.getItem('aq_access_token')) {
      router.push('/super-admin/login');
      return;
    }
    loadAll();
  }, []);

  const handleUniversalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      if (importMode === 'form') {
        const payload: any = {
          ...formData,
          section: targetSection,
          add_to_featured: addToFeatured,
          featured_badge: featuredBadge,
        };
        const jsonKeys = [
          'courses', 'fees', 'placements', 'cutoffs', 'rankings', 'scholarships',
          'important_dates', 'entrance_exams', 'highlights', 'facilities', 'contacts',
          'social_links', 'documents', 'images', 'faqs',
        ];
        for (const k of jsonKeys) {
          const raw = (formData as any)[k]?.trim();
          if (!raw) {
            delete payload[k];
          } else {
            try {
              payload[k] = JSON.parse(raw);
            } catch {
              setMsg(`Invalid JSON in "${k}" field. Please enter valid JSON or leave blank.`);
              return;
            }
          }
        }
        if (formData.recruiters.trim()) {
          const r = formData.recruiters.trim();
          payload.recruiters = r.startsWith('[')
            ? JSON.parse(r)
            : r.split(',').map((s) => s.trim()).filter(Boolean);
        } else {
          delete payload.recruiters;
        }
        const res = await api.post('/auth/universal-import/', payload);
        setMsg(res.data.message);
        setFormData(initialFormData);
      } else if (importMode === 'json' && !uploadFile) {
        const res = await api.post('/auth/universal-import/', {
          section: targetSection,
          add_to_featured: addToFeatured,
          featured_badge: featuredBadge,
          data: jsonText,
        });
        setMsg(res.data.message);
      } else {
        if (!uploadFile) {
          setMsg('Please choose a file to upload.');
          return;
        }
        const fd = new FormData();
        fd.append('file', uploadFile);
        fd.append('section', targetSection);
        fd.append('add_to_featured', String(addToFeatured));
        fd.append('featured_badge', featuredBadge);
        const res = await api.post('/auth/universal-import/', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setMsg(res.data.message);
        setUploadFile(null);
      }
      await loadAll();
    } catch (err: any) {
      setMsg(err.response?.data?.error || 'Import failed.');
    }
  };

  const handleAddShowcase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showcaseForm.institution_id) return;
    const payload: any = {
      section: showcaseForm.section,
      badge: showcaseForm.badge,
      order: Number(showcaseForm.order) || 0,
      is_active: true,
    };
    if (showcaseForm.kind === 'college') payload.college = Number(showcaseForm.institution_id);
    else payload.boarding_school = Number(showcaseForm.institution_id);

    if (showcaseTarget === 'rankings') {
      payload.rank_display = showcaseForm.rank_display;
      payload.metric_label = showcaseForm.metric_label;
      payload.metric_value = showcaseForm.metric_value;
    }

    await api.post(`/sections/${showcaseTarget}/`, payload);
    setMsg(`Added to ${showcaseTarget} showcase!`);
    loadAll();
  };

  const handleSaveListingSEO = async (page: any) => {
    await api.patch(`/sections/seo-pages/${page.id}/`, {
      seo_title: page.seo_title,
      seo_description: page.seo_description,
      focus_keyword: page.focus_keyword,
      canonical_url: page.canonical_url,
      meta_robots: page.meta_robots,
    });
    setMsg(`Saved SEO metadata for "${page.page_key}"!`);
  };

  const handleLoadInstSEO = async (kind: 'college' | 'boarding_school', id: string) => {
    setSeoInstKind(kind);
    setSeoInstId(id);
    if (!id) return;
    const res = await api.get(kind === 'college' ? `/colleges/${id}/` : `/boarding-schools/${id}/`);
    setSeoInstForm({
      seo_title: res.data.seo_title || '',
      seo_description: res.data.seo_description || '',
      focus_keyword: res.data.focus_keyword || '',
      canonical_url: res.data.canonical_url || '',
      meta_robots: res.data.meta_robots || 'index, follow',
      image_alt_text: res.data.image_alt_text || '',
    });
  };

  const handleSaveInstSEO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seoInstId) return;
    await api.patch(
      seoInstKind === 'college' ? `/colleges/${seoInstId}/` : `/boarding-schools/${seoInstId}/`,
      seoInstForm
    );
    setMsg('Saved institution SEO & image alt text!');
    loadAll();
  };

  const handleCheckBrokenLinks = async () => {
    setCheckingLinks(true);
    try {
      const res = await api.get('/auth/check-broken-links/');
      setBrokenReport(res.data);
    } finally {
      setCheckingLinks(false);
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cms?.id) return;
    await api.patch(`/sections/content/${cms.id}/`, cms);
    setMsg('Homepage content saved to PostgreSQL!');
    loadAll();
  };

  const logout = () => {
    localStorage.removeItem('aq_access_token');
    localStorage.removeItem('aq_refresh_token');
    router.push('/super-admin/login');
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-blue-800 bg-[#1e3a8a] text-white px-6 py-3 shadow-md">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="AdmissionQuest" className="h-9 w-auto object-contain" />
          <span className="font-bold text-lg text-white">
            Admission<b className="text-blue-200">Quest</b>
          </span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-800 border border-blue-500 text-blue-100 font-semibold">
            Super Admin
          </span>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/60 bg-blue-800/60 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
          >
            View Next.js Site â†—
          </a>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/60 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-57px)] w-full">
        {/* LEFT COLLAPSIBLE RAIL (240px) â€” ROYAL BLUE */}
        <aside
          className={`shrink-0 bg-[#1e3a8a] text-white flex flex-col justify-between transition-all shadow-lg ${
            railCollapsed ? 'w-[68px]' : 'w-[240px]'
          }`}
        >
          <div className="p-3 space-y-1.5">
            <button
              type="button"
              onClick={() => setRailCollapsed(!railCollapsed)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-blue-100 hover:bg-blue-800/70 border border-blue-700/60 mb-2"
            >
              {!railCollapsed && <span>Workspace Menu</span>}
              <span>{railCollapsed ? 'Â»' : 'Â«'}</span>
            </button>

            {[
              { id: 'overview', icon: 'ðŸ“Š', label: 'Dashboard' },
              { id: 'cms', icon: 'ðŸ ', label: 'Homepage Control (CMS)' },
              { id: 'colleges', icon: 'ðŸŽ“', label: `Colleges (${colleges.length})` },
              { id: 'schools', icon: 'ðŸ«', label: `Boarding Schools (${schools.length})` },
              { id: 'review-queue', icon: 'âš ï¸', label: `Review Queue (${flaggedColleges.length})` },
              { id: 'seo', icon: 'ðŸ”', label: 'SEO & URLs Manager' },
              { id: 'add-new', icon: 'ðŸ“¥', label: 'Bulk Import / Add New' },
              { id: 'leads', icon: 'ðŸ“©', label: `Leads (${leads.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as TabId)}
                title={t.label}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                  tab === t.id
                    ? 'bg-white text-blue-900 shadow-sm font-semibold'
                    : 'text-blue-100 hover:bg-blue-800/70 hover:text-white'
                }`}
              >
                <span className="shrink-0">{t.icon}</span>
                {!railCollapsed && <span className="truncate">{t.label}</span>}
              </button>
            ))}
          </div>
          {!railCollapsed && (
            <div className="p-4 border-t border-blue-800 text-[11px] text-blue-200">
              Full-Width Super Admin Â· PostgreSQL
            </div>
          )}
        </aside>

        {/* FULL-WIDTH MAIN CONTENT AREA */}
        <main className="flex-1 min-w-0 p-6 md:p-8 space-y-6 bg-[#f4f7fb]">
        {initialLoading && (
          <div className="space-y-6 animate-pulse" aria-label="Loading Super Admin workspace">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white border border-blue-100 rounded-xl p-5 space-y-3">
                  <div className="h-3 w-28 bg-blue-100 rounded" />
                  <div className="h-8 w-16 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
            <div className="bg-white border border-blue-100 rounded-2xl p-6 space-y-3">
              <div className="h-5 w-48 bg-blue-100 rounded" />
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 w-full bg-slate-100 rounded-lg" />
              ))}
            </div>
          </div>
        )}
        {!initialLoading && (
        <>
        {msg && (
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm flex justify-between items-center shadow-sm">
            <span>{msg}</span>
            <button type="button" onClick={() => setMsg('')} className="text-xs underline font-semibold">Dismiss</button>
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                ['Total Colleges', stats?.colleges_count ?? 'â€¦'],
                ['Management Colleges', stats?.management_colleges ?? 'â€¦'],
                ['Engineering Colleges', stats?.engineering_colleges ?? 'â€¦'],
                ['Boarding Schools', stats?.boarding_schools_count ?? 'â€¦'],
                ['Featured Showcase', stats?.featured_count ?? 'â€¦'],
                ['Top Ranked Showcase', stats?.rankings_count ?? 'â€¦'],
                ['Recommended Showcase', stats?.recommended_count ?? 'â€¦'],
                ['Counselling Leads', stats?.leads_count ?? 'â€¦'],
              ].map(([label, val]) => (
                <div key={String(label)} className="bg-white shadow-sm border border-blue-100 rounded-xl p-5">
                  <div className="text-xs text-slate-500 uppercase tracking-wider">{label}</div>
                  <div className="text-3xl font-bold mt-2 text-slate-900">{val}</div>
                </div>
              ))}
            </div>
            <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-3">
              <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => setTab('add-new')} className="btn">
                  + Add New College / School (10-Tab Form Â· Excel Â· CSV Â· JSON)
                </button>
                <button type="button" onClick={() => setTab('colleges')} className="btn o">
                  Edit / Delete Colleges ({colleges.length})
                </button>
                <button type="button" onClick={() => setTab('schools')} className="btn o">
                  Edit / Delete Boarding Schools ({schools.length})
                </button>
                <button type="button" onClick={() => setTab('cms')} className="btn o">
                  Homepage Control (CMS)
                </button>
                <button type="button" onClick={() => setTab('seo')} className="btn o">
                  SEO &amp; URLs Manager
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'add-new' && (
          <div className="space-y-4">
            {lastCreatedLink && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex justify-between items-center">
                <span>Saved &amp; live in PostgreSQL!</span>
                <a href={lastCreatedLink} target="_blank" rel="noreferrer" className="btn text-xs py-1.5 px-3">
                  View Public Profile â†—
                </a>
              </div>
            )}
            <AddInstitutionWizard
              onSaved={async (message, slug, kind) => {
                setMsg(message);
                if (slug) {
                  setLastCreatedLink(`/${kind === 'boarding_school' ? 'boarding-school' : 'college'}/${slug}`);
                }
                await loadAll();
              }}
            />
          </div>
        )}

        {tab === 'cms' && (
          <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-semibold">Homepage Showcase Manager (Featured Â· Top Ranked Â· Recommended)</h2>
              <div className="flex gap-2">
                {(['featured', 'rankings', 'recommended'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setShowcaseTarget(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      showcaseTarget === t ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-500'
                    }`}
                  >
                    {t === 'rankings' ? 'Top Ranked' : t}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddShowcase} className="grid grid-cols-1 md:grid-cols-6 gap-3">
              <select value={showcaseForm.kind} onChange={(e) => setShowcaseForm({ ...showcaseForm, kind: e.target.value, institution_id: '' })} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="college">College</option>
                <option value="boarding_school">Boarding School</option>
              </select>
              <select value={showcaseForm.institution_id} onChange={(e) => setShowcaseForm({ ...showcaseForm, institution_id: e.target.value })} className="md:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="">Select Institution...</option>
                {(showcaseForm.kind === 'college' ? colleges : schools).map((item) => (
                  <option key={item.id} value={item.id}>{item.name} ({item.city})</option>
                ))}
              </select>
              <select value={showcaseForm.section} onChange={(e) => setShowcaseForm({ ...showcaseForm, section: e.target.value })} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="management">Management</option>
                <option value="engineering">Engineering</option>
                <option value="boarding_school">Boarding School</option>
              </select>
              {showcaseTarget === 'rankings' ? (
                <input value={showcaseForm.rank_display} onChange={(e) => setShowcaseForm({ ...showcaseForm, rank_display: e.target.value })} placeholder="Rank (#1)" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              ) : (
                <input value={showcaseForm.badge} onChange={(e) => setShowcaseForm({ ...showcaseForm, badge: e.target.value })} placeholder="Badge" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              )}
              <button type="submit" className="btn justify-center">+ Add to {showcaseTarget}</button>
            </form>

            <div className="space-y-2">
              {(showcaseTarget === 'featured' ? featured : showcaseTarget === 'rankings' ? rankings : recommended).map((item) => (
                <div key={item.id} className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 text-sm">
                  <div>
                    <strong>{item.college_data?.name || item.boarding_school_data?.name}</strong>{' '}
                    <span className="text-xs text-blue-600">({item.section} Â· {item.rank_display || item.badge})</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/sections/${showcaseTarget}/${item.id}/`);
                      loadAll();
                    }}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'seo' && (
          <div className="space-y-8">
            {/* Listing Pages SEO */}
            <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-semibold">Listing Page &amp; Homepage SEO Settings</h2>
              <p className="text-xs text-slate-500">
                Controls Custom SEO Title, Meta Description, Focus Keyword, Canonical URL, and Meta Robots for each listing page.
              </p>
              <div className="space-y-4">
                {seoPages.map((p, idx) => (
                  <div key={p.id} className="bg-white p-4 rounded-xl border border-blue-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-blue-600 uppercase">{p.page_key}</span>
                      <button type="button" onClick={() => handleSaveListingSEO(p)} className="btn text-xs py-1.5 px-3">
                        Save SEO
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        value={p.seo_title || ''}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, seo_title: e.target.value };
                          setSeoPages(next);
                        }}
                        placeholder="SEO Title"
                        className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                      <input
                        value={p.focus_keyword || ''}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, focus_keyword: e.target.value };
                          setSeoPages(next);
                        }}
                        placeholder="Focus Keyword"
                        className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                      <select
                        value={p.meta_robots || 'index, follow'}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, meta_robots: e.target.value };
                          setSeoPages(next);
                        }}
                        className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="index, follow">index, follow</option>
                        <option value="noindex, follow">noindex, follow</option>
                        <option value="index, nofollow">index, nofollow</option>
                        <option value="noindex, nofollow">noindex, nofollow</option>
                      </select>
                      <input
                        value={p.seo_description || ''}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, seo_description: e.target.value };
                          setSeoPages(next);
                        }}
                        placeholder="Meta Description"
                        className="md:col-span-2 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                      <input
                        value={p.canonical_url || ''}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, canonical_url: e.target.value };
                          setSeoPages(next);
                        }}
                        placeholder="Custom Canonical URL (optional)"
                        className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-Institution SEO & Image Alt Text */}
            <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-semibold">Institution SEO Title, Meta Description &amp; Image Alt Text</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <select value={seoInstKind} onChange={(e) => handleLoadInstSEO(e.target.value as any, '')} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="college">College</option>
                  <option value="boarding_school">Boarding School</option>
                </select>
                <select value={seoInstId} onChange={(e) => handleLoadInstSEO(seoInstKind, e.target.value)} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Select Institution to Edit SEO...</option>
                  {(seoInstKind === 'college' ? colleges : schools).map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </div>
              {seoInstId && (
                <form onSubmit={handleSaveInstSEO} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input value={seoInstForm.seo_title} onChange={(e) => setSeoInstForm({ ...seoInstForm, seo_title: e.target.value })} placeholder="Custom SEO Title Override" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={seoInstForm.focus_keyword} onChange={(e) => setSeoInstForm({ ...seoInstForm, focus_keyword: e.target.value })} placeholder="Focus Keyword" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={seoInstForm.canonical_url} onChange={(e) => setSeoInstForm({ ...seoInstForm, canonical_url: e.target.value })} placeholder="Canonical URL Override" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={seoInstForm.image_alt_text} onChange={(e) => setSeoInstForm({ ...seoInstForm, image_alt_text: e.target.value })} placeholder="Image Alt Text" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <textarea value={seoInstForm.seo_description} onChange={(e) => setSeoInstForm({ ...seoInstForm, seo_description: e.target.value })} placeholder="Custom Meta Description Override" className="md:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <button type="submit" className="btn w-fit">Save Institution SEO</button>
                </form>
              )}
            </div>

            {/* Broken Link Detection */}
            <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">Broken Link Detection</h2>
                  <p className="text-xs text-slate-500">Scans external &amp; media URLs across Colleges and Boarding Schools.</p>
                </div>
                <button type="button" onClick={handleCheckBrokenLinks} disabled={checkingLinks} className="btn">
                  {checkingLinks ? 'Scanning...' : 'Scan for Broken Links'}
                </button>
              </div>
              {brokenReport && (
                <div className="text-sm space-y-2">
                  <p>Checked {brokenReport.checked} link(s) Â· Broken: <strong className="text-red-600">{brokenReport.broken_count}</strong></p>
                  {brokenReport.results.map((r: any, i: number) => (
                    <div key={i} className="flex justify-between bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                      <span>{r.owner} ({r.kind}): {r.url}</span>
                      <span className={r.broken ? 'text-red-600 font-semibold' : 'text-blue-600'}>
                        {r.broken ? `BROKEN (${r.status})` : `OK (${r.status})`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'cms' && cms && (
          <form onSubmit={handleSaveCms} className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-semibold">Edit Homepage Content</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input value={cms.hero_tag || ''} onChange={(e) => setCms({ ...cms, hero_tag: e.target.value })} placeholder="Hero Tag" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={cms.hero_title || ''} onChange={(e) => setCms({ ...cms, hero_title: e.target.value })} placeholder="Hero Title" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <textarea value={cms.hero_subtitle || ''} onChange={(e) => setCms({ ...cms, hero_subtitle: e.target.value })} placeholder="Hero Subtitle" className="md:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="btn">Save Homepage Content</button>
          </form>
        )}

        {tab === 'colleges' && (
          <div className="space-y-6">
            <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Edit / Manage Colleges (Engineering &amp; Management)</h2>
                <div className="flex gap-2">
                  {selectedCollegeIds.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete ${selectedCollegeIds.length} selected college(s)?`)) return;
                        await Promise.all(selectedCollegeIds.map((id) => api.delete(`/colleges/${id}/`)));
                        setSelectedCollegeIds([]);
                        setMsg(`Deleted ${selectedCollegeIds.length} college(s).`);
                        await loadAll();
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white"
                    >
                      Delete Selected ({selectedCollegeIds.length})
                    </button>
                  )}
                  <button type="button" onClick={() => setTab('add-new')} className="btn text-xs">
                    + Add New College
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  value={instSearch}
                  onChange={(e) => setInstSearch(e.target.value)}
                  placeholder="Filter by name, city, state..."
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={instSectionFilter}
                  onChange={(e) => setInstSectionFilter(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">All Sections</option>
                  <option value="engineering">Engineering</option>
                  <option value="management">Management</option>
                </select>
                <select
                  value={instStatusFilter}
                  onChange={(e) => setInstStatusFilter(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              {/* 10-TAB FULL-WIDTH REPEATER EDITOR */}
              {editingCollege && (
                <InstitutionRepeaterEditor
                  kind="college"
                  item={editingCollege}
                  onChange={setEditingCollege}
                  onRefresh={async () => {
                    const res = await api.get(`/colleges/${editingCollege.id}/`);
                    setEditingCollege(res.data);
                    await loadAll();
                  }}
                  onSaveBasic={handleSaveCollegeEdit}
                  onClose={() => setEditingCollege(null)}
                />
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 border-b border-blue-100">
                    <tr>
                      <th className="py-2 pr-2 w-8">
                        <input
                          type="checkbox"
                          checked={colleges.length > 0 && selectedCollegeIds.length === colleges.length}
                          onChange={(e) => setSelectedCollegeIds(e.target.checked ? colleges.map((c) => c.id) : [])}
                        />
                      </th>
                      <th className="py-2 pr-4">College</th>
                      <th className="py-2 pr-4">Location</th>
                      <th className="py-2 pr-4">Sections</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {colleges
                      .filter((c) => {
                        const q = instSearch.toLowerCase();
                        if (q && !`${c.name} ${c.city} ${c.state}`.toLowerCase().includes(q)) return false;
                        if (instSectionFilter && !(c.sections || []).includes(instSectionFilter)) return false;
                        if (instStatusFilter && c.status !== instStatusFilter) return false;
                        return true;
                      })
                      .map((c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedCollegeIds.includes(c.id)}
                              onChange={(e) =>
                                setSelectedCollegeIds((prev) =>
                                  e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                                )
                              }
                            />
                          </td>
                          <td className="py-2.5 pr-4 font-medium text-slate-900">
                            {c.name} {c.is_verified && <span className="text-xs text-blue-600">âœ“</span>}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-500">{c.city}, {c.state}</td>
                          <td className="py-2.5 pr-4 text-xs text-slate-500">{(c.sections || []).join(', ')}</td>
                          <td className="py-2.5 pr-4 text-xs capitalize">{c.status || 'published'}</td>
                          <td className="py-2.5 text-right space-x-3">
                            <a
                              href={`/college/${c.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-slate-500 hover:text-blue-600"
                            >
                              Preview â†—
                            </a>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await api.get(`/colleges/${c.id}/`);
                                setEditingCollege(res.data);
                                setEditTab('basic');
                              }}
                              className="text-xs text-blue-600 hover:underline font-medium"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(`Delete "${c.name}"?`)) return;
                                await api.delete(`/colleges/${c.id}/`);
                                setMsg(`Deleted ${c.name}.`);
                                loadAll();
                              }}
                              className="text-xs text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'schools' && (
          <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Boarding Schools ({schools.length})</h2>
              <button type="button" onClick={() => { setTargetSection('boarding_school'); setTab('add-new'); }} className="btn text-xs">
                + Add Boarding School
              </button>
            </div>
            {editingSchool && (
              <InstitutionRepeaterEditor
                kind="boarding_school"
                item={editingSchool}
                onChange={setEditingSchool}
                onRefresh={async () => {
                  const res = await api.get(`/boarding-schools/${editingSchool.id}/`);
                  setEditingSchool(res.data);
                  await loadAll();
                }}
                onSaveBasic={async (e) => {
                  e.preventDefault();
                  await api.patch(`/boarding-schools/${editingSchool.id}/`, {
                    name: editingSchool.name,
                    popular_name: editingSchool.popular_name,
                    city: editingSchool.city,
                    state: editingSchool.state,
                    locality: editingSchool.locality,
                    address: editingSchool.address,
                    pincode: editingSchool.pincode,
                    website: editingSchool.website,
                    phone: editingSchool.phone,
                    email: editingSchool.email,
                    boarding_type: editingSchool.boarding_type,
                    gender_type: editingSchool.gender_type,
                    grades_offered: editingSchool.grades_offered,
                    annual_fee_min_inr: editingSchool.annual_fee_min_inr || null,
                    annual_fee_max_inr: editingSchool.annual_fee_max_inr || null,
                    description: editingSchool.description,
                    status: editingSchool.status,
                    is_verified: Boolean(editingSchool.is_verified),
                    seo_title: editingSchool.seo_title,
                    seo_description: editingSchool.seo_description,
                    canonical_url: editingSchool.canonical_url,
                  });
                  setMsg(`Saved changes for ${editingSchool.name}!`);
                  await loadAll();
                }}
                onClose={() => setEditingSchool(null)}
              />
            )}
            {schools.map((b) => (
              <div key={`b-${b.id}`} className="flex justify-between items-center bg-white p-3.5 rounded-xl border border-slate-200 text-sm">
                <div>
                  <strong>{b.name}</strong> <span className="text-slate-500">({b.city}, {b.state} Â· {(b.boards || []).join(', ')})</span>
                </div>
                <div className="space-x-3">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await api.get(`/boarding-schools/${b.id}/`);
                      setEditingSchool(res.data);
                    }}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    Edit
                  </button>
                  <button type="button" onClick={async () => { await api.delete(`/boarding-schools/${b.id}/`); loadAll(); }} className="text-xs text-red-600">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'review-queue' && (
          <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-xl font-semibold">Data Review Queue ({flaggedColleges.length} Flagged)</h2>
              <p className="text-xs text-slate-500">Colleges with `data_warnings` flagged during ingestion. Accept/clear warnings or edit &amp; mark verified.</p>
            </div>
            {flaggedColleges.length === 0 ? (
              <p className="text-sm text-blue-600">No flagged institutions in the review queue.</p>
            ) : (
              <div className="space-y-3">
                {flaggedColleges.map((c) => (
                  <div key={c.id} className="bg-white border border-amber-500/30 rounded-xl p-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-900">{c.name} <span className="text-xs text-slate-500">({c.city}, {c.state})</span></div>
                      <div className="flex flex-wrap gap-1.5">
                        {(c.data_warnings || []).map((w: any, idx: number) => (
                          <span key={idx} className="text-xs px-2.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                            {typeof w === 'string' ? w : JSON.stringify(w)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => handleResolveWarning(c.id, true)} className="btn text-xs py-1.5 px-3">
                        Accept &amp; Mark Verified
                      </button>
                      <button type="button" onClick={() => handleResolveWarning(c.id, false)} className="btn o text-xs py-1.5 px-3">
                        Keep &amp; Clear Warning
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.get(`/colleges/${c.id}/`);
                          setEditingCollege(res.data);
                          setEditTab('warnings');
                          setTab('colleges');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs bg-white shadow-sm border border-slate-300 text-slate-500"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'leads' && (
          <div className="bg-white shadow-sm border border-blue-100 rounded-2xl p-6 space-y-2">
            <h2 className="text-xl font-semibold mb-3">Counselling Leads ({leads.length})</h2>
            {leads.map((l) => (
              <div key={l.id} className="bg-white p-3 rounded-xl border border-slate-200 text-sm flex justify-between">
                <span><strong>{l.name}</strong> Â· {l.phone} Â· {l.email} ({l.stream_interest})</span>
                <span className="text-xs text-slate-500">{new Date(l.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
        </>
        )}
        </main>
      </div>
    </div>
  );
};

