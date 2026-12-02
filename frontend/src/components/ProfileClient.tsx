'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Globe, Home, Mail, MapPin, Phone, X } from 'lucide-react';
import { api } from '@/lib/api';
import '@/styles/profile-ribbon.css';

type TabKey = 'overview' | 'courses' | 'fees' | 'admission' | 'cutoffs' | 'placements' | 'rankings' | 'campus';

export const ProfileClient: React.FC<{
  kind: 'college' | 'boarding_school';
  slug: string;
  initialData?: any;
  initialTab?: TabKey;
}> = ({
  kind,
  slug,
  initialData,
  initialTab = 'overview',
}) => {
  const router = useRouter();
  const [data, setData] = useState<any>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  const [courseLevel, setCourseLevel] = useState('All');
  const [cutoffQuery, setCutoffQuery] = useState('');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showFacilityDetails, setShowFacilityDetails] = useState(false);
  const [showFullAbout, setShowFullAbout] = useState(false);
  const [showFullCampusDesc, setShowFullCampusDesc] = useState(false);
  const [showAllSpecialties, setShowAllSpecialties] = useState(false);
  const [shortlisted, setShortlisted] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const rbxRef = useRef<HTMLDivElement | null>(null);
  const infoRef = useRef<HTMLDivElement | null>(null);
  const tabTrackRef = useRef<HTMLDivElement | null>(null);
  const indRef = useRef<HTMLSpanElement | null>(null);

  const [leadForm, setLeadForm] = useState({ name: '', phone: '', email: '', interest: '' });
  const [leadStatus, setLeadStatus] = useState('');
  const [leadLoading, setLeadLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const h = window.location.hash.replace('#', '') as TabKey;
      const q = new URLSearchParams(window.location.search).get('tab') as TabKey | null;
      const init = q || h;
      if (init) setActiveTab(init);
    }
  }, []);

  useEffect(() => {
    if (initialData) return;
    setLoading(true);
    const ep = kind === 'boarding_school' ? `/boarding-schools/${slug}/` : `/colleges/${slug}/`;
    api
      .get(ep)
      .then((res) => setData(res.data))
      .catch(() => setError('Institution profile not found.'))
      .finally(() => setLoading(false));
  }, [kind, slug, initialData]);

  const inr = (n?: number | null) => (n == null ? '–' : `₹${Number(n).toLocaleString('en-IN')}`);

  const availableTabs = useMemo(() => {
    if (!data) return [];
    const list: { id: TabKey; label: string; show: boolean }[] =
      kind === 'boarding_school'
        ? [
            { id: 'overview', label: 'Overview', show: true },
            { id: 'fees', label: 'Fees', show: Boolean(data.fees?.length) },
            { id: 'rankings', label: 'FAQs', show: Boolean(data.faqs?.length) },
            {
              id: 'campus',
              label: 'Campus & Contact',
              show: Boolean(
                data.facilities?.length ||
                  data.images?.length ||
                  data.address ||
                  data.phone ||
                  data.email ||
                  data.website
              ),
            },
          ]
        : [
            { id: 'overview', label: 'Overview', show: true },
            { id: 'courses', label: 'Courses', show: Boolean(data.courses?.length || data.specialties?.length) },
            { id: 'fees', label: 'Fees', show: Boolean(data.fees?.length) },
            {
              id: 'admission',
              label: 'Admissions',
              show: Boolean(data.entrance_exams?.length || data.important_dates?.length),
            },
            { id: 'cutoffs', label: 'Cutoffs', show: Boolean(data.cutoffs?.length) },
            {
              id: 'placements',
              label: 'Placements',
              show: Boolean(
                data.placements?.length ||
                  data.recruiters?.length ||
                  data.highest_package_lpa ||
                  data.average_package_lpa ||
                  data.median_package_lpa ||
                  data.placement_percent
              ),
            },
            {
              id: 'rankings',
              label: 'Rankings & FAQs',
              show: Boolean(data.rankings?.length || data.scholarships?.length || data.faqs?.length),
            },
            {
              id: 'campus',
              label: 'Campus & Contact',
              show: Boolean(
                data.facilities?.length ||
                  data.images?.length ||
                  data.documents?.length ||
                  data.address ||
                  data.phone ||
                  data.email ||
                  data.website ||
                  data.social_links?.length
              ),
            },
          ];
    return list.filter((t) => t.show);
  }, [data, kind]);

  const currentTab: TabKey = availableTabs.some((t) => t.id === activeTab) ? activeTab : 'overview';

  const selectTab = (id: TabKey) => {
    setActiveTab(id);
    if (typeof window !== 'undefined') {
      const basePath = kind === 'boarding_school' ? `/boarding-school/${slug}` : `/college/${slug}`;
      const nextPath = id === 'overview' ? basePath : `${basePath}-${id}`;
      window.history.replaceState(null, '', nextPath);
    }
  };

  const extractDegreeKey = (rawLabel: string) => {
    const s = String(rawLabel || '').trim();
    if (!s) return 'Other Programmes';
    const upper = s.toUpperCase();
    if (/^B\.?\s*TECH\b|^BACHELOR OF TECHNOLOGY/.test(upper)) return 'B.Tech';
    if (/^M\.?\s*TECH\b|^MASTER OF TECHNOLOGY/.test(upper)) return 'M.Tech';
    if (/^B\.?\s*E\b/.test(upper)) return 'B.E.';
    if (/^M\.?\s*E\b/.test(upper)) return 'M.E.';
    if (/^B\.?\s*ARCH\b/.test(upper)) return 'B.Arch';
    if (/^M\.?\s*ARCH\b/.test(upper)) return 'M.Arch';
    if (/^B\.?\s*SC\b/.test(upper)) return 'B.Sc';
    if (/^M\.?\s*SC\b/.test(upper)) return 'M.Sc';
    if (/^BBA\b/.test(upper)) return 'BBA';
    if (/^MBA\b|^PGDM\b/.test(upper)) return 'MBA / PGDM';
    if (/^PGPBA\b/.test(upper)) return 'PGPBA';
    if (/^PGPEM\b/.test(upper)) return 'PGPEM';
    if (/^PGPEX\b/.test(upper)) return 'PGPEX';
    if (/^EPGP\b/.test(upper)) return 'EPGP';
    if (/^PGP\b/.test(upper)) return 'PGP';
    if (/^PH\.?\s*D\b|^DOCTOR OF PHILOSOPHY/.test(upper)) return 'Ph.D';
    if (/^BCA\b/.test(upper)) return 'BCA';
    if (/^MCA\b/.test(upper)) return 'MCA';
    const base = s.split(/[(:–-]/)[0].trim();
    return base || s;
  };

  // Group courses by Degree so each degree has its own dedicated table
  // Falls back to parsing specialties when a college has no explicit CollegeCourse rows
  const effectiveCourses = useMemo(() => {
    if (data?.courses?.length > 0) return data.courses;
    if (!data?.specialties?.length) return [];
    return (data.specialties as string[]).map((sp, idx) => {
      const text = String(sp || '').trim();
      const deg = extractDegreeKey(text);
      return {
        id: `sp-${idx}`,
        degree: deg,
        display_name: text,
        level: /^(M\.|MBA|PG|MCA)/i.test(deg) ? 'PG' : /^(PH\.?D)/i.test(deg) ? 'Doctorate' : 'UG',
        duration: '',
        seats: null,
        exams_accepted: [],
        eligibility: '',
        fee_raw_text: '',
      };
    });
  }, [data?.courses, data?.specialties]);

  const coursesByDegree = useMemo(() => {
    const active =
      courseLevel === 'All'
        ? effectiveCourses
        : effectiveCourses.filter((c: any) => (c.level || '').toLowerCase() === courseLevel.toLowerCase());
    const groups: Record<string, any[]> = {};
    for (const c of active) {
      const key = extractDegreeKey(c.degree || c.display_name || 'Other Programmes');
      if (!groups[key]) groups[key] = [];
      groups[key].push(c);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [effectiveCourses, courseLevel]);

  // Separate fees into Degree-wise Tuition tables, Hostel & Mess table, and Additional Costs table
  const feeSections = useMemo(() => {
    const raw = data?.fees || [];
    const degreeTuition: Record<string, any[]> = {};
    const hostelRows: any[] = [];
    const messRows: any[] = [];
    const additionalCosts: any[] = [];

    for (const f of raw) {
      const ft = String(f.fee_type || 'other').toLowerCase();
      if (ft === 'tuition' || ft === 'boarding') {
        const key = extractDegreeKey(f.label || f.grade_group || 'Other Programmes');
        if (!degreeTuition[key]) degreeTuition[key] = [];
        degreeTuition[key].push(f);
      } else if (ft === 'hostel') {
        hostelRows.push(f);
      } else if (ft === 'mess') {
        messRows.push(f);
      } else {
        additionalCosts.push(f);
      }
    }

    const degreeTuitionGroups = Object.entries(degreeTuition)
      .map(([deg, rows]) => [deg, [...rows].sort((a, b) => String(a.label || '').localeCompare(String(b.label || '')))] as [string, any[]])
      .sort(([a], [b]) => a.localeCompare(b));

    // Merge room-sharing rows (Single Sharing, Double Sharing, Triple Sharing, etc.)
    const roomRegex = /\b(single|double|triple|four|shared|sharing|dorm|ac|non-ac)\b/i;
    const roomMap: Record<string, { roomType: string; hostelMin: number | null; hostelRaw: string; messMin: number | null; messRaw: string }> = {};
    const generalHostelMess: any[] = [];

    for (const r of hostelRows) {
      const label = String(r.label || '').trim();
      if (roomRegex.test(label)) {
        const k = label.toLowerCase();
        if (!roomMap[k]) roomMap[k] = { roomType: label, hostelMin: null, hostelRaw: '', messMin: null, messRaw: '' };
        roomMap[k].hostelMin = r.annual_fee_min_inr || r.amount_min_inr || null;
        roomMap[k].hostelRaw = r.raw_text || inr(r.annual_fee_min_inr || r.amount_min_inr);
      } else {
        generalHostelMess.push(r);
      }
    }
    for (const r of messRows) {
      const label = String(r.label || '').trim();
      if (roomRegex.test(label)) {
        const k = label.toLowerCase();
        if (!roomMap[k]) roomMap[k] = { roomType: label, hostelMin: null, hostelRaw: '', messMin: null, messRaw: '' };
        roomMap[k].messMin = r.annual_fee_min_inr || r.amount_min_inr || null;
        roomMap[k].messRaw = r.raw_text || inr(r.annual_fee_min_inr || r.amount_min_inr);
      } else {
        generalHostelMess.push(r);
      }
    }

    const roomOrder = ['single', 'double', 'triple', 'four'];
    const roomSharingRows = Object.values(roomMap).sort((a, b) => {
      const ia = roomOrder.findIndex((w) => a.roomType.toLowerCase().includes(w));
      const ib = roomOrder.findIndex((w) => b.roomType.toLowerCase().includes(w));
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    additionalCosts.sort((a, b) => String(a.label || a.fee_type || '').localeCompare(String(b.label || b.fee_type || '')));

    return {
      degreeTuitionGroups,
      roomSharingRows,
      generalHostelMess,
      additionalCosts,
      hasAny: degreeTuitionGroups.length > 0 || roomSharingRows.length > 0 || generalHostelMess.length > 0 || additionalCosts.length > 0,
    };
  }, [data?.fees]);

  // Keep groupedFees alias for tab visibility check
  const groupedFees = feeSections.hasAny ? [['fees', data?.fees || []]] : [];

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.name.trim() || leadForm.phone.replace(/\D/g, '').length < 10) {
      setLeadStatus('Please enter your name and a valid 10-digit mobile number.');
      return;
    }
    setLeadLoading(true);
    setLeadStatus('');
    try {
      await api.post('/leads/', {
        name: leadForm.name.trim(),
        phone: leadForm.phone.trim(),
        email: leadForm.email.trim(),
        stream_interest: `${kind === 'boarding_school' ? 'Boarding School' : 'College'} — ${data?.name || ''}${leadForm.interest ? ` (${leadForm.interest})` : ''}`,
      });
      setLeadStatus('Thank you! A counsellor will call you back shortly.');
      setLeadForm({ name: '', phone: '', email: '', interest: '' });
    } catch {
      setLeadStatus('Could not submit right now. Please try again.');
    } finally {
      setLeadLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0e1b33] text-[#e8f0fb] pb-16 animate-pulse" aria-label="Loading profile">
        <div className="w-full border-b border-[rgba(140,175,235,0.14)] bg-[#0e1b33]/95">
          <div className="w-full px-4 md:px-8">
            <div className="max-w-[1440px] mx-auto flex justify-between items-center py-3">
              <div className="h-8 w-40 rounded-lg bg-[#0c1d36]" />
              <div className="flex gap-2">
                <div className="h-9 w-32 rounded-full bg-[#0c1d36]" />
                <div className="h-9 w-32 rounded-full bg-[#0c1d36]" />
              </div>
            </div>
          </div>
        </div>
        <div className="w-full border-b border-[rgba(140,175,235,0.18)] bg-[#071529] px-4 md:px-8 py-8">
          <div className="max-w-[1440px] mx-auto space-y-5">
            <div className="h-3.5 w-64 rounded bg-[#102647]" />
            <div className="flex items-center gap-5">
              <div className="w-[88px] h-[88px] rounded-2xl bg-[#102647] shrink-0" />
              <div className="space-y-3 flex-1">
                <div className="h-7 w-2/3 max-w-md rounded bg-[#102647]" />
                <div className="h-4 w-1/2 max-w-sm rounded bg-[#0e203c]" />
                <div className="flex gap-2">
                  <div className="h-6 w-24 rounded-full bg-[#102647]" />
                  <div className="h-6 w-24 rounded-full bg-[#102647]" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="w-full px-4 md:px-8 pt-6">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-7">
            <div className="space-y-4">
              <div className="h-11 w-full rounded-xl bg-[#132444] border border-[rgba(140,175,235,0.14)]" />
              <div className="h-52 w-full rounded-2xl bg-[#132444] border border-[rgba(140,175,235,0.14)]" />
              <div className="h-44 w-full rounded-2xl bg-[#132444] border border-[rgba(140,175,235,0.14)]" />
            </div>
            <div className="space-y-4">
              <div className="h-64 w-full rounded-2xl bg-[#132444] border border-[rgba(140,175,235,0.14)]" />
              <div className="h-44 w-full rounded-2xl bg-[#132444] border border-[rgba(140,175,235,0.14)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#0e1b33] text-[#e8f0fb] flex flex-col items-center justify-center gap-4">
        <p className="text-red-400">{error || 'Profile not found'}</p>
        <Link href="/" className="btn">&larr; Back Home</Link>
      </div>
    );
  }

  const initials = (data.popular_name || data.name || 'AQ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase();

  // Resolve Profile Picture (Logo) and Cover Banner from direct fields OR images array
  const logoImg =
    data.logo ||
    data.logo_url ||
    data.images?.find((img: any) => img.kind === 'logo')?.image ||
    data.images?.find((img: any) => img.kind === 'logo')?.url;

  const coverImg =
    data.cover_image ||
    data.cover_image_url ||
    data.images?.find((img: any) => img.kind === 'cover')?.image ||
    data.images?.find((img: any) => img.kind === 'cover')?.url ||
    data.images?.find((img: any) => img.kind !== 'logo')?.image ||
    data.images?.find((img: any) => img.kind !== 'logo')?.url;

  const phoneVal = data.phone || data.contacts?.find((c: any) => c.type === 'phone')?.value;
  const emailVal = data.email || data.contacts?.find((c: any) => c.type === 'email')?.value;
  const examsSummary = Array.from(new Set((data.entrance_exams || []).map((x: any) => x.exam).filter(Boolean))).join(', ');

  const topStats: { label: string; value: string }[] = [];
  if (data.rankings?.length > 0) {
    const r0 = data.rankings[0];
    topStats.push({ label: `${r0.agency} ${r0.category || ''}`.trim(), value: `#${r0.rank}` });
  }
  if (data.highest_package_lpa) topStats.push({ label: 'Highest package', value: `₹${data.highest_package_lpa} LPA` });
  if (data.average_package_lpa) topStats.push({ label: 'Average package', value: `₹${data.average_package_lpa} LPA` });
  if (data.placement_percent) topStats.push({ label: 'Placement rate', value: `${data.placement_percent}%` });
  if (kind === 'boarding_school' && data.annual_fee_min_inr) {
    topStats.push({ label: 'Annual fee from', value: inr(data.annual_fee_min_inr) });
  }
  if (data.established_year) topStats.push({ label: 'Established', value: String(data.established_year) });

  const courseLevels = ['All', ...Array.from(new Set<string>(effectiveCourses.map((c: any) => c.level).filter(Boolean)))];
  const filteredCourses = effectiveCourses.filter(
    (c: any) => courseLevel === 'All' || (c.level || '').toLowerCase() === courseLevel.toLowerCase()
  );

  const filteredCutoffs = (data.cutoffs || []).filter((ct: any) => {
    if (!cutoffQuery.trim()) return true;
    const q = cutoffQuery.toLowerCase();
    return `${ct.course || ''} ${ct.exam || ''} ${ct.category || ''} ${ct.source_table || ''}`.toLowerCase().includes(q);
  });

  const backHref = kind === 'boarding_school' ? '/boarding-schools' : '/colleges';
  const backLabel = kind === 'boarding_school' ? 'Back to boarding schools' : 'Back to colleges';

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('aq_shortlisted_slugs') || '[]');
      if (Array.isArray(saved) && saved.includes(slug)) setShortlisted(true);
    } catch {}
  }, [slug]);

  const toggleShortlist = () => {
    setShortlisted((prev) => {
      const next = !prev;
      try {
        const saved = JSON.parse(localStorage.getItem('aq_shortlisted_slugs') || '[]');
        const set = new Set<string>(Array.isArray(saved) ? saved : []);
        if (next) set.add(slug);
        else set.delete(slug);
        localStorage.setItem('aq_shortlisted_slugs', JSON.stringify(Array.from(set)));
      } catch {}
      return next;
    });
  };

  const fitRibbon = useCallback(() => {
    const hero = heroRef.current;
    const rbx = rbxRef.current;
    const info = infoRef.current;
    if (!hero || !rbx || !info) return;
    if (window.innerWidth <= 720) {
      rbx.style.left = '';
      return;
    }
    const hr = hero.getBoundingClientRect();
    const W = hr.width;
    const H = hr.height;
    if (!W || !H) return;
    const curveX = (yn: number) => {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 14; i++) {
        const m = (lo + hi) / 2;
        if (3 * m * m - 2 * m * m * m < yn) lo = m;
        else hi = m;
      }
      const t = (lo + hi) / 2;
      const u = 1 - t;
      return u * u * u * 0.5389 + 3 * u * u * t * 0.0449 + 3 * u * t * t * 0.3668;
    };
    let L = 0;
    Array.from(info.children).forEach((el) => {
      const r = el.getBoundingClientRect();
      const er = r.right - hr.left;
      const yn = Math.max(0, Math.min(1, (r.bottom - hr.top) / H));
      const x = curveX(yn);
      if (x < 0.99) L = Math.max(L, (er + 10 - x * W) / (1 - x));
    });
    rbx.style.left = Math.max(0, Math.round(L)) + 'px';
  }, []);

  const updateTabIndicator = useCallback((el?: HTMLElement | null) => {
    const tt = tabTrackRef.current;
    const ind = indRef.current;
    if (!tt || !ind) return;
    const target = el || (tt.querySelector('button.on') as HTMLElement | null) || (tt.querySelector('button') as HTMLElement | null);
    if (!target) {
      ind.style.opacity = '0';
      return;
    }
    const r = target.getBoundingClientRect();
    const t = tt.getBoundingClientRect();
    ind.style.opacity = '1';
    ind.style.width = `${r.width}px`;
    ind.style.transform = `translateX(${r.left - t.left}px)`;
  }, []);

  useEffect(() => {
    const run = () => {
      fitRibbon();
      updateTabIndicator();
    };
    run();
    const onResize = () => run();
    window.addEventListener('resize', onResize);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(run).catch(() => {});
    }
    return () => window.removeEventListener('resize', onResize);
  }, [fitRibbon, updateTabIndicator, currentTab, data]);

  const eyebrowText = [
    data.ownership,
    data.institution_type,
    data.established_year ? `Est. ${data.established_year}` : null,
    ...(data.accreditation || []).slice(0, 3),
  ]
    .filter(Boolean)
    .join(' · ');

  const shortDesc = useMemo(() => {
    const raw = String(data.description || '').replace(/\s+/g, ' ').trim();
    if (raw) return raw.length > 185 ? `${raw.slice(0, 185).trim()}…` : raw;
    return `${data.ownership || 'Leading'} ${data.institution_type || 'institution'} in ${[data.city, data.state].filter(Boolean).join(', ')}${data.established_year ? `, established in ${data.established_year}` : ''}.`;
  }, [data.description, data.ownership, data.institution_type, data.city, data.state, data.established_year]);

  const brochureUrl = data.documents?.[0]?.file || data.documents?.[0]?.url || '';

  return (
    <div className="pf-ribbon">
      {/* TOP BAR (48px) */}
      <header className="top">
        <div className="w">
          <Link href="/" className="brand">
            <img src="/logo.png" alt="AdmissionQuest" width={56} height={28} className="h-7 w-auto" />
            <span>
              Admission<b>Quest</b>
            </span>
          </Link>
          <nav>
            <Link className="tl" href={backHref}>
              {backLabel}
            </Link>
          </nav>
        </div>
      </header>

      {/* CARD 2 RIBBON HERO — IDENTICAL SIZES & RESPONSIVENESS ACROSS ALL PROFILES */}
      <section className="hero" ref={heroRef}>
        <div className="w">
          <div className="info" ref={infoRef}>
            <button
              type="button"
              onClick={() => router.back()}
              className="pf-prev rv"
              style={{ '--i': 0 } as React.CSSProperties}
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Previous</span>
            </button>
            {eyebrowText && (
              <p className="eyebrow rv" style={{ '--i': 0 } as React.CSSProperties}>
                {eyebrowText}
              </p>
            )}
            <h1 className="rv" style={{ '--i': 1 } as React.CSSProperties}>
              {data.name}
            </h1>
            {data.rating && (
              <div className="rate rv" style={{ '--i': 2 } as React.CSSProperties}>
                <b>{Number(data.rating).toFixed(1)} ★</b>
              </div>
            )}
            <p className="desc rv" style={{ '--i': 3 } as React.CSSProperties}>
              {shortDesc}
            </p>
            {topStats.length > 0 && (
              <div className="stats rv" style={{ '--i': 4 } as React.CSSProperties}>
                {topStats.slice(0, 3).map((s) => (
                  <div className="st" key={s.label}>
                    <small>{s.label}</small>
                    <b>{s.value}</b>
                  </div>
                ))}
              </div>
            )}
            <div className="acts rv" style={{ '--i': 5 } as React.CSSProperties}>
              <button
                type="button"
                className="b b-sl"
                aria-pressed={shortlisted}
                onClick={toggleShortlist}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.8a4.3 4.3 0 0 1 7.5 2.7c0 5.4-7.5 10-7.5 10z" />
                </svg>
                {shortlisted ? 'Shortlisted' : 'Shortlist'}
              </button>
              <button
                type="button"
                className="b b-dl"
                onClick={() => {
                  if (brochureUrl) {
                    window.open(brochureUrl, '_blank', 'noopener,noreferrer');
                  } else {
                    selectTab(availableTabs.some((t) => t.id === 'campus') ? 'campus' : 'overview');
                  }
                }}
              >
                Brochure
                <svg viewBox="0 0 24 24">
                  <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
                </svg>
              </button>
              <Link
                href={`${backHref}?search=${encodeURIComponent(data.city || '')}`}
                className="b b-cp"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
                </svg>
                Compare
              </Link>
            </div>
            <div className="meta2 rv" style={{ '--i': 6 } as React.CSSProperties}>
              <span style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                <svg className="pin" viewBox="0 0 24 24">
                  <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
                {[data.city, data.state ? `(${data.state})` : null].filter(Boolean).join(' ')}
              </span>
              {data.images?.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    selectTab('campus');
                    setTimeout(() => {
                      document.getElementById('gallery-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 80);
                  }}
                  className="bg-transparent border-0 p-0 text-inherit cursor-pointer hover:text-white inline-flex items-center gap-2"
                  aria-label={`Open Gallery (${data.images.length} photos)`}
                >
                  <span className="thumbs">
                    {[0, 1, 2, 3].map((idx) => {
                      const thumbUrl = data.images[idx]?.image || data.images[idx]?.url;
                      return (
                        <i
                          key={idx}
                          style={
                            thumbUrl
                              ? {
                                  backgroundImage: `url(${thumbUrl})`,
                                  backgroundSize: 'cover',
                                  backgroundPosition: 'center',
                                }
                              : undefined
                          }
                        />
                      );
                    })}
                  </span>
                  <span>Gallery ({data.images.length})</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="art">
          <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
            <defs>
              <clipPath id="d0" clipPathUnits="objectBoundingBox">
                <path d="M 0.5389 0 C 0.0449 0, 0.3668 1, 0 1 L 1 1 L 1 0 Z" />
              </clipPath>
              <clipPath id="d0-mob" clipPathUnits="objectBoundingBox">
                <path d="M 0 0 L 1 0 L 1 0.78 C 0.78 0.96, 0.34 0.98, 0 0.82 Z" />
              </clipPath>
            </defs>
          </svg>

          <div className="rbx" ref={rbxRef}>
            <div className="pic">
              {coverImg ? (
                <img src={coverImg} alt={data.name} className="scene" />
              ) : (
                <svg className="scene" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <defs>
                    <linearGradient id="nsk" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="340">
                      <stop offset="0" stopColor="#071226" />
                      <stop offset=".55" stopColor="#14356f" />
                      <stop offset="1" stopColor="#2c8ba3" />
                    </linearGradient>
                    <linearGradient id="nwt" gradientUnits="userSpaceOnUse" x1="0" y1="340" x2="0" y2="900">
                      <stop offset="0" stopColor="#1b5a78" />
                      <stop offset=".35" stopColor="#0b2646" />
                      <stop offset="1" stopColor="#040c1e" />
                    </linearGradient>
                    <filter id="bl" x="-5%" y="-5%" width="110%" height="110%">
                      <feGaussianBlur stdDeviation="3 6" />
                    </filter>
                    <g id="skl">
                      <rect x="405" y="239" width="64" height="101" fill="#0b1c38" />
                      <rect x="470" y="255" width="65" height="85" fill="#0b1c38" />
                      <rect x="539" y="169" width="65" height="171" fill="#0a1a34" />
                      <rect x="604" y="259" width="42" height="81" fill="#0b1c38" />
                      <rect x="650" y="196" width="36" height="144" fill="#09162e" />
                      <rect x="689" y="132" width="37" height="208" fill="#0b1c38" />
                      <rect x="726" y="192" width="64" height="148" fill="#0a1a34" />
                      <rect x="794" y="244" width="39" height="96" fill="#09162e" />
                      <rect x="837" y="222" width="64" height="118" fill="#09162e" />
                      <rect x="903" y="130" width="34" height="210" fill="#09162e" />
                      <rect x="942" y="126" width="32" height="214" fill="#0b1c38" />
                      <rect x="974" y="143" width="41" height="197" fill="#0a1a34" />
                      <polygon points="628,340 640,60 652,340" fill="#0c1f40" />
                      <rect x="636" y="60" width="8" height="40" fill="#ffd98a" opacity=".9" className="tw" />
                      <rect x="639" y="20" width="2" height="44" fill="#9fd8ff" />
                      <circle cx="640" cy="18" r="4" fill="#ff7a6a" className="tw" />
                    </g>
                  </defs>
                  <rect x="-800" y="-400" width="2600" height="740" fill="url(#nsk)" />
                  <g className="stars">
                    <circle cx="656" cy="106" r="1.3" fill="#fff" opacity="0.5" />
                    <circle cx="732" cy="137" r="0.9" fill="#fff" opacity="0.7" />
                    <circle cx="864" cy="111" r="1.3" fill="#fff" opacity="0.7" />
                    <circle cx="929" cy="161" r="1.3" fill="#fff" opacity="0.9" />
                    <circle cx="764" cy="83" r="0.8" fill="#fff" opacity="0.7" />
                  </g>
                  <rect x="-800" y="340" width="2600" height="900" fill="url(#nwt)" />
                  <use href="#skl" transform="translate(0 680) scale(1 -1)" opacity=".34" filter="url(#bl)" />
                  <g className="ripple" fill="#bfe6ff" opacity=".18">
                    <rect x="480" y="392" width="340" height="2" />
                    <rect x="620" y="450" width="260" height="2" />
                  </g>
                  <use href="#skl" />
                </svg>
              )}
              <span className="shine" />
            </div>

            <svg className="edge" viewBox="0 0 1336 864" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="rbCard2Main" gradientUnits="userSpaceOnUse" x1="1049" y1="0" x2="180" y2="864">
                  <stop offset="0.00" stopColor="#8ae9f4" stopOpacity="0.90" />
                  <stop offset="0.25" stopColor="#48c7db" stopOpacity="0.94" />
                  <stop offset="0.55" stopColor="#2296b4" stopOpacity="0.92" />
                  <stop offset="0.82" stopColor="#115975" stopOpacity="0.88" />
                  <stop offset="1.00" stopColor="#072236" stopOpacity="0.85" />
                </linearGradient>
                <linearGradient id="rbCard2Sub" gradientUnits="userSpaceOnUse" x1="1049" y1="0" x2="340" y2="864">
                  <stop offset="0.00" stopColor="#5cd2e4" stopOpacity="0.55" />
                  <stop offset="0.35" stopColor="#1e809b" stopOpacity="0.72" />
                  <stop offset="0.70" stopColor="#11546e" stopOpacity="0.82" />
                  <stop offset="1.00" stopColor="#072438" stopOpacity="0.80" />
                </linearGradient>
              </defs>
              <path className="rb-dark" d="M 720 0 C 60 0, 490 864, 0 864 C 540 864, 110 18, 720 0 Z" />
              <path className="rb-blade2" d="M 720 0 C 170 35, 590 864, 0 864 C 735 864, 320 95, 720 0 Z" />
              <path className="rb-blade1" d="M 720 0 C 110 18, 540 864, 0 864 C 640 864, 220 55, 720 0 Z" />
              <path className="rb-white" d="M 720 0 C 60 0, 490 864, 0 864 C 504 864, 74 8, 720 0 Z" />
              <path className="ef" pathLength="1000" d="M 720 0 C 165 34, 585 864, 0 864" />
            </svg>

            <svg className="edge-mob" viewBox="0 0 800 550" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="mobTopBlue" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#38a6ea" />
                  <stop offset="1" stopColor="#125ca8" />
                </linearGradient>
                <linearGradient id="mobTopDark" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#0e3c76" />
                  <stop offset="1" stopColor="#061c3d" />
                </linearGradient>
                <linearGradient id="mobWaveBright" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#2ea1e8" />
                  <stop offset="0.55" stopColor="#1467b8" />
                  <stop offset="1" stopColor="#0c3c7a" />
                </linearGradient>
                <linearGradient id="mobWaveDeep" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#124b8a" />
                  <stop offset="0.5" stopColor="#0b2f63" />
                  <stop offset="1" stopColor="#061a3b" />
                </linearGradient>
                <filter id="mobSh" x="-5%" y="-15%" width="110%" height="140%">
                  <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity="0.45" />
                </filter>
              </defs>
              <path d="M 450 0 C 625 25, 760 120, 800 245 L 800 0 Z" fill="url(#mobTopBlue)" opacity="0.9" />
              <path d="M 520 0 C 675 30, 770 115, 800 215 L 800 0 Z" fill="url(#mobTopDark)" opacity="0.96" />
              <path d="M 0 420 C 165 495, 480 530, 800 395 L 800 465 C 510 568, 175 540, 0 485 Z" fill="url(#mobWaveBright)" />
              <path d="M 0 468 C 195 430, 455 575, 800 370 L 800 442 C 510 592, 175 495, 0 508 Z" fill="url(#mobWaveDeep)" filter="url(#mobSh)" />
            </svg>
          </div>
        </div>
      </section>

      {/* STICKY SLIDING TAB BAR */}
      <nav className="tabs" role="tablist" aria-label="Profile sections">
        <div className="sc">
          <div
            className="tabtrack"
            ref={tabTrackRef}
            onMouseLeave={() => updateTabIndicator()}
          >
            <span className="ind" ref={indRef} />
            {availableTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={currentTab === t.id}
                className={currentTab === t.id ? 'on hot' : ''}
                onMouseEnter={(e) => updateTabIndicator(e.currentTarget)}
                onFocus={(e) => updateTabIndicator(e.currentTarget)}
                onClick={(e) => {
                  selectTab(t.id);
                  updateTabIndicator(e.currentTarget);
                }}
              >
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* FORMAL LIGHT-DOSSIER FULL-WIDTH CONTENT AREA ACROSS ALL PROFILES */}
      <div className="pg-wrap">
      <div className="pg">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
          <main role="tabpanel" className="min-w-0 space-y-4">
            {/* TAB 1: OVERVIEW — DISTINCT ABOUT / HIGHLIGHTS / SPECIALTIES CARDS */}
            {currentTab === 'overview' && (
              <>
                {(data.description || data.campus_description) && (
                  <div className="grid grid-cols-1 gap-4">
                    {data.description && (
                      <div className="bg-[#10203d] shadow-lg border border-[rgba(140,175,235,0.18)] border-l-4 border-l-[#3d7bff] rounded-2xl p-6 space-y-2.5">
                        <h2 className="text-lg font-semibold text-white">About {data.popular_name || data.name}</h2>
                        <p className="text-[#cbd5e1] text-[15px] leading-relaxed whitespace-pre-line">
                          {showFullAbout || data.description.length <= 340
                            ? data.description
                            : `${data.description.slice(0, 340).trim()}…`}
                        </p>
                        {data.description.length > 340 && (
                          <button
                            type="button"
                            onClick={() => setShowFullAbout((v) => !v)}
                            className="text-xs font-semibold text-[#35d0c0] hover:underline cursor-pointer"
                          >
                            {showFullAbout ? 'Show Less ▴' : 'Read Full Description ▾'}
                          </button>
                        )}
                      </div>
                    )}
                    {data.campus_description && (
                      <div className="bg-[#10203d] shadow-lg border border-[rgba(140,175,235,0.18)] border-l-4 border-l-[#35d0c0] rounded-2xl p-6 space-y-2.5">
                        <h2 className="text-lg font-semibold text-[#35d0c0]">Campus &amp; Environment</h2>
                        <p className="text-[#cbd5e1] text-[15px] leading-relaxed whitespace-pre-line">
                          {showFullCampusDesc || data.campus_description.length <= 340
                            ? data.campus_description
                            : `${data.campus_description.slice(0, 340).trim()}…`}
                        </p>
                        {data.campus_description.length > 340 && (
                          <button
                            type="button"
                            onClick={() => setShowFullCampusDesc((v) => !v)}
                            className="text-xs font-semibold text-[#35d0c0] hover:underline cursor-pointer"
                          >
                            {showFullCampusDesc ? 'Show Less ▴' : 'Read Full Description ▾'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {data.highlights?.length > 0 && (
                  <div className="bg-gradient-to-br from-[#142a52] via-[#102142] to-[#0c1833] border border-[#3d7bff]/35 rounded-2xl p-5 space-y-3 shadow-xl">
                    <h2 className="text-base font-semibold text-white">Key Highlights</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-3">
                      {data.highlights.map((h: any) => (
                        <div
                          key={h.id}
                          className="pb-2.5 border-b border-[rgba(140,175,235,0.18)]"
                        >
                          <small className="block text-[10px] uppercase tracking-wider text-[#8ea4c8] truncate">
                            {h.label.replace(/_/g, ' ')}
                          </small>
                          <b className="font-semibold text-white text-xs sm:text-sm mt-0.5 block leading-snug">{h.value}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.specialties?.length > 0 && (
                  <div className="bg-gradient-to-br from-[#142a52] via-[#102142] to-[#0c1833] border border-[#3d7bff]/35 rounded-2xl p-5 space-y-3 shadow-xl">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-base font-semibold text-white">Specialties &amp; Key Strengths</h2>
                      <span className="text-[11px] text-[#8ea4c8]">{data.specialties.length} highlights</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-2">
                      {(showAllSpecialties ? data.specialties : data.specialties.slice(0, 6)).map((s: string, i: number) => (
                        <span
                          key={i}
                          className="inline-flex items-start gap-2 py-1 text-xs text-[#cbd5e1]"
                        >
                          <Check className="w-3.5 h-3.5 text-[#35d0c0] shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </span>
                      ))}
                    </div>
                    {data.specialties.length > 6 && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAllSpecialties((v) => !v)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#3d7bff]/18 border border-[#3d7bff]/55 text-[#8db3ff] hover:bg-[#3d7bff]/28 hover:text-white text-xs font-semibold transition cursor-pointer"
                        >
                          {showAllSpecialties
                            ? 'Show Less ▴'
                            : `Read More (+${data.specialties.length - 6} more) ▾`}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* TAB 2: COURSES — SEPARATE TABLE PER DEGREE */}
            {currentTab === 'courses' && coursesByDegree.length > 0 && (
              <div className="space-y-4">
                <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      {data.popular_name || data.name} Courses &amp; Eligibility ({filteredCourses.length})
                    </h2>
                    <p className="text-xs text-[#8ea4c8] mt-0.5">
                      Each degree programme is listed in its own table with intake, eligibility, entrance exams, and tuition fee.
                    </p>
                  </div>
                  {courseLevels.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {courseLevels.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setCourseLevel(lvl)}
                          className={`px-3 py-1 text-xs rounded-full border transition cursor-pointer ${
                            courseLevel === lvl
                              ? 'bg-[#2563eb] border-[#2563eb] text-white'
                              : 'bg-[#0c1a34] border-[rgba(140,175,235,0.18)] text-[#8ea4c8]'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {coursesByDegree.map(([degreeName, degreeRows]) => (
                  <div
                    key={degreeName}
                    className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base md:text-lg font-semibold text-white">
                        {degreeName} Programmes ({degreeRows.length})
                      </h3>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#3d7bff]/15 text-[#8db3ff]">
                        {degreeName}
                      </span>
                    </div>
                    <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#0c1a34] text-[#9db3d3] text-[11px] uppercase tracking-wider border-b border-[rgba(140,175,235,0.18)]">
                            <th className="py-2.5 px-3.5 text-left">Programme / Specialization</th>
                            <th className="py-2.5 px-3.5 text-left">Level</th>
                            <th className="py-2.5 px-3.5 text-left">Duration</th>
                            <th className="py-2.5 px-3.5 text-center">Intake</th>
                            <th className="py-2.5 px-3.5 text-left">Exams Accepted</th>
                            <th className="py-2.5 px-3.5 text-right">Tuition Fee</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {degreeRows.map((c: any) => (
                            <React.Fragment key={c.id}>
                              <tr className="hover:bg-[#14284c]/70">
                                <td className="py-2.5 px-3.5 font-semibold text-white">
                                  {c.display_name || `${c.degree || ''} ${c.specialization || ''}`.trim()}
                                </td>
                                <td className="py-2.5 px-3.5 text-[#9db3d3] whitespace-nowrap">
                                  {c.level || '—'}
                                </td>
                                <td className="py-2.5 px-3.5 text-[#9db3d3] whitespace-nowrap">
                                  {c.duration || '—'}
                                </td>
                                <td className="py-2.5 px-3.5 text-center text-[#cbd5e1] tabular-nums">
                                  {c.seats || '—'}
                                </td>
                                <td className="py-2.5 px-3.5 text-[#9db3d3]">
                                  {(c.exams_accepted || []).length > 0 ? c.exams_accepted.join(', ') : '—'}
                                </td>
                                <td className="py-2.5 px-3.5 text-right font-semibold text-[#35d0c0] whitespace-nowrap tabular-nums">
                                  {c.fee_raw_text || (c.fee_min_inr ? inr(c.fee_min_inr) : 'On request')}
                                </td>
                              </tr>
                              {c.eligibility && (
                                <tr className="bg-[#0c1931]/80">
                                  <td colSpan={6} className="py-2 px-3.5 text-xs text-[#9db3d3] leading-relaxed">
                                    <span className="font-semibold text-white">Eligibility: </span>
                                    {c.eligibility}
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: FEES — SEPARATE TABLES BY DEGREE, HOSTEL & MESS, AND ADDITIONAL COSTS */}
            {currentTab === 'fees' && feeSections.hasAny && (
              <div className="space-y-4">
                {feeSections.degreeTuitionGroups.map(([degreeName, rows]) => (
                  <div
                    key={degreeName}
                    className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold text-white">
                          {data.popular_name || data.name} {degreeName} Fee Structure
                        </h2>
                        <p className="text-xs text-[#8ea4c8] mt-0.5">
                          Tuition and programme fee breakdown for {degreeName} ({rows.length} {rows.length === 1 ? 'entry' : 'entries'}).
                        </p>
                      </div>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#3d7bff]/15 text-[#8db3ff]">
                        {degreeName}
                      </span>
                    </div>
                    <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#0c1a34] text-[#8ea4c8] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Programme / Specialization</th>
                            <th className="py-2.5 px-3.5 text-left">Category</th>
                            <th className="py-2.5 px-3.5 text-left">Duration / Period</th>
                            <th className="py-2.5 px-3.5 text-right">Annual Fee (INR)</th>
                            <th className="py-2.5 px-3.5 text-right">Total / Published Fee (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {rows.map((f: any) => (
                            <tr key={f.id} className="hover:bg-[#0e1d38]/60">
                              <td className="py-2.5 px-3.5 font-medium text-white">{f.label || f.grade_group}</td>
                              <td className="py-2.5 px-3.5 text-[#8ea4c8]">{f.category || 'All'}</td>
                              <td className="py-2.5 px-3.5 text-[#8ea4c8]">
                                {[f.duration_years ? `${f.duration_years} yrs` : null, f.period?.replace(/_/g, ' ')]
                                  .filter(Boolean)
                                  .join(' · ') || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-right tabular-nums text-[#f1f5f9]">
                                {inr(f.annual_fee_min_inr || f.amount_min_inr)}
                              </td>
                              <td className="py-2.5 px-3.5 text-right text-[#35d0c0] font-semibold tabular-nums">
                                {f.raw_text || inr(f.total_fee_min_inr || f.amount_max_inr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {(feeSections.roomSharingRows.length > 0 || feeSections.generalHostelMess.length > 0) && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-4">
                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        {data.popular_name || data.name} Fee Structure — Hostel &amp; Mess Fees
                      </h2>
                      <p className="text-xs text-[#8ea4c8] mt-0.5">
                        Residential room sharing, hostel accommodation, and mess charges:
                      </p>
                    </div>

                    {feeSections.roomSharingRows.length > 0 && (
                      <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                        <table className="w-full border-collapse text-sm">
                          <thead>
                            <tr className="bg-[#0c1a34] text-[#8ea4c8] text-[11px] uppercase tracking-wider">
                              <th className="py-2.5 px-3.5 text-left">Room Type</th>
                              <th className="py-2.5 px-3.5 text-right">Hostel Fees (INR)</th>
                              <th className="py-2.5 px-3.5 text-right">Mess Fees (INR)</th>
                              <th className="py-2.5 px-3.5 text-right">Total Annual Cost (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                            {feeSections.roomSharingRows.map((row) => {
                              const total =
                                row.hostelMin && row.messMin
                                  ? inr(row.hostelMin + row.messMin)
                                  : inr(row.hostelMin || row.messMin);
                              return (
                                <tr key={row.roomType} className="hover:bg-[#0e1d38]/60">
                                  <td className="py-2.5 px-3.5 font-medium text-white">{row.roomType}</td>
                                  <td className="py-2.5 px-3.5 text-right tabular-nums text-[#f1f5f9]">
                                    {row.hostelRaw || '—'}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-right tabular-nums text-[#f1f5f9]">
                                    {row.messRaw || '—'}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-right font-semibold text-[#35d0c0] tabular-nums">
                                    {total}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {feeSections.generalHostelMess.length > 0 && (
                      <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                        <table className="w-full border-collapse text-sm">
                          <thead>
                            <tr className="bg-[#0c1a34] text-[#8ea4c8] text-[11px] uppercase tracking-wider">
                              <th className="py-2.5 px-3.5 text-left">Hostel / Mess Component</th>
                              <th className="py-2.5 px-3.5 text-left">Type</th>
                              <th className="py-2.5 px-3.5 text-left">Period</th>
                              <th className="py-2.5 px-3.5 text-right">Estimated Amount (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                            {feeSections.generalHostelMess.map((f: any) => (
                              <tr key={f.id} className="hover:bg-[#0e1d38]/60">
                                <td className="py-2.5 px-3.5 font-medium text-white">{f.label}</td>
                                <td className="py-2.5 px-3.5 text-[#8ea4c8] capitalize">{f.fee_type}</td>
                                <td className="py-2.5 px-3.5 text-[#8ea4c8] capitalize">{f.period?.replace(/_/g, ' ') || '—'}</td>
                                <td className="py-2.5 px-3.5 text-right font-semibold text-[#35d0c0] tabular-nums">
                                  {f.raw_text || inr(f.amount_min_inr)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {feeSections.additionalCosts.length > 0 && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3">
                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        {data.popular_name || data.name} Fee Structure — Additional Costs
                      </h2>
                      <p className="text-xs text-[#8ea4c8] mt-0.5">
                        In addition to the tuition fees, students should consider the following additional costs:
                      </p>
                    </div>
                    <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#0c1a34] text-[#8ea4c8] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Cost Type</th>
                            <th className="py-2.5 px-3.5 text-left">Category / Period</th>
                            <th className="py-2.5 px-3.5 text-right">Estimated Amount (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {feeSections.additionalCosts.map((f: any) => (
                            <tr key={f.id} className="hover:bg-[#0e1d38]/60">
                              <td className="py-2.5 px-3.5 font-medium text-white">{f.label || f.fee_type?.replace(/_/g, ' ')}</td>
                              <td className="py-2.5 px-3.5 text-[#8ea4c8]">
                                {[f.category && f.category !== 'All' ? f.category : null, f.period?.replace(/_/g, ' ')]
                                  .filter(Boolean)
                                  .join(' · ') || 'Standard'}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-semibold text-[#35d0c0] tabular-nums">
                                {f.raw_text || inr(f.amount_min_inr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: ADMISSIONS — STRUCTURED TABLES */}
            {currentTab === 'admission' && (
              <div className="space-y-4">
                {data.entrance_exams?.length > 0 && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">
                      {data.popular_name || data.name} — Entrance Exams Accepted ({data.entrance_exams.length})
                    </h2>
                    <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#0c1a34] text-[#8ea4c8] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Entrance Exam</th>
                            <th className="py-2.5 px-3.5 text-left">Event / Stage</th>
                            <th className="py-2.5 px-3.5 text-right">Schedule / Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {data.entrance_exams.map((ex: any) => (
                            <tr key={ex.id} className="hover:bg-[#0e1d38]/60">
                              <td className="py-2.5 px-3.5 font-semibold text-white">{ex.exam}</td>
                              <td className="py-2.5 px-3.5 text-[#8ea4c8]">{ex.event || 'Admission / Selection'}</td>
                              <td className="py-2.5 px-3.5 text-right font-medium text-[#35d0c0]">{ex.date_text || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {data.important_dates?.length > 0 && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">
                      {data.popular_name || data.name} — Important Admission Dates ({data.important_dates.length})
                    </h2>
                    <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#0c1a34] text-[#8ea4c8] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Event</th>
                            <th className="py-2.5 px-3.5 text-left">Course / Exam</th>
                            <th className="py-2.5 px-3.5 text-left">Date</th>
                            <th className="py-2.5 px-3.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {data.important_dates.map((dt: any) => (
                            <tr key={dt.id} className="hover:bg-[#0e1d38]/60">
                              <td className="py-2.5 px-3.5 font-medium text-white">{dt.event}</td>
                              <td className="py-2.5 px-3.5 text-[#8ea4c8]">{[dt.course, dt.exam].filter(Boolean).join(' · ') || 'All Programmes'}</td>
                              <td className="py-2.5 px-3.5 text-[#f1f5f9]">{dt.date_text || '—'}</td>
                              <td className="py-2.5 px-3.5 text-right">
                                <span className="px-2.5 py-0.5 text-[11px] rounded-full border border-[rgba(140,175,235,0.26)] text-[#cfe0ff] capitalize">
                                  {dt.status || 'upcoming'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: CUTOFFS — SEPARATE TABLE PER EXAM & YEAR */}
            {currentTab === 'cutoffs' && data.cutoffs?.length > 0 && (() => {
              const deduped = Array.from(
                new Map<string, any>(
                  filteredCutoffs.map((ct: any) => [
                    `${ct.course}|${ct.exam}|${ct.year}|${ct.round}|${ct.category}|${ct.opening_rank}|${ct.closing_rank}`,
                    ct,
                  ])
                ).values()
              );
              const byExamYear: Record<string, any[]> = {};
              for (const ct of deduped) {
                const examLabel = ct.exam && ct.exam.toLowerCase() !== 'general' ? ct.exam : ct.source_table || 'General';
                const groupKey = [examLabel, ct.year].filter(Boolean).join(' · ');
                if (!byExamYear[groupKey]) byExamYear[groupKey] = [];
                byExamYear[groupKey].push(ct);
              }
              return (
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-[#142a52] via-[#102142] to-[#0c1833] border border-[#3d7bff]/35 rounded-2xl p-5 space-y-3 shadow-xl">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-white">Cutoffs ({deduped.length})</h2>
                      <span className="text-xs text-[#8ea4c8]">Grouped by Exam &amp; Year</span>
                    </div>
                    <input
                      value={cutoffQuery}
                      onChange={(e) => setCutoffQuery(e.target.value)}
                      placeholder="Search a branch, exam, or category"
                      aria-label="Search cutoff"
                      className="w-full h-10 px-3.5 text-sm text-[#f1f5f9] bg-[#0c1a34] border border-[rgba(140,175,235,0.18)] rounded-xl outline-none focus:border-[#35d0c0]"
                    />
                  </div>
                  {Object.entries(byExamYear).map(([groupTitle, rows]) => (
                    <div key={groupTitle} className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base md:text-lg font-semibold text-white">{groupTitle} Cutoffs ({rows.length})</h3>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#35d0c0]/15 text-[#35d0c0]">{groupTitle}</span>
                      </div>
                      <div className="overflow-x-auto max-h-[420px] overflow-y-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                        <table className="w-full border-collapse text-sm">
                          <thead className="sticky top-0 bg-[#0c1a34]">
                            <tr className="text-[#8ea4c8] text-[11px] uppercase tracking-wider">
                              <th className="py-2.5 px-3.5 text-left">Programme / Branch</th>
                              <th className="py-2.5 px-3.5 text-left">Round</th>
                              <th className="py-2.5 px-3.5 text-left">Category / Quota</th>
                              <th className="py-2.5 px-3.5 text-right">Opening</th>
                              <th className="py-2.5 px-3.5 text-right">Closing</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                            {rows.slice(0, 100).map((ct: any) => {
                              const prog =
                                ct.course && ct.course !== ct.category
                                  ? ct.course
                                  : ct.source_table || ct.metric_label || 'Overall';
                              return (
                                <tr key={ct.id} className="hover:bg-[#0e1d38]/60">
                                  <td className="py-2.5 px-3.5 text-white font-medium">{prog}</td>
                                  <td className="py-2.5 px-3.5 text-[#8ea4c8]">{ct.round || '—'}</td>
                                  <td className="py-2.5 px-3.5 text-[#cbd5e1]">{[ct.category, ct.quota].filter(Boolean).join(' · ') || '—'}</td>
                                  <td className="py-2.5 px-3.5 text-right tabular-nums">{ct.opening_rank ?? '—'}</td>
                                  <td className="py-2.5 px-3.5 text-right tabular-nums text-[#35d0c0] font-semibold">
                                    {ct.closing_rank ?? '—'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* TAB 6: PLACEMENTS */}
            {currentTab === 'placements' && (
              <div className="space-y-5">
                {(data.highest_package_lpa ||
                  data.average_package_lpa ||
                  data.median_package_lpa ||
                  data.placement_percent ||
                  data.placements?.length > 0) && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-4">
                    <h2 className="text-lg font-semibold text-white">Placement Report</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {data.highest_package_lpa && (
                        <div className="p-4 rounded-xl border border-[rgba(53,208,192,0.3)] bg-[#0c1a34]">
                          <small className="block text-[11px] uppercase text-[#8ea4c8]">Highest package</small>
                          <b className="text-lg font-bold text-[#35d0c0] tabular-nums">₹{data.highest_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.average_package_lpa && (
                        <div className="p-4 rounded-xl border border-[rgba(140,175,235,0.18)] bg-[#0c1a34]">
                          <small className="block text-[11px] uppercase text-[#8ea4c8]">Average package</small>
                          <b className="text-lg font-bold text-white tabular-nums">₹{data.average_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.median_package_lpa && (
                        <div className="p-4 rounded-xl border border-[rgba(140,175,235,0.18)] bg-[#0c1a34]">
                          <small className="block text-[11px] uppercase text-[#8ea4c8]">Median package</small>
                          <b className="text-lg font-bold text-white tabular-nums">₹{data.median_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.placement_percent && (
                        <div className="p-4 rounded-xl border border-[rgba(53,208,192,0.3)] bg-[#0c1a34]">
                          <small className="block text-[11px] uppercase text-[#8ea4c8]">Placement rate</small>
                          <b className="text-lg font-bold text-[#35d0c0] tabular-nums">{data.placement_percent}%</b>
                        </div>
                      )}
                    </div>

                    {data.placements?.length > 0 && (
                      <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                        <table className="w-full border-collapse text-sm">
                          <thead>
                            <tr className="bg-[#0c1a34] text-[#8ea4c8] text-[11px] uppercase tracking-wider">
                              <th className="py-2.5 px-3.5 text-left">Year</th>
                              <th className="py-2.5 px-3.5 text-left">Course</th>
                              <th className="py-2.5 px-3.5 text-right">Highest</th>
                              <th className="py-2.5 px-3.5 text-right">Average</th>
                              <th className="py-2.5 px-3.5 text-right">Median</th>
                              <th className="py-2.5 px-3.5 text-right">Placed %</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                            {data.placements.map((p: any) => (
                              <tr key={p.id}>
                                <td className="py-2.5 px-3.5 tabular-nums">{p.year || '–'}</td>
                                <td className="py-2.5 px-3.5 text-white">{p.course || 'Overall'}</td>
                                <td className="py-2.5 px-3.5 text-right tabular-nums text-[#35d0c0]">
                                  {p.highest_package_lpa ? `₹${p.highest_package_lpa} LPA` : '–'}
                                </td>
                                <td className="py-2.5 px-3.5 text-right tabular-nums">
                                  {p.average_package_lpa ? `₹${p.average_package_lpa} LPA` : '–'}
                                </td>
                                <td className="py-2.5 px-3.5 text-right tabular-nums">
                                  {p.median_package_lpa ? `₹${p.median_package_lpa} LPA` : '–'}
                                </td>
                                <td className="py-2.5 px-3.5 text-right tabular-nums">
                                  {p.placement_percent ? `${p.placement_percent}%` : '–'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {data.recruiters?.length > 0 && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Top Recruiters</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-5 gap-y-2 text-[#cbd5e1]">
                      {data.recruiters.map((r: any) => (
                        <span
                          key={r.id}
                          className="inline-flex items-center gap-2 py-1 text-xs font-medium border-b border-[rgba(140,175,235,0.18)]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#35d0c0] shrink-0" />
                          <span>{r.company_name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 7: RANKINGS, SCHOLARSHIPS & FAQS */}
            {currentTab === 'rankings' && (
              <div className="space-y-5">
                {data.rankings?.length > 0 && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Rankings</h2>
                    <div className="divide-y divide-[rgba(140,175,235,0.14)]">
                      {data.rankings.map((rk: any) => (
                        <div
                          key={rk.id}
                          className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                        >
                          <div>
                            <div className="font-semibold text-white text-sm">{rk.agency}</div>
                            <div className="text-xs text-[#8ea4c8]">{[rk.category, rk.year].filter(Boolean).join(' · ')}</div>
                          </div>
                          <b className="text-xl font-bold text-[#d8b36a] tabular-nums">#{rk.rank}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.scholarships?.length > 0 && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Scholarships</h2>
                    <div className="divide-y divide-[rgba(140,175,235,0.14)]">
                      {data.scholarships.map((sc: any) => (
                        <div
                          key={sc.id}
                          className="py-3 first:pt-0 last:pb-0 space-y-1"
                        >
                          <div className="flex justify-between gap-2">
                            <b className="text-white text-sm">{sc.name}</b>
                            {sc.amount_raw && <span className="text-xs text-[#35d0c0] font-semibold shrink-0">{sc.amount_raw}</span>}
                          </div>
                          {sc.eligibility && <p className="text-xs text-[#cbd5e1] leading-relaxed">{sc.eligibility}</p>}
                          {sc.details && <p className="text-xs text-[#8ea4c8] leading-relaxed">{sc.details}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.faqs?.length > 0 && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-2">
                    <h2 className="text-lg font-semibold text-white mb-2">Frequently Asked Questions</h2>
                    {data.faqs.map((fq: any) => (
                      <details key={fq.id} className="border-b border-[rgba(140,175,235,0.18)] py-3 last:border-0">
                        <summary className="cursor-pointer font-semibold text-sm text-white">{fq.question}</summary>
                        <p className="text-sm text-[#cbd5e1] mt-2 leading-relaxed">{fq.answer}</p>
                      </details>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 8: CAMPUS & CONTACT — ALIGNED GRID CARDS */}
            {currentTab === 'campus' && (
              <div className="space-y-5">
                {data.facilities?.length > 0 && (() => {
                  const seen = new Set<string>();
                  const uniqueFacs = data.facilities.filter((fac: any) => {
                    const key = String(fac.facility || '').trim().toLowerCase();
                    if (!key || seen.has(key)) return false;
                    seen.add(key);
                    return true;
                  });
                  const shortTags = uniqueFacs.filter((fac: any) => String(fac.facility || '').trim().length <= 45);
                  const detailNotes = uniqueFacs.filter(
                    (fac: any) =>
                      String(fac.facility || '').trim().length > 45 ||
                      (fac.description && fac.description.trim().toLowerCase() !== String(fac.facility || '').trim().toLowerCase())
                  );
                  return (
                    <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-white">Campus Facilities</h2>
                        {shortTags.length > 0 && (
                          <span className="text-xs text-[#8ea4c8]">{shortTags.length} facilities available</span>
                        )}
                      </div>
                      {shortTags.length > 0 && (
                        <div className="flex flex-wrap gap-x-5 gap-y-2">
                          {shortTags.map((fac: any) => (
                            <span
                              key={fac.id}
                              className="py-0.5 text-xs font-medium text-[#e2e8f0] inline-flex items-center gap-1.5"
                            >
                              <span className="text-[#35d0c0]">✓</span>
                              <span>{fac.facility}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      {detailNotes.length > 0 && (
                        <div className="pt-2 border-t border-[rgba(140,175,235,0.18)]">
                          <button
                            type="button"
                            onClick={() => setShowFacilityDetails((v) => !v)}
                            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#0c1a34] border border-[rgba(140,175,235,0.18)] hover:border-[#35d0c0]/60 text-sm font-medium text-[#f1f5f9] transition cursor-pointer"
                          >
                            <span>View Detailed Facility Descriptions ({detailNotes.length})</span>
                            <span className="text-[#35d0c0] text-xs font-semibold">
                              {showFacilityDetails ? 'Hide ▴' : 'Expand ▾'}
                            </span>
                          </button>
                          {showFacilityDetails && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                              {detailNotes.map((fac: any) => {
                                const raw = String(fac.facility || '').trim();
                                const firstSpace = raw.indexOf(' ');
                                const title = raw.length > 45 && firstSpace > 0 ? raw.slice(0, firstSpace) : raw;
                                const body = raw.length > 45 && firstSpace > 0 ? raw.slice(firstSpace + 1) : fac.description;
                                return (
                                  <div
                                    key={`note-${fac.id}`}
                                    className="p-3.5 rounded-xl border border-[rgba(140,175,235,0.16)] bg-[#0c1a34] space-y-1"
                                  >
                                    <b className="text-sm text-[#35d0c0] block">{title}</b>
                                    <p className="text-xs text-[#cbd5e1] leading-relaxed">{body}</p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {data.images?.length > 0 && (
                  <div id="gallery-section" className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] border-l-4 border-l-[#35d0c0] rounded-2xl p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-white">Photo Gallery</h2>
                      <span className="text-xs text-[#9db0ca]">Click any photo to view full screen ({data.images.length})</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {data.images.map((img: any, idx: number) => {
                        const src = img.image || img.url;
                        return (
                          <button
                            key={img.id || idx}
                            type="button"
                            onClick={() => setLightboxIdx(idx)}
                            className="group aspect-[4/3] rounded-xl border border-[rgba(140,175,235,0.22)] overflow-hidden bg-[#0b162c] hover:border-[#35d0c0] transition cursor-pointer relative"
                          >
                            <img
                              src={src}
                              alt={data.image_alt_text || `${data.name} ${img.kind || 'campus'}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {data.documents?.length > 0 && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] rounded-2xl shadow-lg p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Documents &amp; Brochures</h2>
                    <div className="flex flex-wrap gap-2.5">
                      {data.documents.map((doc: any) => (
                        <a
                          key={doc.id}
                          href={doc.file || doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-4 py-2 rounded-xl border border-[rgba(53,208,192,0.4)] bg-[#0c1a34] text-xs font-medium text-[#35d0c0]"
                        >
                          {doc.title || 'Download PDF'} ↗
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {(data.address || phoneVal || emailVal || data.website || data.social_links?.length > 0) && (
                  <div className="bg-[#10203d] border border-[rgba(140,175,235,0.22)] border-l-4 border-l-[#3d7bff] rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-white">Contact &amp; Location</h2>
                      <span className="text-xs text-[#35d0c0] font-medium">
                        {[data.city, data.state].filter(Boolean).join(', ')}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                      <div className="bg-[#0b162c]/90 border border-[rgba(140,175,235,0.18)] rounded-xl p-4 divide-y divide-[rgba(140,175,235,0.14)] flex flex-col justify-center">
                        {data.address && (
                          <div className="py-3 first:pt-0 flex items-start gap-3">
                            <span className="w-8 h-8 rounded-lg bg-[#3d7bff]/15 text-[#8db3ff] flex items-center justify-center shrink-0 mt-0.5">
                              <MapPin className="w-4 h-4" />
                            </span>
                            <div>
                              <small className="block text-[10px] uppercase tracking-wider text-[#9db0ca]">Address</small>
                              <b className="text-xs sm:text-sm font-medium text-white leading-relaxed">
                                {[data.address, data.city, data.state, data.pincode].filter(Boolean).join(', ')}
                              </b>
                            </div>
                          </div>
                        )}
                        {phoneVal && (
                          <div className="py-3 flex items-start gap-3">
                            <span className="w-8 h-8 rounded-lg bg-[#35d0c0]/15 text-[#35d0c0] flex items-center justify-center shrink-0 mt-0.5">
                              <Phone className="w-4 h-4" />
                            </span>
                            <div>
                              <small className="block text-[10px] uppercase tracking-wider text-[#9db0ca]">Phone</small>
                              <a href={`tel:${String(phoneVal).split(/[;,]/)[0].trim()}`} className="text-xs sm:text-sm font-medium text-white hover:text-[#35d0c0] transition">
                                {phoneVal}
                              </a>
                            </div>
                          </div>
                        )}
                        {emailVal && (
                          <div className="py-3 flex items-start gap-3">
                            <span className="w-8 h-8 rounded-lg bg-[#3d7bff]/15 text-[#8db3ff] flex items-center justify-center shrink-0 mt-0.5">
                              <Mail className="w-4 h-4" />
                            </span>
                            <div>
                              <small className="block text-[10px] uppercase tracking-wider text-[#9db0ca]">Email</small>
                              <a href={`mailto:${emailVal}`} className="text-xs sm:text-sm font-medium text-[#35d0c0] hover:underline break-all">
                                {emailVal}
                              </a>
                            </div>
                          </div>
                        )}
                        {data.website && (
                          <div className="py-3 flex items-start gap-3">
                            <span className="w-8 h-8 rounded-lg bg-[#d8b36a]/15 text-[#d8b36a] flex items-center justify-center shrink-0 mt-0.5">
                              <Globe className="w-4 h-4" />
                            </span>
                            <div>
                              <small className="block text-[10px] uppercase tracking-wider text-[#9db0ca]">Official Website</small>
                              <a href={data.website} target="_blank" rel="noreferrer" className="text-xs sm:text-sm font-medium text-[#8db3ff] hover:underline break-all">
                                {data.website.replace(/^https?:\/\//, '')} ↗
                              </a>
                            </div>
                          </div>
                        )}
                        {data.social_links?.length > 0 && (
                          <div className="pt-3 flex flex-wrap gap-2">
                            {data.social_links.map((sl: any) => (
                              <a
                                key={sl.id}
                                href={sl.url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1 text-xs rounded-full border border-[rgba(140,175,235,0.22)] bg-[#10203d] text-[#35d0c0] hover:border-[#35d0c0] capitalize transition"
                              >
                                {sl.platform} ↗
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl border border-[rgba(140,175,235,0.18)] overflow-hidden bg-[#0c1a34] min-h-[240px] flex flex-col">
                        {data.latitude && data.longitude ? (
                          <>
                            <iframe
                              title={`${data.name} Map`}
                              className="w-full flex-1 min-h-[200px] border-0"
                              loading="lazy"
                              src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(data.longitude) - 0.02}%2C${Number(data.latitude) - 0.02}%2C${Number(data.longitude) + 0.02}%2C${Number(data.latitude) + 0.02}&layer=mapnik&marker=${data.latitude}%2C${data.longitude}`}
                            />
                            <div className="px-3 py-2 border-t border-[rgba(140,175,235,0.18)] flex justify-between text-xs">
                              <span className="text-[#8ea4c8] tabular-nums">{data.latitude}, {data.longitude}</span>
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${data.latitude},${data.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#35d0c0] hover:underline"
                              >
                                Get Directions ↗
                              </a>
                            </div>
                          </>
                        ) : (
                          <div className="flex-1 flex items-center justify-center p-6 text-sm text-[#8ea4c8]">
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data.name} ${data.city} ${data.state}`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#35d0c0] underline"
                            >
                              Open {data.name} on Google Maps ↗
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </main>

          {/* STICKY RIGHT SIDEBAR */}
          <aside className="lg:sticky lg:top-[116px] space-y-4">
            <form
              onSubmit={handleLeadSubmit}
              className="bg-gradient-to-br from-[#142a52] via-[#102142] to-[#0c1833] border border-[#3d7bff]/35 rounded-2xl p-5 space-y-3 shadow-xl"
            >
              <div>
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.12em] uppercase text-[#35d0c0]">
                  <span className="w-5 h-0.5 bg-gradient-to-r from-[#f59e0b] to-[#38c4d8] rounded-full" />
                  <span>FREE COUNSELLING</span>
                </div>
                <h2 className="text-base font-semibold text-white mt-1.5">
                  {kind === 'boarding_school'
                    ? 'Your next school is one conversation away'
                    : 'Talk to a counsellor'}
                </h2>
                <div className="w-12 h-0.5 bg-gradient-to-r from-[#f59e0b] to-[#3d7bff] rounded-full mt-1.5" />
                <p className="text-xs text-[#9db3d3] mt-2">
                  Share a few details and a counsellor will reach out.
                </p>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#cbd5e1] mb-1">
                    {kind === 'boarding_school' ? 'Parent name' : 'Student name'}
                  </label>
                  <input
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    placeholder="Full name"
                    aria-label="Full name"
                    className="w-full h-9 px-3 text-xs text-[#f1f5f9] bg-[#0c1a34] border border-[rgba(140,175,235,0.26)] rounded-lg outline-none focus:border-[#3d7bff]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#cbd5e1] mb-1">Phone</label>
                    <input
                      value={leadForm.phone}
                      onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                      placeholder="+91"
                      aria-label="Phone"
                      inputMode="tel"
                      className="w-full h-9 px-3 text-xs text-[#f1f5f9] bg-[#0c1a34] border border-[rgba(140,175,235,0.26)] rounded-lg outline-none focus:border-[#3d7bff]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#cbd5e1] mb-1">Email</label>
                    <input
                      type="email"
                      value={leadForm.email}
                      onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                      placeholder="you@email.com"
                      aria-label="Email"
                      className="w-full h-9 px-3 text-xs text-[#f1f5f9] bg-[#0c1a34] border border-[rgba(140,175,235,0.26)] rounded-lg outline-none focus:border-[#3d7bff]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#cbd5e1] mb-1">
                    {kind === 'boarding_school' ? 'Class' : 'Course / Stream'}
                  </label>
                  <select
                    value={leadForm.interest}
                    onChange={(e) => setLeadForm({ ...leadForm, interest: e.target.value })}
                    aria-label={kind === 'boarding_school' ? 'Select class' : 'Select course'}
                    className="w-full h-9 px-3 text-xs text-[#f1f5f9] bg-[#0c1a34] border border-[rgba(140,175,235,0.26)] rounded-lg outline-none focus:border-[#3d7bff]"
                  >
                    <option value="">{kind === 'boarding_school' ? 'Select class' : 'Select course'}</option>
                    {kind === 'boarding_school' ? (
                      <>
                        <option value="Class 1-5">Class 1 - 5</option>
                        <option value="Class 6-8">Class 6 - 8</option>
                        <option value="Class 9-10">Class 9 - 10</option>
                        <option value="Class 11-12">Class 11 - 12</option>
                      </>
                    ) : (
                      <>
                        <option value="B.Tech / B.E.">B.Tech / B.E.</option>
                        <option value="M.Tech / M.E.">M.Tech / M.E.</option>
                        <option value="MBA / PGDM">MBA / PGDM</option>
                        <option value="BBA / B.Com">BBA / B.Com</option>
                        <option value="B.Sc / M.Sc">B.Sc / M.Sc</option>
                        <option value="Other">Other</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <p className="text-[11px] text-[#8ea4c8]">
                By submitting you agree to the <Link href="/#privacy" className="text-[#8db3ff] hover:underline">Privacy Policy</Link> and <Link href="/#terms" className="text-[#8db3ff] hover:underline">Terms</Link>.
              </p>

              <button
                type="submit"
                disabled={leadLoading}
                className="w-full h-10 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] text-white hover:brightness-110 transition cursor-pointer inline-flex items-center justify-center gap-2 shadow-md"
              >
                <span>{leadLoading ? 'Submitting...' : 'Get free counselling'}</span>
                <span>&rarr;</span>
              </button>
              {leadStatus && <p className="text-xs text-[#35d0c0] mt-1">{leadStatus}</p>}
            </form>

            <div className="bg-gradient-to-b from-[#12264a] to-[#0c1a34] border border-[#35d0c0]/28 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-white">Quick facts</h2>
                <span className="w-2 h-2 rounded-full bg-[#35d0c0]" />
              </div>
              <div className="text-xs text-[#9db0ca] divide-y divide-[rgba(140,175,235,0.14)]">
                {[
                  ['Location', [data.city, data.state].filter(Boolean).join(', ')],
                  ['Type', data.ownership],
                  ['Established', data.established_year],
                  ['Exams', examsSummary],
                  ['Boards', kind === 'boarding_school' ? (data.boards || []).join(', ') : ''],
                  ['Phone', phoneVal],
                ]
                  .filter(([, val]) => Boolean(val))
                  .map(([k, val]) => (
                    <div
                      key={String(k)}
                      className="flex justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                    >
                      <span className="text-[#9db0ca] shrink-0">{k}</span>
                      <b className="text-[#f1f5f9] text-right font-semibold">{val}</b>
                    </div>
                  ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
      </div>

      {lightboxIdx !== null && data.images?.[lightboxIdx] && (() => {
        const imgs = data.images;
        const active = imgs[lightboxIdx];
        const src = active.image || active.url;
        const prevImg = () => setLightboxIdx((lightboxIdx - 1 + imgs.length) % imgs.length);
        const nextImg = () => setLightboxIdx((lightboxIdx + 1) % imgs.length);
        return (
          <div
            className="fixed inset-0 z-50 bg-[#040d1a]/92 backdrop-blur-sm flex flex-col items-center justify-center p-4"
            onClick={() => setLightboxIdx(null)}
          >
            <div className="relative max-w-[92vw] max-h-[88vh] flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
              {imgs.length > 1 && (
                <button
                  type="button"
                  onClick={prevImg}
                  aria-label="Previous image"
                  className="w-11 h-11 rounded-full bg-[#112347] border border-[#3d7bff]/60 text-white hover:bg-[#3d7bff] transition flex items-center justify-center shadow-lg shrink-0 cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}
              <div className="relative flex flex-col items-center">
                <img
                  src={src}
                  alt={data.image_alt_text || `${data.name} photo ${lightboxIdx + 1}`}
                  className="max-h-[78vh] max-w-[80vw] rounded-2xl border border-[rgba(140,175,235,0.35)] shadow-2xl object-contain bg-[#0b162c]"
                />
                <div className="mt-3 flex items-center gap-4 text-xs text-[#dbe7ff]">
                  <span className="px-3 py-1 rounded-full bg-[#112347] border border-[rgba(140,175,235,0.25)] font-semibold tabular-nums">
                    {lightboxIdx + 1} / {imgs.length}
                  </span>
                  {imgs.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={prevImg}
                        className="px-3 py-1 rounded-lg bg-[#112347] border border-[rgba(140,175,235,0.25)] hover:border-[#35d0c0] transition cursor-pointer"
                      >
                        &larr; Previous
                      </button>
                      <button
                        type="button"
                        onClick={nextImg}
                        className="px-3 py-1 rounded-lg bg-[#112347] border border-[rgba(140,175,235,0.25)] hover:border-[#35d0c0] transition cursor-pointer"
                      >
                        Next &rarr;
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {imgs.length > 1 && (
                <button
                  type="button"
                  onClick={nextImg}
                  aria-label="Next image"
                  className="w-11 h-11 rounded-full bg-[#112347] border border-[#3d7bff]/60 text-white hover:bg-[#3d7bff] transition flex items-center justify-center shadow-lg shrink-0 cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close gallery"
                className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-[#112347] border border-[rgba(140,175,235,0.4)] text-white hover:bg-red-600 transition flex items-center justify-center shadow-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })()}

      {/* FLOATING HOME BUTTON */}
      <Link
        href="/"
        aria-label="Go to Homepage"
        title="Go to Homepage"
        className="fixed bottom-5 right-5 z-50 w-11 h-11 rounded-full bg-[#0f1f3d] border border-[#3d7bff]/70 text-white shadow-[0_6px_20px_rgba(13,25,48,0.65)] hover:bg-[#3d7bff] hover:scale-105 transition flex items-center justify-center"
      >
        <Home className="w-5 h-5" />
      </Link>
    </div>
  );
};

