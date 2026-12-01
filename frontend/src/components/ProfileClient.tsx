'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { api } from '@/lib/api';

type TabKey = 'overview' | 'courses' | 'fees' | 'admission' | 'cutoffs' | 'placements' | 'rankings' | 'campus';

export const ProfileClient: React.FC<{ kind: 'college' | 'boarding_school'; slug: string; initialData?: any }> = ({
  kind,
  slug,
  initialData,
}) => {
  const [data, setData] = useState<any>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  const [courseLevel, setCourseLevel] = useState('All');
  const [cutoffQuery, setCutoffQuery] = useState('');
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const [showFacilityDetails, setShowFacilityDetails] = useState(false);
  const [showFullAbout, setShowFullAbout] = useState(false);
  const [showFullCampusDesc, setShowFullCampusDesc] = useState(false);

  const [leadForm, setLeadForm] = useState({ name: '', phone: '', email: '' });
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
      const url = new URL(window.location.href);
      url.hash = id;
      window.history.replaceState(null, '', url.toString());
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
        stream_interest: `${kind === 'boarding_school' ? 'Boarding School' : 'College'} — ${data?.name || ''}`,
      });
      setLeadStatus('Thank you! A counsellor will call you back shortly.');
      setLeadForm({ name: '', phone: '', email: '' });
    } catch {
      setLeadStatus('Could not submit right now. Please try again.');
    } finally {
      setLeadLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#040d1a] text-[#e8f0fb] pb-16 animate-pulse" aria-label="Loading profile">
        <div className="w-full border-b border-[rgba(140,175,235,0.14)] bg-[#040d1a]/95">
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
              <div className="h-11 w-full rounded-xl bg-[#08162a] border border-[rgba(140,175,235,0.14)]" />
              <div className="h-52 w-full rounded-2xl bg-[#08162a] border border-[rgba(140,175,235,0.14)]" />
              <div className="h-44 w-full rounded-2xl bg-[#08162a] border border-[rgba(140,175,235,0.14)]" />
            </div>
            <div className="space-y-4">
              <div className="h-64 w-full rounded-2xl bg-[#08162a] border border-[rgba(140,175,235,0.14)]" />
              <div className="h-44 w-full rounded-2xl bg-[#08162a] border border-[rgba(140,175,235,0.14)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#040d1a] text-[#e8f0fb] flex flex-col items-center justify-center gap-4">
        <p className="text-red-400">{error || 'Profile not found'}</p>
        <Link href="/" className="btn">â† Back Home</Link>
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

  return (
    <div className="min-h-screen bg-[#071326] text-[#e8f0fb] text-sm leading-relaxed pb-16 font-sans">
      {/* TOP BAR */}
      <div className="w-full border-b border-[rgba(140,175,235,0.14)] bg-[#040d1a]/95 sticky top-0 z-40 backdrop-blur">
        <div className="w-full px-4 md:px-8">
          <div className="max-w-[1440px] mx-auto flex justify-between items-center gap-2 py-2.5 sm:py-3">
            <Link href="/" className="font-semibold text-base sm:text-lg text-white no-underline flex items-center gap-1.5 sm:gap-2 shrink-0">
              <img src="/logo.png" alt="AdmissionQuest" width={72} height={36} className="h-7 sm:h-8 w-auto" />
              <span className="hidden xs:inline sm:inline">
                Admission<b className="text-[#8db3ff]">Quest</b>
              </span>
            </Link>
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <Link
                href={backHref}
                className="inline-flex items-center h-8 sm:h-9 px-2.5 sm:px-4 rounded-full border border-[rgba(140,175,235,0.25)] text-[11px] sm:text-xs font-medium text-[#e8f0fb] hover:border-[#35d0c0] whitespace-nowrap"
              >
                {backLabel}
              </Link>
              <a
                href="/super-admin"
                className="inline-flex items-center h-8 sm:h-9 px-2.5 sm:px-4 rounded-full text-[11px] sm:text-xs font-semibold text-white bg-gradient-to-br from-[#3d7bff] to-[#2a5fd6] whitespace-nowrap"
              >
                <span className="sm:hidden">Admin</span>
                <span className="hidden sm:inline">Edit in Super Admin</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* HALF-AND-HALF HERO: CONTENT LEFT + CLEAR COVER IMAGE RIGHT */}
      <section className="w-full border-b border-[rgba(140,175,235,0.2)] bg-gradient-to-br from-[#0b1d38] via-[#0e2444] to-[#08162a]">
        <div className="w-full px-4 md:px-8 py-5 md:py-6">
          <div className="max-w-[1440px] mx-auto space-y-4">
            <div className={`grid grid-cols-1 ${coverImg ? 'lg:grid-cols-[1.3fr_1fr]' : ''} gap-5 items-center`}>
              {/* LEFT: IDENTITY + STATS */}
              <div className="space-y-4 min-w-0">
                <div className="inline-flex flex-wrap gap-1.5 items-center text-xs text-[#cfe0ff] bg-[#071326]/70 px-3 py-1 rounded-full border border-white/10">
                  <Link href="/" className="hover:text-[#35d0c0]">Home</Link>
                  <span>/</span>
                  <Link href={backHref} className="hover:text-[#35d0c0]">
                    {kind === 'boarding_school' ? 'Boarding schools' : 'Colleges'}
                  </Link>
                  {data.city && (
                    <>
                      <span>/</span>
                      <Link href={`${backHref}?city=${encodeURIComponent(data.city)}`} className="hover:text-[#35d0c0]">
                        {data.city}
                      </Link>
                    </>
                  )}
                  <span>/</span>
                  <span className="text-white font-medium truncate max-w-[220px]">{data.popular_name || data.name}</span>
                </div>

                <header className="flex items-start gap-4">
                  <div
                    className="w-[72px] h-[72px] rounded-xl grid place-items-center font-bold text-lg border border-[rgba(140,175,235,0.3)] overflow-hidden shrink-0 shadow-md"
                    style={{ background: logoImg ? '#ffffff' : 'linear-gradient(135deg, #12376e, #0a1d3a)' }}
                  >
                    {logoImg ? (
                      <img src={logoImg} alt={`${data.name} logo`} className="w-full h-full object-contain p-1.5" />
                    ) : (
                      <span className="text-white">{initials}</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h1 className="text-xl md:text-2xl font-bold leading-snug text-white">
                      {data.name}
                      {data.popular_name && data.popular_name !== data.name ? ` (${data.popular_name})` : ''}
                    </h1>

                    <div className="flex flex-wrap gap-1.5 my-2">
                      {data.is_verified && (
                        <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full border border-[rgba(53,208,192,0.5)] text-[#35d0c0] bg-[#071326]/80 inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Verified
                        </span>
                      )}
                      {data.ownership && (
                        <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full border border-[rgba(216,179,106,0.5)] text-[#e5c47d] bg-[#071326]/80">
                          {data.ownership}
                        </span>
                      )}
                      {data.institution_type && (
                        <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full border border-[rgba(140,175,235,0.28)] text-[#e8f0fb] bg-[#071326]/80">
                          {data.institution_type}
                        </span>
                      )}
                      {data.established_year && (
                        <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full border border-[rgba(140,175,235,0.28)] text-[#e8f0fb] bg-[#071326]/80">
                          Est. {data.established_year}
                        </span>
                      )}
                      {(data.accreditation || []).length > 0 && (
                        <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full border border-[rgba(140,175,235,0.28)] text-[#cfe0ff] bg-[#071326]/80">
                          {data.accreditation.join(' · ')}
                        </span>
                      )}
                    </div>

                    <div className="text-xs md:text-sm text-[#cbd5e1]">
                      {[data.locality, data.city, data.state, data.country].filter(Boolean).join(', ')}
                      {data.rating ? `  ·  ★ ${data.rating}/5` : ''}
                    </div>
                  </div>
                </header>

                {topStats.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {topStats.slice(0, 5).map((s) => (
                      <div
                        key={s.label}
                        className="px-3 py-2 rounded-xl border border-[rgba(140,175,235,0.22)] bg-[#0b1b33]/90"
                      >
                        <small className="block text-[10px] uppercase tracking-wider text-[#94a3b8] truncate">{s.label}</small>
                        <b className="text-sm md:text-base font-bold text-white mt-0.5 block tabular-nums truncate">{s.value}</b>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* RIGHT: CLEAR, BRIGHT CAMPUS COVER IMAGE */}
              {coverImg && (
                <div className="relative h-[190px] sm:h-[220px] lg:h-[235px] w-full rounded-2xl overflow-hidden border border-[rgba(140,175,235,0.28)] shadow-xl bg-[#0b1b33]">
                  <img
                    src={coverImg}
                    alt={`${data.name} campus`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#071326]/75 to-transparent pointer-events-none" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* STICKY FULL-WIDTH TAB BAR */}
      <nav
        className="sticky top-[57px] z-30 w-full border-b border-[rgba(140,175,235,0.18)] bg-[#061224]/95 backdrop-blur"
        role="tablist"
        aria-label="Profile sections"
      >
        <div className="w-full px-4 md:px-8">
          <div className="max-w-[1440px] mx-auto flex gap-2 overflow-x-auto py-2.5">
            {availableTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={currentTab === t.id}
                onClick={() => selectTab(t.id)}
                className={`flex-none px-4 py-1.5 text-sm font-medium rounded-full border transition cursor-pointer ${
                  currentTab === t.id
                    ? 'text-white bg-[#3d7bff] border-[#3d7bff] shadow-sm'
                    : 'text-[#9db0ca] border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* FULL-WIDTH 2-COLUMN CONTENT AREA (100% FLUID UP TO 1440px) */}
      <div className="w-full px-4 md:px-8 mt-6">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
          <main role="tabpanel" className="min-w-0 space-y-5">
            {/* TAB 1: OVERVIEW — DISTINCT ABOUT / HIGHLIGHTS / SPECIALTIES CARDS */}
            {currentTab === 'overview' && (
              <>
                {(data.description || data.campus_description) && (
                  <div className="grid grid-cols-1 gap-4">
                    {data.description && (
                      <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] border-l-4 border-l-[#3d7bff] rounded-2xl p-6 space-y-2.5">
                        <h2 className="text-lg font-semibold text-white">About {data.popular_name || data.name}</h2>
                        <p className="text-[#c3d0e6] text-[15px] leading-relaxed whitespace-pre-line">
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
                      <div className="bg-[#08162a] border border-[rgba(53,208,192,0.28)] border-l-4 border-l-[#35d0c0] rounded-2xl p-6 space-y-2.5">
                        <h2 className="text-lg font-semibold text-[#35d0c0]">Campus &amp; Environment</h2>
                        <p className="text-[#c3d0e6] text-[15px] leading-relaxed whitespace-pre-line">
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
                  <div className="bg-[#0d1f3a] border border-[rgba(140,175,235,0.22)] rounded-2xl p-5 space-y-3">
                    <h2 className="text-base font-semibold text-white">Key Highlights</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                      {data.highlights.map((h: any) => (
                        <div
                          key={h.id}
                          className="p-2.5 rounded-xl border border-[rgba(140,175,235,0.18)] bg-[#08162a]"
                        >
                          <small className="block text-[10px] uppercase tracking-wider text-[#94a3b8] truncate">
                            {h.label.replace(/_/g, ' ')}
                          </small>
                          <b className="font-semibold text-white text-xs sm:text-sm mt-0.5 block leading-snug">{h.value}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.specialties?.length > 0 && (
                  <div className="bg-[#0d1f3a] border border-[rgba(140,175,235,0.22)] rounded-2xl p-5 space-y-3">
                    <h2 className="text-base font-semibold text-white">Specialties &amp; Key Strengths</h2>
                    <div className="flex flex-wrap gap-2">
                      {data.specialties.map((s: string, i: number) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#08162a] border border-[rgba(140,175,235,0.2)] text-xs text-[#e2e8f0]"
                        >
                          <Check className="w-3.5 h-3.5 text-[#35d0c0] shrink-0" />
                          <span>{s}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: COURSES — SEPARATE TABLE PER DEGREE */}
            {currentTab === 'courses' && coursesByDegree.length > 0 && (
              <div className="space-y-4">
                <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      {data.popular_name || data.name} Courses &amp; Eligibility ({filteredCourses.length})
                    </h2>
                    <p className="text-xs text-[#9db0ca] mt-0.5">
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
                              ? 'bg-[#3d7bff] border-[#3d7bff] text-white'
                              : 'bg-[#040d1a] border-[rgba(140,175,235,0.2)] text-[#9db0ca]'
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
                    className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3"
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
                          <tr className="bg-[#040d1a]/85 text-[#9db0ca] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Programme / Specialization</th>
                            <th className="py-2.5 px-3.5 text-left">Level</th>
                            <th className="py-2.5 px-3.5 text-left">Duration</th>
                            <th className="py-2.5 px-3.5 text-center">Intake</th>
                            <th className="py-2.5 px-3.5 text-left">Exams Accepted</th>
                            <th className="py-2.5 px-3.5 text-left">Eligibility</th>
                            <th className="py-2.5 px-3.5 text-right">Tuition Fee</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {degreeRows.map((c: any) => (
                            <tr key={c.id} className="hover:bg-[#040d1a]/40">
                              <td className="py-2.5 px-3.5 font-medium text-white">
                                {c.display_name || `${c.degree || ''} ${c.specialization || ''}`.trim()}
                              </td>
                              <td className="py-2.5 px-3.5 text-[#9db0ca] whitespace-nowrap">
                                {c.level || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-[#9db0ca] whitespace-nowrap">
                                {c.duration || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-center text-[#c3d0e6] tabular-nums">
                                {c.seats || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-[#9db0ca]">
                                {(c.exams_accepted || []).length > 0 ? c.exams_accepted.join(', ') : '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-xs text-[#c3d0e6] max-w-[260px]">
                                {c.eligibility || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-semibold text-[#35d0c0] whitespace-nowrap tabular-nums">
                                {c.fee_raw_text || (c.fee_min_inr ? inr(c.fee_min_inr) : 'On request')}
                              </td>
                            </tr>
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
                    className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold text-white">
                          {data.popular_name || data.name} {degreeName} Fee Structure
                        </h2>
                        <p className="text-xs text-[#9db0ca] mt-0.5">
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
                          <tr className="bg-[#040d1a]/85 text-[#9db0ca] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Programme / Specialization</th>
                            <th className="py-2.5 px-3.5 text-left">Category</th>
                            <th className="py-2.5 px-3.5 text-left">Duration / Period</th>
                            <th className="py-2.5 px-3.5 text-right">Annual Fee (INR)</th>
                            <th className="py-2.5 px-3.5 text-right">Total / Published Fee (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {rows.map((f: any) => (
                            <tr key={f.id} className="hover:bg-[#040d1a]/40">
                              <td className="py-2.5 px-3.5 font-medium text-white">{f.label || f.grade_group}</td>
                              <td className="py-2.5 px-3.5 text-[#9db0ca]">{f.category || 'All'}</td>
                              <td className="py-2.5 px-3.5 text-[#9db0ca]">
                                {[f.duration_years ? `${f.duration_years} yrs` : null, f.period?.replace(/_/g, ' ')]
                                  .filter(Boolean)
                                  .join(' · ') || '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-right tabular-nums text-[#e8f0fb]">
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
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-4">
                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        {data.popular_name || data.name} Fee Structure — Hostel &amp; Mess Fees
                      </h2>
                      <p className="text-xs text-[#9db0ca] mt-0.5">
                        Residential room sharing, hostel accommodation, and mess charges:
                      </p>
                    </div>

                    {feeSections.roomSharingRows.length > 0 && (
                      <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                        <table className="w-full border-collapse text-sm">
                          <thead>
                            <tr className="bg-[#040d1a]/85 text-[#9db0ca] text-[11px] uppercase tracking-wider">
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
                                <tr key={row.roomType} className="hover:bg-[#040d1a]/40">
                                  <td className="py-2.5 px-3.5 font-medium text-white">{row.roomType}</td>
                                  <td className="py-2.5 px-3.5 text-right tabular-nums text-[#e8f0fb]">
                                    {row.hostelRaw || '—'}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-right tabular-nums text-[#e8f0fb]">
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
                            <tr className="bg-[#040d1a]/85 text-[#9db0ca] text-[11px] uppercase tracking-wider">
                              <th className="py-2.5 px-3.5 text-left">Hostel / Mess Component</th>
                              <th className="py-2.5 px-3.5 text-left">Type</th>
                              <th className="py-2.5 px-3.5 text-left">Period</th>
                              <th className="py-2.5 px-3.5 text-right">Estimated Amount (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                            {feeSections.generalHostelMess.map((f: any) => (
                              <tr key={f.id} className="hover:bg-[#040d1a]/40">
                                <td className="py-2.5 px-3.5 font-medium text-white">{f.label}</td>
                                <td className="py-2.5 px-3.5 text-[#9db0ca] capitalize">{f.fee_type}</td>
                                <td className="py-2.5 px-3.5 text-[#9db0ca] capitalize">{f.period?.replace(/_/g, ' ') || '—'}</td>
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
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        {data.popular_name || data.name} Fee Structure — Additional Costs
                      </h2>
                      <p className="text-xs text-[#9db0ca] mt-0.5">
                        In addition to the tuition fees, students should consider the following additional costs:
                      </p>
                    </div>
                    <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#040d1a]/85 text-[#9db0ca] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Cost Type</th>
                            <th className="py-2.5 px-3.5 text-left">Category / Period</th>
                            <th className="py-2.5 px-3.5 text-right">Estimated Amount (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {feeSections.additionalCosts.map((f: any) => (
                            <tr key={f.id} className="hover:bg-[#040d1a]/40">
                              <td className="py-2.5 px-3.5 font-medium text-white">{f.label || f.fee_type?.replace(/_/g, ' ')}</td>
                              <td className="py-2.5 px-3.5 text-[#9db0ca]">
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
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">
                      {data.popular_name || data.name} — Entrance Exams Accepted ({data.entrance_exams.length})
                    </h2>
                    <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#040d1a]/85 text-[#9db0ca] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Entrance Exam</th>
                            <th className="py-2.5 px-3.5 text-left">Event / Stage</th>
                            <th className="py-2.5 px-3.5 text-right">Schedule / Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {data.entrance_exams.map((ex: any) => (
                            <tr key={ex.id} className="hover:bg-[#040d1a]/40">
                              <td className="py-2.5 px-3.5 font-semibold text-white">{ex.exam}</td>
                              <td className="py-2.5 px-3.5 text-[#9db0ca]">{ex.event || 'Admission / Selection'}</td>
                              <td className="py-2.5 px-3.5 text-right font-medium text-[#35d0c0]">{ex.date_text || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {data.important_dates?.length > 0 && (
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">
                      {data.popular_name || data.name} — Important Admission Dates ({data.important_dates.length})
                    </h2>
                    <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#040d1a]/85 text-[#9db0ca] text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Event</th>
                            <th className="py-2.5 px-3.5 text-left">Course / Exam</th>
                            <th className="py-2.5 px-3.5 text-left">Date</th>
                            <th className="py-2.5 px-3.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(140,175,235,0.14)]">
                          {data.important_dates.map((dt: any) => (
                            <tr key={dt.id} className="hover:bg-[#040d1a]/40">
                              <td className="py-2.5 px-3.5 font-medium text-white">{dt.event}</td>
                              <td className="py-2.5 px-3.5 text-[#9db0ca]">{[dt.course, dt.exam].filter(Boolean).join(' · ') || 'All Programmes'}</td>
                              <td className="py-2.5 px-3.5 text-[#e8f0fb]">{dt.date_text || '—'}</td>
                              <td className="py-2.5 px-3.5 text-right">
                                <span className="px-2.5 py-0.5 text-[11px] rounded-full border border-[rgba(140,175,235,0.25)] text-[#cfe0ff] capitalize">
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
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-white">Cutoffs ({deduped.length})</h2>
                      <span className="text-xs text-[#9db0ca]">Grouped by Exam &amp; Year</span>
                    </div>
                    <input
                      value={cutoffQuery}
                      onChange={(e) => setCutoffQuery(e.target.value)}
                      placeholder="Search a branch, exam, or category"
                      aria-label="Search cutoff"
                      className="w-full h-10 px-3.5 text-sm text-[#e8f0fb] bg-[#040d1a] border border-[rgba(140,175,235,0.22)] rounded-xl outline-none focus:border-[#35d0c0]"
                    />
                  </div>
                  {Object.entries(byExamYear).map(([groupTitle, rows]) => (
                    <div key={groupTitle} className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base md:text-lg font-semibold text-white">{groupTitle} Cutoffs ({rows.length})</h3>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#35d0c0]/15 text-[#35d0c0]">{groupTitle}</span>
                      </div>
                      <div className="overflow-x-auto max-h-[420px] overflow-y-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                        <table className="w-full border-collapse text-sm">
                          <thead className="sticky top-0 bg-[#040d1a]">
                            <tr className="text-[#9db0ca] text-[11px] uppercase tracking-wider">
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
                                <tr key={ct.id} className="hover:bg-[#040d1a]/40">
                                  <td className="py-2.5 px-3.5 text-white font-medium">{prog}</td>
                                  <td className="py-2.5 px-3.5 text-[#9db0ca]">{ct.round || '—'}</td>
                                  <td className="py-2.5 px-3.5 text-[#c3d0e6]">{[ct.category, ct.quota].filter(Boolean).join(' · ') || '—'}</td>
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
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-semibold text-white">Placement Report</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {data.highest_package_lpa && (
                        <div className="p-4 rounded-xl border border-[rgba(53,208,192,0.3)] bg-[#040d1a]">
                          <small className="block text-[11px] uppercase text-[#9db0ca]">Highest package</small>
                          <b className="text-lg font-bold text-[#35d0c0] tabular-nums">₹{data.highest_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.average_package_lpa && (
                        <div className="p-4 rounded-xl border border-[rgba(140,175,235,0.2)] bg-[#040d1a]">
                          <small className="block text-[11px] uppercase text-[#9db0ca]">Average package</small>
                          <b className="text-lg font-bold text-white tabular-nums">₹{data.average_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.median_package_lpa && (
                        <div className="p-4 rounded-xl border border-[rgba(140,175,235,0.2)] bg-[#040d1a]">
                          <small className="block text-[11px] uppercase text-[#9db0ca]">Median package</small>
                          <b className="text-lg font-bold text-white tabular-nums">₹{data.median_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.placement_percent && (
                        <div className="p-4 rounded-xl border border-[rgba(53,208,192,0.3)] bg-[#040d1a]">
                          <small className="block text-[11px] uppercase text-[#9db0ca]">Placement rate</small>
                          <b className="text-lg font-bold text-[#35d0c0] tabular-nums">{data.placement_percent}%</b>
                        </div>
                      )}
                    </div>

                    {data.placements?.length > 0 && (
                      <div className="overflow-x-auto border border-[rgba(140,175,235,0.18)] rounded-xl">
                        <table className="w-full border-collapse text-sm">
                          <thead>
                            <tr className="bg-[#040d1a]/80 text-[#9db0ca] text-[11px] uppercase tracking-wider">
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
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Top Recruiters</h2>
                    <div className="flex flex-wrap gap-2">
                      {data.recruiters.map((r: any) => (
                        <span
                          key={r.id}
                          className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[rgba(140,175,235,0.2)] bg-[#040d1a]"
                        >
                          {r.company_name}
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
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Rankings</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {data.rankings.map((rk: any) => (
                        <div
                          key={rk.id}
                          className="p-4 rounded-xl border border-[rgba(216,179,106,0.3)] bg-[#040d1a] flex items-center justify-between"
                        >
                          <div>
                            <div className="font-semibold text-white text-sm">{rk.agency}</div>
                            <div className="text-xs text-[#9db0ca]">{[rk.category, rk.year].filter(Boolean).join(' · ')}</div>
                          </div>
                          <b className="text-2xl font-bold text-[#d8b36a] tabular-nums">#{rk.rank}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.scholarships?.length > 0 && (
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Scholarships</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {data.scholarships.map((sc: any) => (
                        <div
                          key={sc.id}
                          className="p-4 rounded-xl border border-[rgba(140,175,235,0.18)] bg-[#040d1a] space-y-1.5"
                        >
                          <div className="flex justify-between gap-2">
                            <b className="text-white text-sm">{sc.name}</b>
                            {sc.amount_raw && <span className="text-xs text-[#35d0c0] font-semibold shrink-0">{sc.amount_raw}</span>}
                          </div>
                          {sc.eligibility && <p className="text-xs text-[#c3d0e6] leading-relaxed">{sc.eligibility}</p>}
                          {sc.details && <p className="text-xs text-[#9db0ca] leading-relaxed">{sc.details}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.faqs?.length > 0 && (
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-2">
                    <h2 className="text-lg font-semibold text-white mb-2">Frequently Asked Questions</h2>
                    {data.faqs.map((fq: any) => (
                      <details key={fq.id} className="border-b border-[rgba(140,175,235,0.14)] py-3 last:border-0">
                        <summary className="cursor-pointer font-semibold text-sm text-white">{fq.question}</summary>
                        <p className="text-sm text-[#c3d0e6] mt-2 leading-relaxed">{fq.answer}</p>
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
                    <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-white">Campus Facilities</h2>
                        {shortTags.length > 0 && (
                          <span className="text-xs text-[#9db0ca]">{shortTags.length} facilities available</span>
                        )}
                      </div>
                      {shortTags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {shortTags.map((fac: any) => (
                            <span
                              key={fac.id}
                              className="px-3 py-1.5 text-xs font-medium rounded-full border border-[rgba(140,175,235,0.18)] bg-[#040d1a] text-[#e8f0fb] inline-flex items-center gap-1.5"
                            >
                              <span className="text-[#35d0c0]">✓</span>
                              <span>{fac.facility}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      {detailNotes.length > 0 && (
                        <div className="pt-2 border-t border-[rgba(140,175,235,0.14)]">
                          <button
                            type="button"
                            onClick={() => setShowFacilityDetails((v) => !v)}
                            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#040d1a]/80 border border-[rgba(140,175,235,0.2)] hover:border-[#35d0c0]/60 text-sm font-medium text-[#e8f0fb] transition cursor-pointer"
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
                                    className="p-3.5 rounded-xl border border-[rgba(140,175,235,0.16)] bg-[#040d1a]/85 space-y-1"
                                  >
                                    <b className="text-sm text-[#35d0c0] block">{title}</b>
                                    <p className="text-xs text-[#c3d0e6] leading-relaxed">{body}</p>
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
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Photo Gallery</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {data.images.map((img: any) => {
                        const src = img.image || img.url;
                        return (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => setLightboxImg(src)}
                            className="aspect-[4/3] rounded-xl border border-[rgba(140,175,235,0.2)] overflow-hidden bg-[#040d1a] hover:border-[#35d0c0] transition"
                          >
                            <img
                              src={src}
                              alt={data.image_alt_text || `${data.name} ${img.kind || 'campus'}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {data.documents?.length > 0 && (
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-3">
                    <h2 className="text-lg font-semibold text-white">Documents &amp; Brochures</h2>
                    <div className="flex flex-wrap gap-2.5">
                      {data.documents.map((doc: any) => (
                        <a
                          key={doc.id}
                          href={doc.file || doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-4 py-2 rounded-xl border border-[rgba(53,208,192,0.4)] bg-[#040d1a] text-xs font-medium text-[#35d0c0]"
                        >
                          {doc.title || 'Download PDF'} ↗
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {(data.address || phoneVal || emailVal || data.website || data.social_links?.length > 0) && (
                  <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-semibold text-white">Contact &amp; Location</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="grid grid-cols-1 gap-2.5">
                        {data.address && (
                          <div className="p-3.5 border border-[rgba(140,175,235,0.16)] rounded-xl bg-[#040d1a]">
                            <small className="block text-[11px] uppercase text-[#9db0ca]">Address</small>
                            <b className="text-sm font-medium text-white">
                              {[data.address, data.city, data.state, data.pincode].filter(Boolean).join(', ')}
                            </b>
                          </div>
                        )}
                        {phoneVal && (
                          <div className="p-3.5 border border-[rgba(140,175,235,0.16)] rounded-xl bg-[#040d1a]">
                            <small className="block text-[11px] uppercase text-[#9db0ca]">Phone</small>
                            <b className="text-sm font-medium text-white">{phoneVal}</b>
                          </div>
                        )}
                        {emailVal && (
                          <div className="p-3.5 border border-[rgba(140,175,235,0.16)] rounded-xl bg-[#040d1a]">
                            <small className="block text-[11px] uppercase text-[#9db0ca]">Email</small>
                            <a href={`mailto:${emailVal}`} className="text-sm font-medium text-[#35d0c0] break-all">
                              {emailVal}
                            </a>
                          </div>
                        )}
                        {data.website && (
                          <div className="p-3.5 border border-[rgba(140,175,235,0.16)] rounded-xl bg-[#040d1a]">
                            <small className="block text-[11px] uppercase text-[#9db0ca]">Website</small>
                            <a href={data.website} target="_blank" rel="noreferrer" className="text-sm font-medium text-[#35d0c0] break-all">
                              {data.website.replace(/^https?:\/\//, '')}
                            </a>
                          </div>
                        )}
                        {data.social_links?.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {data.social_links.map((sl: any) => (
                              <a
                                key={sl.id}
                                href={sl.url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1 text-xs rounded-full border border-[rgba(140,175,235,0.2)] bg-[#040d1a] text-[#35d0c0] capitalize"
                              >
                                {sl.platform} ↗
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl border border-[rgba(140,175,235,0.18)] overflow-hidden bg-[#040d1a] min-h-[240px] flex flex-col">
                        {data.latitude && data.longitude ? (
                          <>
                            <iframe
                              title={`${data.name} Map`}
                              className="w-full flex-1 min-h-[200px] border-0"
                              loading="lazy"
                              src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(data.longitude) - 0.02}%2C${Number(data.latitude) - 0.02}%2C${Number(data.longitude) + 0.02}%2C${Number(data.latitude) + 0.02}&layer=mapnik&marker=${data.latitude}%2C${data.longitude}`}
                            />
                            <div className="px-3 py-2 border-t border-[rgba(140,175,235,0.14)] flex justify-between text-xs">
                              <span className="text-[#9db0ca] tabular-nums">{data.latitude}, {data.longitude}</span>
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
                          <div className="flex-1 flex items-center justify-center p-6 text-sm text-[#9db0ca]">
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

          {/* STICKY RIGHT SIDEBAR (320px) */}
          <aside className="lg:sticky lg:top-[116px] space-y-4">
            <form
              onSubmit={handleLeadSubmit}
              className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-5"
            >
              <h2 className="text-base font-semibold text-white">Talk to a counsellor</h2>
              <p className="text-xs text-[#9db0ca] mt-1 mb-3">Free guidance on admission, fees and cutoffs.</p>
              <input
                value={leadForm.name}
                onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                placeholder="Full name"
                aria-label="Full name"
                className="w-full h-10 px-3.5 mb-2.5 text-sm text-[#e8f0fb] bg-[#040d1a] border border-[rgba(140,175,235,0.2)] rounded-xl outline-none focus:border-[#35d0c0]"
              />
              <input
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                placeholder="Mobile number"
                aria-label="Mobile number"
                inputMode="tel"
                className="w-full h-10 px-3.5 mb-2.5 text-sm text-[#e8f0fb] bg-[#040d1a] border border-[rgba(140,175,235,0.2)] rounded-xl outline-none focus:border-[#35d0c0]"
              />
              <input
                type="email"
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                placeholder="Email"
                aria-label="Email"
                className="w-full h-10 px-3.5 mb-3 text-sm text-[#e8f0fb] bg-[#040d1a] border border-[rgba(140,175,235,0.2)] rounded-xl outline-none focus:border-[#35d0c0]"
              />
              <button
                type="submit"
                disabled={leadLoading}
                className="w-full h-10 rounded-full text-sm font-semibold text-white bg-gradient-to-br from-[#3d7bff] to-[#2a5fd6] cursor-pointer"
              >
                {leadLoading ? 'Submitting...' : 'Get free guidance'}
              </button>
              {leadStatus && <p className="text-xs text-[#35d0c0] mt-2">{leadStatus}</p>}
              <p className="text-xs text-[#9db0ca] mt-2">No spam. A counsellor will call you back.</p>
            </form>

            <div className="bg-[#08162a] border border-[rgba(140,175,235,0.2)] rounded-2xl p-5">
              <h2 className="text-base font-semibold text-white mb-2">Quick facts</h2>
              <div className="text-xs text-[#9db0ca]">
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
                      className="flex justify-between gap-2.5 py-2 border-b border-[rgba(140,175,235,0.14)] last:border-0"
                    >
                      <span>{k}</span>
                      <b className="text-[#e8f0fb] text-right">{val}</b>
                    </div>
                  ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <img src={lightboxImg} alt="Gallery preview" className="max-h-[88vh] max-w-[92vw] rounded-xl border border-[rgba(140,175,235,0.3)]" />
        </div>
      )}
    </div>
  );
};

