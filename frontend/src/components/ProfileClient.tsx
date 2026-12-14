'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BarChart3, BookOpen, Briefcase, Check, ChevronLeft, ChevronRight, Eye, Globe, Home, IndianRupee, Landmark, Mail, MapPin, Phone, Star, Trophy, X } from 'lucide-react';
import { api, getStoredUser } from '@/lib/api';
import { FavouriteAuthModal } from '@/components/FavouriteAuthModal';
import { TicketCard } from './TicketCard';
import { SiteFooter } from './SiteFooter';
import { ProfileReviewsSection } from './ProfileReviewsSection';
import { PortalLoadingLogo } from './PortalLoadingLogo';
import '@/styles/profile-ribbon.css';

type TabKey = string;

function cleanText(raw?: string | null): string {
  if (!raw) return '';
  return String(raw)
    .replace(/ðŸ[\u0080-\uFFFF]{1,3}/g, '')
    .replace(/â[\u0080-\uFFFF]{1,3}/g, ' ')
    .replace(/Â/g, '')
    .replace(/[\u200B-\u200D\uFEFF\uFFFD]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const inFlightTrackViews = new Map<string, Promise<number | null>>();

const TAB_ICONS: Record<TabKey, React.ReactNode> = {
  overview: <Home className="w-3.5 h-3.5 shrink-0" />,
  courses: <BookOpen className="w-3.5 h-3.5 shrink-0" />,
  fees: <IndianRupee className="w-3.5 h-3.5 shrink-0" />,
  admission: <Landmark className="w-3.5 h-3.5 shrink-0" />,
  cutoffs: <BarChart3 className="w-3.5 h-3.5 shrink-0" />,
  placements: <Briefcase className="w-3.5 h-3.5 shrink-0" />,
  rankings: <Trophy className="w-3.5 h-3.5 shrink-0" />,
  scholarships: <Landmark className="w-3.5 h-3.5 shrink-0" />,
  reviews: <Star className="w-3.5 h-3.5 shrink-0" />,
  campus: <MapPin className="w-3.5 h-3.5 shrink-0" />,
};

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
  const [showFullAbout, setShowFullAbout] = useState(true);
  const [showFullCampusDesc, setShowFullCampusDesc] = useState(true);
  const [openProfileFaq, setOpenProfileFaq] = useState<number | string | null>(null);
  const [showAllSpecialties, setShowAllSpecialties] = useState(false);
  const [shortlisted, setShortlisted] = useState(false);
  const [showFavAuth, setShowFavAuth] = useState(false);
  const [viewCount, setViewCount] = useState<number>(initialData?.view_count ?? 0);
  const [similarItems, setSimilarItems] = useState<any[]>([]);
  const [recommendedItems, setRecommendedItems] = useState<any[]>([]);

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
      .then((res) => {
        setData(res.data);
        if (typeof res.data?.view_count === 'number') setViewCount(res.data.view_count);
      })
      .catch(() => setError('Institution profile not found.'))
      .finally(() => setLoading(false));
  }, [kind, slug, initialData]);

  // Track recently viewed institutions in localStorage for personalized recommendations
  useEffect(() => {
    if (typeof window !== 'undefined' && data?.id) {
      try {
        const key = kind === 'boarding_school' ? 'aq_viewed_schools' : 'aq_viewed_colleges';
        const prev = (localStorage.getItem(key) || '').split(',').filter(Boolean);
        const next = [String(data.id), ...prev.filter((x) => x !== String(data.id))].slice(0, 10);
        localStorage.setItem(key, next.join(','));
      } catch {}
    }
  }, [kind, data?.id]);

  // Record unique daily view via first-party proxy (httpOnly vid cookie + hashed IP daily cap)
  useEffect(() => {
    if (!slug) return;
    let active = true;
    const visitKey = `${kind}:${slug}`;

    let reqPromise = inFlightTrackViews.get(visitKey);
    if (!reqPromise) {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const token =
          localStorage.getItem('aq_admin_access_token') ||
          localStorage.getItem('aq_owner_access_token') ||
          localStorage.getItem('aq_access_token');
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
      } catch {}

      reqPromise = fetch('/api/track-view', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers,
        body: JSON.stringify({ kind, slug }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => (res && typeof res.view_count === 'number' ? res.view_count : null))
        .catch(() => null)
        .finally(() => {
          setTimeout(() => {
            inFlightTrackViews.delete(visitKey);
          }, 1500);
        });
      inFlightTrackViews.set(visitKey, reqPromise);
    }

    reqPromise.then((nextCount) => {
      if (active && typeof nextCount === 'number') {
        setViewCount(nextCount);
      }
    });

    return () => {
      active = false;
    };
  }, [kind, slug]);

  // Fetch Similar Colleges/Schools (strictly 6 from the same region: city first, then same state) and Recommended
  useEffect(() => {
    if (!data) return;
    const basePath = kind === 'boarding_school' ? '/boarding-schools/' : '/colleges/';
    const cityEp = data.city
      ? `${basePath}?city=${encodeURIComponent(data.city)}&page_size=8`
      : null;
    const stateEp = data.state
      ? `${basePath}?state=${encodeURIComponent(data.state)}&page_size=8`
      : null;

    Promise.all([
      cityEp ? api.get(cityEp).catch(() => ({ data: { results: [] } })) : Promise.resolve({ data: { results: [] } }),
      stateEp ? api.get(stateEp).catch(() => ({ data: { results: [] } })) : Promise.resolve({ data: { results: [] } }),
      api.get('/sections/homepage/').catch(() => ({ data: null })),
    ]).then(([cityRes, stateRes, hpRes]) => {
      const cityList = (cityRes.data?.results || cityRes.data || []).filter((x: any) => x.slug !== slug);
      const stateList = (stateRes.data?.results || stateRes.data || []).filter((x: any) => x.slug !== slug);
      const seen = new Set<string>();
      const regional: any[] = [];
      for (const item of [...cityList, ...stateList]) {
        if (!item?.slug || seen.has(item.slug)) continue;
        seen.add(item.slug);
        regional.push(item);
        if (regional.length >= 6) break;
      }
      setSimilarItems(regional);

      const recEntries = (hpRes.data?.recommended || [])
        .map((r: any) => (kind === 'boarding_school' ? r.boarding_school_data : r.college_data))
        .filter((x: any) => x && x.slug !== slug);
      setRecommendedItems(recEntries.slice(0, 3));
    });
  }, [data, kind, slug]);

  const inr = (n?: number | null) => (n == null ? '–' : `₹${Number(n).toLocaleString('en-IN')}`);

  const availableTabs = useMemo(() => {
    if (!data) return [];
    const list: { id: TabKey; label: string; show: boolean }[] =
      kind === 'boarding_school'
        ? [
            { id: 'overview', label: 'Overview', show: true },
            { id: 'fees', label: 'Fees', show: Boolean(data.fees?.length) },
            {
              id: 'admission',
              label: 'Admissions',
              show: Boolean(
                data.admission_steps?.length ||
                  data.documents_required?.length ||
                  data.urgent_dates?.length ||
                  data.deadline_date ||
                  data.application_fee
              ),
            },
            {
              id: 'rankings',
              label: 'Results & FAQs',
              show: Boolean(
                data.faqs?.length ||
                  (data.show_results && data.results?.length) ||
                  data.alumni?.length ||
                  data.awards?.length ||
                  data.reviews_list?.length
              ),
            },
            { id: 'reviews', label: 'Reviews', show: true },
            {
              id: 'campus',
              label: 'Campus & Contact',
              show: Boolean(
                data.facilities?.length ||
                  data.images?.length ||
                  data.videos?.length ||
                  data.address ||
                  data.website ||
                  data.social_links?.length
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
              label: data.section_headings?.rankings || 'Rankings & FAQs',
              show: Boolean(data.rankings?.length || data.faqs?.length),
            },
            {
              id: 'scholarships',
              label: data.section_headings?.scholarships || 'Scholarships',
              show: Boolean(data.scholarships?.length),
            },
            {
              id: 'reviews',
              label: data.section_headings?.reviews || 'Reviews',
              show: true,
            },
            {
              id: 'campus',
              label: data.section_headings?.campus || 'Campus & Contact',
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
    const customList = Array.isArray(data.custom_tabs)
      ? data.custom_tabs
          .filter((ct: any) => ct && ct.key && ct.label)
          .map((ct: any) => ({ id: `custom_${ct.key}`, label: ct.label, show: true }))
      : [];
    return [...list.filter((t) => t.show), ...customList].map((t) => ({
      ...t,
      label: data.section_headings?.[t.id] || t.label,
    }));
  }, [data, kind]);

  const currentTab: TabKey = availableTabs.some((t) => t.id === activeTab) ? activeTab : 'overview';

  const selectTab = (id: TabKey) => {
    setActiveTab(id);
    if (typeof window !== 'undefined') {
      const basePath = kind === 'boarding_school' ? `/boarding-school/${slug}` : `/college/${slug}`;
      const nextPath = id === 'overview' ? basePath : `${basePath}-${id}`;
      window.history.replaceState(null, '', nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

  // Separate fees strictly by fee_type (and per Degree for tuition) so no fee fields ever mix
  const feeSections = useMemo(() => {
    const raw = data?.fees || [];
    const degreeTuition: Record<string, any[]> = {};
    const boardingRows: any[] = [];
    const hostelRows: any[] = [];
    const messRows: any[] = [];
    const applicationRows: any[] = [];
    const examRows: any[] = [];
    const securityRows: any[] = [];
    const registrationRows: any[] = [];
    const otherRows: any[] = [];

    for (const f of raw) {
      const ft = String(f.fee_type || 'other').toLowerCase().trim();
      if (ft === 'tuition') {
        const key = extractDegreeKey(f.label || f.grade_group || 'Other Programmes');
        if (!degreeTuition[key]) degreeTuition[key] = [];
        degreeTuition[key].push(f);
      } else if (ft === 'boarding') {
        boardingRows.push(f);
      } else if (ft === 'hostel') {
        hostelRows.push(f);
      } else if (ft === 'mess') {
        messRows.push(f);
      } else if (ft === 'application') {
        applicationRows.push(f);
      } else if (ft === 'exam') {
        examRows.push(f);
      } else if (ft === 'security_deposit') {
        securityRows.push(f);
      } else if (ft === 'registration') {
        registrationRows.push(f);
      } else {
        otherRows.push(f);
      }
    }

    const sortByLabel = (arr: any[]) =>
      [...arr].sort((a, b) => String(a.label || a.grade_group || '').localeCompare(String(b.label || b.grade_group || '')));

    const degreeTuitionGroups = Object.entries(degreeTuition)
      .map(([deg, rows]) => [deg, sortByLabel(rows)] as [string, any[]])
      .sort(([a], [b]) => a.localeCompare(b));

    const extraFeeTables: { key: string; title: string; subtitle: string; rows: any[] }[] = [
      { key: 'boarding', title: 'Boarding & Residential Fees', subtitle: 'Grade-wise or annual residential boarding fee breakdown.', rows: sortByLabel(boardingRows) },
      { key: 'hostel', title: 'Hostel Fees', subtitle: 'Room-wise and annual hostel accommodation charges.', rows: sortByLabel(hostelRows) },
      { key: 'mess', title: 'Mess & Dining Fees', subtitle: 'Annual or semester mess and dining charges.', rows: sortByLabel(messRows) },
      { key: 'application', title: 'Application Fees', subtitle: 'One-time admission and application processing charges.', rows: sortByLabel(applicationRows) },
      { key: 'registration', title: 'Registration Fees', subtitle: 'Enrolment and registration charges.', rows: sortByLabel(registrationRows) },
      { key: 'exam', title: 'Examination Fees', subtitle: 'Semester / annual examination fees.', rows: sortByLabel(examRows) },
      { key: 'security_deposit', title: 'Security & Caution Deposit', subtitle: 'Refundable caution / security deposit amounts.', rows: sortByLabel(securityRows) },
      { key: 'other', title: 'Other & Miscellaneous Fees', subtitle: 'Library, laboratory, development, and other institutional fees.', rows: sortByLabel(otherRows) },
    ].filter((t) => t.rows.length > 0);

    const waiverNotes = raw.filter(
      (f: any) =>
        f.annual_fee_min_inr == null &&
        f.total_fee_min_inr == null &&
        f.amount_min_inr == null &&
        String(f.raw_text || '').trim().length > 25
    );

    // Build per-programme complete breakdown tables: Tuition + Hostel + Mess + One-Time + Total
    const parseYears = (dur: string | undefined, level: string | undefined, deg: string) => {
      const m = String(dur || '').match(/(\d+(?:\.\d+)?)/);
      if (m) return Number(m[1]);
      if (/^(M\.|MBA|PG|MCA)/i.test(deg) || /PG/i.test(level || '')) return 2;
      if (/^(PH\.?D)/i.test(deg)) return 3;
      return 4;
    };
    const parseRawInr = (txt: string | undefined) => {
      const m = String(txt || '').replace(/,/g, '').match(/(\d{3,})/);
      return m ? Number(m[1]) : 0;
    };
    const isProgrammeOrTotalLabel = (lbl: string) =>
      /\b(b\.?\s*tech|m\.?\s*tech|b\.?\s*e\b|m\.?\s*b\.?\s*a|b\.?\s*b\.?\s*a|b\.?\s*c\.?\s*a|m\.?\s*c\.?\s*a|ph\.?\s*d|pgdm|pgpm|pgpx|executive\s+mba|integrated|diploma|grand\s*total|total\s*cost|total\s*tuition)\b/i.test(
        lbl
      );
    const isOneTimeRow = (f: any) => {
      const lbl = String(f.label || '');
      if (isProgrammeOrTotalLabel(lbl)) return false;
      return (
        f.period === 'one_time' ||
        ['application', 'registration', 'exam', 'security_deposit'].includes(String(f.fee_type || '').toLowerCase()) ||
        /one[\s-]*time|caution|deposit|alumni/i.test(lbl)
      );
    };

    const annualHostelRow =
      hostelRows.find((f: any) => !isOneTimeRow(f) && !isProgrammeOrTotalLabel(String(f.label || '')) && (f.annual_fee_min_inr || f.period === 'per_year')) ||
      hostelRows.find((f: any) => !isOneTimeRow(f) && !isProgrammeOrTotalLabel(String(f.label || '')));
    const annualMessRow =
      messRows.find((f: any) => !isOneTimeRow(f) && !isProgrammeOrTotalLabel(String(f.label || '')) && (f.annual_fee_min_inr || f.period === 'per_year')) ||
      messRows.find((f: any) => !isOneTimeRow(f) && !isProgrammeOrTotalLabel(String(f.label || '')));

    const oneTimeStem = (lbl: string) =>
      lbl
        .toLowerCase()
        .replace(/\([^)]*\)/g, ' ')
        .replace(/:.*$/, ' ')
        .replace(/\b(non-?refundable|refundable|one[\s-]*time|membership)\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/s$/, '');

    const oneTimeByStem = new Map<string, any>();
    for (const f of raw) {
      if (!isOneTimeRow(f)) continue;
      const lbl = String(f.label || '').trim();
      const stem = oneTimeStem(lbl) || lbl.toLowerCase();
      const existing = oneTimeByStem.get(stem);
      if (!existing || (lbl.includes('(') && !String(existing.label || '').includes('('))) {
        oneTimeByStem.set(stem, f);
      }
    }
    const oneTimeRows = Array.from(oneTimeByStem.values());

    const programmeSources =
      effectiveCourses.length > 0
        ? effectiveCourses
        : degreeTuitionGroups.map(([deg, rows], idx) => ({
            id: `deg-${idx}`,
            degree: deg,
            display_name: deg,
            level: '',
            duration: rows[0]?.duration_years ? `${rows[0].duration_years} Years` : '',
            fee_min_inr: rows[0]?.annual_fee_min_inr || rows[0]?.amount_min_inr || null,
            fee_raw_text: rows[0]?.raw_text || '',
          }));

    const programmeBreakdowns = programmeSources.map((c: any) => {
      const deg = extractDegreeKey(c.degree || c.display_name || 'Programme');
      const title = c.display_name || deg;
      const years = parseYears(c.duration, c.level, deg);

      const titleLower = String(title).toLowerCase();
      const specLower = String(c.specialization || '').toLowerCase();
      const degTuitions = (degreeTuition[deg] || []).filter((f: any) => !isOneTimeRow(f));
      const exactTuition = degTuitions.find((f: any) => {
        const lbl = String(f.label || '').toLowerCase();
        return (specLower && lbl.includes(specLower)) || (titleLower && lbl === titleLower);
      });
      const fallbackTuition =
        degTuitions.find((f: any) => f.annual_fee_min_inr || f.total_fee_min_inr) || degTuitions[0];

      const rawCourseFee = Number(c.fee_min_inr || 0);
      const courseFeePeriod = String(c.fee_period || '').toLowerCase();
      const courseFeeText = String(c.fee_raw_text || '');
      const hasPerYearHint = /\/\s*(yr|year)|per\s+year|p\.a\.|annum/i.test(courseFeeText) || courseFeePeriod === 'per_year';
      const hasPerSemHint = /sem|semester/i.test(courseFeeText) || courseFeePeriod === 'per_semester';
      const looksLikeTotalCourseFee =
        !hasPerYearHint &&
        !hasPerSemHint &&
        years > 1 &&
        rawCourseFee > 0 &&
        (courseFeePeriod === 'total' ||
          rawCourseFee >= 800000 ||
          Boolean(fallbackTuition?.total_fee_min_inr && rawCourseFee >= Number(fallbackTuition.total_fee_min_inr) * 0.7));

      let courseAnnual = 0;
      let courseTotal = 0;
      if (rawCourseFee > 0) {
        if (hasPerSemHint) {
          courseAnnual = rawCourseFee * 2;
          courseTotal = courseAnnual * years;
        } else if (looksLikeTotalCourseFee) {
          courseTotal = rawCourseFee;
          courseAnnual = Math.round(rawCourseFee / years);
        } else {
          courseAnnual = rawCourseFee;
          courseTotal = rawCourseFee * years;
        }
      }

      const annualTuition = Number(
        exactTuition?.annual_fee_min_inr ||
          courseAnnual ||
          fallbackTuition?.annual_fee_min_inr ||
          fallbackTuition?.amount_min_inr ||
          0
      );
      const totalTuition = Number(
        exactTuition?.total_fee_min_inr ||
          courseTotal ||
          fallbackTuition?.total_fee_min_inr ||
          (annualTuition ? annualTuition * years : 0)
      );
      const hasTuition = Boolean(annualTuition || totalTuition || c.fee_raw_text);

      const recurringItems: { component: string; label: string; annual: number; total: number; raw?: string }[] = [
        {
          component: 'Tuition Fee',
          label: exactTuition?.label || title,
          annual: annualTuition,
          total: totalTuition,
          raw: !hasTuition ? 'On request' : !totalTuition ? c.fee_raw_text : undefined,
        },
      ];

      if (annualHostelRow) {
        const hAnn = Number(
          annualHostelRow.annual_fee_min_inr || annualHostelRow.amount_min_inr || parseRawInr(annualHostelRow.raw_text)
        );
        const hTot = Number(annualHostelRow.total_fee_min_inr || (hAnn ? hAnn * years : 0));
        recurringItems.push({
          component: annualHostelRow.label ? `Hostel Fee (${annualHostelRow.label})` : 'Hostel Fee',
          label: annualHostelRow.label || 'Hostel Accommodation',
          annual: hAnn,
          total: hTot,
          raw: !hAnn && !hTot ? annualHostelRow.raw_text || 'On request' : undefined,
        });
      }

      if (annualMessRow) {
        const mAnn = Number(
          annualMessRow.annual_fee_min_inr || annualMessRow.amount_min_inr || parseRawInr(annualMessRow.raw_text)
        );
        const mTot = Number(annualMessRow.total_fee_min_inr || (mAnn ? mAnn * years : 0));
        recurringItems.push({
          component: 'Mess & Dining Fee',
          label: annualMessRow.label || 'Mess Charges',
          annual: mAnn,
          total: mTot,
          raw: !mAnn && !mTot ? annualMessRow.raw_text || 'On request' : undefined,
        });
      }

      const oneTimeItems: { label: string; frequency: string; amount: number; isRefundable: boolean; raw?: string }[] = [];
      for (const ot of oneTimeRows) {
        const otAmt = Number(ot.total_fee_min_inr || ot.annual_fee_min_inr || ot.amount_min_inr || parseRawInr(ot.raw_text));
        if (otAmt || ot.raw_text) {
          const lbl = ot.label || 'One-Time / Deposit';
          const isRefundable = /caution|security|deposit/i.test(lbl);
          oneTimeItems.push({
            label: lbl,
            frequency: isRefundable ? 'One Time (usually refundable)' : 'One Time',
            amount: otAmt,
            isRefundable,
            raw: !otAmt ? ot.raw_text : undefined,
          });
        }
      }

      const annualSubtotal = hasTuition ? recurringItems.reduce((sum, it) => sum + (it.annual || 0), 0) : 0;
      const recurringTotal = hasTuition ? recurringItems.reduce((sum, it) => sum + (it.total || 0), 0) : 0;
      const oneTimeSubtotal = oneTimeItems.reduce((sum, it) => sum + (it.amount || 0), 0);
      const refundableTotal = oneTimeItems.reduce((sum, it) => sum + (it.isRefundable ? it.amount || 0 : 0), 0);
      const year1Total = hasTuition && annualSubtotal ? annualSubtotal + oneTimeSubtotal : 0;
      const grandTotal = hasTuition && recurringTotal ? recurringTotal + oneTimeSubtotal : 0;
      const netTotalAfterRefund =
        refundableTotal > 0 && grandTotal > refundableTotal ? grandTotal - refundableTotal : 0;

      return {
        id: c.id || title,
        title,
        degree: deg,
        years,
        recurringItems,
        oneTimeItems,
        hasTuition,
        annualSubtotal,
        recurringTotal,
        oneTimeSubtotal,
        refundableTotal,
        year1Total,
        grandTotal,
        netTotalAfterRefund,
      };
    });

    return {
      degreeTuitionGroups,
      extraFeeTables,
      programmeBreakdowns,
      waiverNotes,
      hasAny: degreeTuitionGroups.length > 0 || extraFeeTables.length > 0 || programmeBreakdowns.length > 0,
    };
  }, [data?.fees, effectiveCourses]);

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
        phone: leadForm.phone.trim().slice(0, 50),
        email: leadForm.email.trim(),
        college: kind === 'college' ? data?.id : undefined,
        boarding_school: kind === 'boarding_school' ? data?.id : undefined,
        source: 'institution_profile',
        stream_interest: `${kind === 'boarding_school' ? 'Boarding School' : 'College'} — ${data?.name || ''}${leadForm.interest ? ` (${leadForm.interest})` : ''}`.slice(0, 100),
      });
      setLeadStatus('Thank you! A counsellor will call you back shortly.');
      setLeadForm({ name: '', phone: '', email: '', interest: '' });
    } catch (err: any) {
      const d = err?.response?.data;
      const firstVal = d && typeof d === 'object' ? Object.values(d)[0] : undefined;
      const firstStr = Array.isArray(firstVal) ? firstVal[0] : typeof firstVal === 'string' ? firstVal : undefined;
      const detail =
        d?.email?.[0] ||
        d?.phone?.[0] ||
        d?.name?.[0] ||
        d?.stream_interest?.[0] ||
        d?.error ||
        d?.detail ||
        firstStr ||
        'Could not submit right now. Please check your details and try again.';
      setLeadStatus(detail);
    } finally {
      setLeadLoading(false);
    }
  };

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !initialData?.id) {
      setShortlisted(false);
      return;
    }
    api
      .get('/saved/')
      .then((res) => {
        const rows = Array.isArray(res.data) ? res.data : res.data?.results || [];
        const match = rows.find((r: any) =>
          kind === 'boarding_school'
            ? Number(r.boarding_school) === Number(initialData.id)
            : Number(r.college) === Number(initialData.id)
        );
        setShortlisted(Boolean(match));
      })
      .catch(() => setShortlisted(false));
  }, [slug, kind, initialData?.id]);

  const toggleShortlist = async () => {
    const u = getStoredUser();
    if (!u) {
      setShowFavAuth(true);
      return;
    }
    try {
      const payload =
        kind === 'boarding_school'
          ? { boarding_school: initialData?.id }
          : { college: initialData?.id };
      const res = await api.post('/saved/toggle/', payload);
      setShortlisted(Boolean(res.data?.saved));
    } catch {
      setShowFavAuth(true);
    }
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
      if (x < 0.99) L = Math.max(L, (er + 80 - x * W) / (1 - x));
    });
    const minShift = Math.round(W * 0.41);
    rbx.style.left = Math.max(minShift, Math.round(L)) + 'px';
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

  const shortDesc = useMemo(() => {
    if (!data) return '';
    const raw = String(data.description || '').replace(/\s+/g, ' ').trim();
    if (raw) return raw.length > 185 ? `${raw.slice(0, 185).trim()}…` : raw;
    return `${data.ownership || 'Leading'} ${data.institution_type || 'institution'} in ${[data.city, data.state].filter(Boolean).join(', ')}${data.established_year ? `, established in ${data.established_year}` : ''}.`;
  }, [data]);

  if (loading) {
    return <PortalLoadingLogo label="Loading Institution Profile..." />;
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
  if (data.highest_package_lpa) topStats.push({ label: 'Highest package', value: `₹${data.highest_package_lpa} LPA` });
  if (data.average_package_lpa) topStats.push({ label: 'Average package', value: `₹${data.average_package_lpa} LPA` });
  if (data.placement_percent) topStats.push({ label: 'Placement rate', value: `${data.placement_percent}%` });
  if (data.rankings?.length > 0) {
    const cleanRank = data.rankings.find(
      (r: any) =>
        r?.agency &&
        String(r.agency).trim().length <= 24 &&
        !/cutoff|courses|eapcet|seat|admission/i.test(String(r.agency))
    );
    if (cleanRank) {
      const cat = cleanRank.category && String(cleanRank.category).length <= 20 ? cleanRank.category : '';
      topStats.push({ label: `${cleanRank.agency} ${cat}`.trim(), value: `#${cleanRank.rank}` });
    }
  }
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

  const cleanAcc = (data.accreditation || [])
    .slice(0, 3)
    .map((a: any) => String(a).replace(/^\[|\]$/g, '').replace(/['"]/g, '').trim())
    .filter(Boolean);

  const eyebrowText = [
    data.ownership,
    data.institution_type,
    data.established_year ? `Est. ${data.established_year}` : null,
    ...cleanAcc,
  ]
    .filter(Boolean)
    .join(' · ');

  const brochureUrl = data.documents?.[0]?.file || data.documents?.[0]?.url || '';

  return (
    <div className="pf-ribbon">
      {/* TOP BAR (48px) */}
      <header className="top">
        <div className="w">
          <Link href="/" className="brand">
            <img src="/logo.png" alt="AdmissionQuest" width={56} height={28} className="h-7 w-auto" />
            <span>
              Admission<b style={{ color: '#7db4ff' }}>Quest</b>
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
              <span>Back</span>
            </button>
            {eyebrowText && (
              <p className="eyebrow rv" style={{ '--i': 0 } as React.CSSProperties}>
                {eyebrowText}
              </p>
            )}
            <h1 className="rv" style={{ '--i': 1 } as React.CSSProperties}>
              {data.name}
            </h1>
            {(data.rating || viewCount >= 0) && (
              <div className="rate rv" style={{ '--i': 2 } as React.CSSProperties}>
                <span className="pf-views" title="Profile views">
                  <Eye className="w-3.5 h-3.5 text-[#38c4d8]" />
                  <span>{viewCount.toLocaleString('en-IN')} views</span>
                </span>
                <span className="pf-views" title="Total reviews">
                  <span>
                    {Number(data.reviews_count ?? 0) > 0
                      ? `${Number(data.reviews_count).toLocaleString('en-IN')} ${Number(data.reviews_count) === 1 ? 'review' : 'reviews'}`
                      : 'No reviews yet'}
                  </span>
                </span>
                {Number(data.rating) > 0 ? (
                  <b>{Number(data.rating).toFixed(1)} ★</b>
                ) : (
                  <span className="text-xs font-medium text-white/75">No rating yet</span>
                )}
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
              <Link
                href={`/enquire?type=${kind === 'boarding_school' ? 'boarding_school' : 'college'}&slug=${encodeURIComponent(slug)}&id=${initialData?.id || ''}`}
                className="b b-dl"
                style={{ background: 'linear-gradient(90deg,#14b8a6,#2563eb)', color: '#fff', borderColor: 'transparent' }}
              >
                Enquire Now &rarr;
              </Link>
              {Boolean(brochureUrl) && (
                <button
                  type="button"
                  className="b b-dl"
                  onClick={() => window.open(brochureUrl, '_blank', 'noopener,noreferrer')}
                >
                  Brochure
                  <svg viewBox="0 0 24 24">
                    <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
                  </svg>
                </button>
              )}
              <Link
                href={`${backHref}?search=${encodeURIComponent(data.city || '')}`}
                className="b b-cp"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
                </svg>
                Compare
              </Link>
              <Link
                href={`/institution/register?claim=1&id=${encodeURIComponent(String(data.id || ''))}&institution=${encodeURIComponent(data.name || '')}&slug=${encodeURIComponent(slug)}&kind=${encodeURIComponent(kind)}&city=${encodeURIComponent(data.city || '')}&state=${encodeURIComponent(data.state || '')}`}
                className="b b-cp"
                title="Authorized representative? Claim & manage this institution profile"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
                Claim {kind === 'boarding_school' ? 'School' : 'College'}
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
                <>
                  <img src={coverImg} alt="" aria-hidden="true" className="scene-bg" />
                  <img src={coverImg} alt={data.name} className="scene" />
                </>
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
          </div>

          <svg className="edge" viewBox="0 0 1440 500" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <filter id="rbFeather" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="16" />
              </filter>
              <filter id="rbCurveShadow" x="-20%" y="-20%" width="150%" height="150%">
                <feDropShadow dx="28" dy="4" stdDeviation="26" floodColor="#01091d" floodOpacity="0.90" />
              </filter>
              <linearGradient id="rbLeftNavy" gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="540" y2="380">
                <stop offset="0.00" stopColor="#031233" />
                <stop offset="0.62" stopColor="#051c4a" />
                <stop offset="0.90" stopColor="#062561" />
                <stop offset="1.00" stopColor="#08327d" />
              </linearGradient>
              <linearGradient id="rbCrescent" gradientUnits="userSpaceOnUse" x1="350" y1="180" x2="660" y2="320">
                <stop offset="0.00" stopColor="#041945" stopOpacity="0.98" />
                <stop offset="0.58" stopColor="#062f78" stopOpacity="0.96" />
                <stop offset="0.90" stopColor="#0b4ab3" stopOpacity="0.94" />
                <stop offset="1.00" stopColor="#1666db" stopOpacity="0.90" />
              </linearGradient>
              <linearGradient id="rbSweep" gradientUnits="userSpaceOnUse" x1="500" y1="220" x2="730" y2="260">
                <stop offset="0.00" stopColor="#052561" stopOpacity="0.90" />
                <stop offset="0.58" stopColor="#0a44ab" stopOpacity="0.82" />
                <stop offset="0.92" stopColor="#1c70eb" stopOpacity="0.84" />
                <stop offset="1.00" stopColor="#3588fc" stopOpacity="0.72" />
              </linearGradient>
              <linearGradient id="rbMist" gradientUnits="userSpaceOnUse" x1="620" y1="120" x2="800" y2="360">
                <stop offset="0.00" stopColor="#0b46ab" stopOpacity="0.34" />
                <stop offset="1.00" stopColor="#083587" stopOpacity="0.00" />
              </linearGradient>
              <linearGradient id="rbSmallBottom" gradientUnits="userSpaceOnUse" x1="420" y1="490" x2="620" y2="410">
                <stop offset="0.00" stopColor="#041945" stopOpacity="0.98" />
                <stop offset="0.60" stopColor="#083b94" stopOpacity="0.95" />
                <stop offset="1.00" stopColor="#196be6" stopOpacity="0.88" />
              </linearGradient>
            </defs>
            <path fill="url(#rbLeftNavy)" filter="url(#rbCurveShadow)" d="M 0 0 L 340 0 C 495 135, 610 315, 470 500 L 0 500 Z" />
            <path fill="url(#rbSmallBottom)" filter="url(#rbCurveShadow)" d="M 380 500 C 455 440, 540 400, 640 375 C 615 430, 590 470, 565 500 Z" />
            <path fill="url(#rbCrescent)" filter="url(#rbCurveShadow)" d="M 330 0 L 560 0 C 675 155, 710 320, 495 500 L 445 500 C 605 315, 490 135, 330 0 Z" />
            <path fill="url(#rbSweep)" filter="url(#rbCurveShadow)" d="M 545 0 L 720 0 C 660 185, 575 365, 455 500 L 385 500 C 545 340, 620 170, 545 0 Z" />
            <path fill="url(#rbMist)" filter="url(#rbFeather)" d="M 705 0 L 790 0 C 730 190, 645 365, 535 500 L 445 500 C 575 360, 655 185, 705 0 Z" />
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
                {TAB_ICONS[t.id]}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* FORMAL LIGHT-DOSSIER FULL-WIDTH CONTENT AREA ACROSS ALL PROFILES */}
      <div className="pg-wrap">
      <svg className="pg-curves" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="pgCurve1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#020b22" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#1e40af" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="pgCurve2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#0a2e73" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="pgCurve3" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#041538" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="pgCurve4" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <path fill="url(#pgCurve1)" d="M 0 0 L 580 0 C 440 260, 220 560, 520 900 L 0 900 Z" />
        <path fill="url(#pgCurve2)" d="M 1440 0 L 920 0 C 1140 250, 1260 540, 840 900 L 1440 900 Z" />
        <path fill="url(#pgCurve3)" d="M 0 460 C 380 320, 860 700, 1440 420 L 1440 900 L 0 900 Z" />
        <path fill="url(#pgCurve4)" d="M 0 180 C 420 40, 960 360, 1440 160 L 1440 310 C 940 500, 400 180, 0 340 Z" />
        <path fill="none" stroke="rgba(125,211,252,0.28)" strokeWidth="2" d="M 0 240 C 420 90, 960 400, 1440 200" />
        <path fill="none" stroke="rgba(56,189,248,0.22)" strokeWidth="1.5" d="M 0 640 C 460 480, 920 820, 1440 560" />
      </svg>
      <div className="pg">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-stretch">
          <main role="tabpanel" className="min-w-0 flex flex-col space-y-4">
            {/* TAB 1: OVERVIEW — CLEAN BORDERLESS EDITORIAL SECTIONS */}
            {currentTab === 'overview' && (
              <div className="divide-y divide-[#c7d8f5] flex-1">
                {data.description && (
                  <section className="py-5 first:pt-0 space-y-2.5">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                      About {data.popular_name || data.name}{data.city ? `, ${data.city}` : ''}{data.state ? `, ${data.state}` : ''}
                    </h2>
                    <p className="text-slate-700 text-[15px] leading-relaxed whitespace-pre-line">
                      {showFullAbout || data.description.length <= 340
                        ? data.description
                        : `${data.description.slice(0, 340).trim()}…`}
                    </p>
                    {data.description.length > 340 && (
                      <button
                        type="button"
                        onClick={() => setShowFullAbout((v) => !v)}
                        className="text-xs font-semibold text-[#0f766e] hover:underline cursor-pointer"
                      >
                        {showFullAbout ? 'Show Less ▴' : 'Read Full Description ▾'}
                      </button>
                    )}
                  </section>
                )}

                {data.campus_description && (
                  <section className="py-5 first:pt-0 space-y-2.5">
                    <h2 className="text-lg font-semibold text-[#0f766e] border-l-2 border-[#35d0c0] pl-3">
                      Campus &amp; Environment
                    </h2>
                    <p className="text-slate-700 text-[15px] leading-relaxed whitespace-pre-line">
                      {showFullCampusDesc || data.campus_description.length <= 340
                        ? data.campus_description
                        : `${data.campus_description.slice(0, 340).trim()}…`}
                    </p>
                    {data.campus_description.length > 340 && (
                      <button
                        type="button"
                        onClick={() => setShowFullCampusDesc((v) => !v)}
                        className="text-xs font-semibold text-[#0f766e] hover:underline cursor-pointer"
                      >
                        {showFullCampusDesc ? 'Show Less ▴' : 'Read Full Description ▾'}
                      </button>
                    )}
                  </section>
                )}

                {kind === 'boarding_school' && data.about && (
                  <section className="py-5 first:pt-0 space-y-2.5">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                      School Overview &amp; Ethos
                    </h2>
                    <p className="text-slate-700 text-[15px] leading-relaxed whitespace-pre-line">{data.about}</p>
                  </section>
                )}

                {kind === 'boarding_school' && (data.academic_session || data.school_timing || data.student_count || data.teacher_count || data.affiliation_no || data.languages?.length > 0) && (
                  <section className="py-5 first:pt-0 space-y-3">
                    <h2 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                      Academics &amp; Campus Metrics
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-3">
                      {[
                        ['Session', data.academic_session],
                        ['Timing', data.school_timing],
                        ['Affiliation No.', data.affiliation_no],
                        ['Students', data.student_count],
                        ['Faculty', data.teacher_count],
                        ['Ratio', data.student_teacher_ratio],
                        ['Campus Area', data.campus_area_acres ? `${data.campus_area_acres} Acres` : ''],
                        ['Languages', data.languages?.length ? data.languages.join(', ') : ''],
                      ]
                        .filter(([, v]) => Boolean(v))
                        .map(([lbl, val]) => (
                          <div key={String(lbl)} className="pb-2.5 border-b border-[#dbeafe]">
                            <small className="block text-[10px] uppercase tracking-wider text-slate-500">{lbl}</small>
                            <b className="font-semibold text-[#0f1f3d] text-xs sm:text-sm mt-0.5 block">{val}</b>
                          </div>
                        ))}
                    </div>
                  </section>
                )}

                {data.highlights?.length > 0 && (
                  <section className="py-5 first:pt-0 space-y-3">
                    <h2 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#d8b36a] pl-3">
                      Key Highlights
                    </h2>
                    {typeof data.highlights[0] === 'string' ? (
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                        {data.highlights.map((h: string, idx: number) => (
                          <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#0f766e] shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-3">
                        {data.highlights.map((h: any) => (
                          <div key={h.id} className="pb-2.5 border-b border-[#dbeafe]">
                            <small className="block text-[10px] uppercase tracking-wider text-slate-500 truncate">
                              {h.label.replace(/_/g, ' ')}
                            </small>
                            <b className="font-semibold text-[#0f1f3d] text-xs sm:text-sm mt-0.5 block leading-snug">{h.value}</b>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {kind === 'boarding_school' && data.awards?.length > 0 && (
                  <section className="py-5 first:pt-0 space-y-2.5">
                    <h2 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#d8b36a] pl-3">
                      Awards &amp; Recognition
                    </h2>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {data.awards.map((aw: string, idx: number) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                          <span className="text-amber-600 font-bold">★</span>
                          <span>{aw}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {data.specialties?.length > 0 && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#35d0c0] pl-3">
                        Specialties &amp; Key Strengths
                      </h2>
                      <span className="text-[11px] text-slate-500">{data.specialties.length} highlights</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-2">
                      {(showAllSpecialties ? data.specialties : data.specialties.slice(0, 6)).map((s: string, i: number) => (
                        <span
                          key={i}
                          className="inline-flex items-start gap-2 py-1 text-xs text-slate-700"
                        >
                          <Check className="w-3.5 h-3.5 text-[#0f766e] shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </span>
                      ))}
                    </div>
                    {data.specialties.length > 6 && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAllSpecialties((v) => !v)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-300 text-[#1d4ed8] hover:bg-blue-100 text-xs font-semibold transition cursor-pointer"
                        >
                          {showAllSpecialties
                            ? 'Show Less ▴'
                            : `Read More (+${data.specialties.length - 6} more) ▾`}
                        </button>
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}

            {/* TAB 2: COURSES — SEPARATE TABLE PER DEGREE */}
            {currentTab === 'courses' && coursesByDegree.length > 0 && (
              <div className="divide-y divide-[#c7d8f5]">
                <section className="pb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                      {data.popular_name || data.name} Courses &amp; Eligibility ({filteredCourses.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 pl-3.5">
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
                              : 'bg-[#e8f0fe] border-[#c7d8f5] text-slate-500'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                {coursesByDegree.map(([degree, rows]) => (
                  <section key={degree} className="py-5 last:pb-0 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                        {degree} Programmes ({rows.length})
                      </h3>
                      <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#e8f0fe] text-[#1d4ed8] border border-[#c7d8f5]">
                        {degree}
                      </span>
                    </div>
                    <div className="overflow-x-auto border border-[#94b2e3] rounded-xl bg-[#fbf7ef]">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Programme / Specialization</th>
                            <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Level</th>
                            <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Duration</th>
                            <th className="py-2.5 px-3.5 text-center border border-[#2b4c80]">Intake</th>
                            <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Exams Accepted</th>
                            <th className="py-2.5 px-3.5 text-right border border-[#2b4c80]">Tuition Fee</th>
                          </tr>
                        </thead>
                        {rows.map((c: any) => (
                          <tbody key={c.id} className="course-group-box">
                            <tr className="course-main-row hover:bg-[#e3eeff] transition-colors duration-150">
                              <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d] border-r border-[#bfd6f6]">
                                {c.display_name || `${c.degree || ''} ${c.specialization || ''}`.trim()}
                              </td>
                              <td className="py-2.5 px-3.5 text-slate-600 whitespace-nowrap border-r border-[#bfd6f6]">{c.level || '—'}</td>
                              <td className="py-2.5 px-3.5 text-slate-600 whitespace-nowrap border-r border-[#bfd6f6]">{c.duration || '—'}</td>
                              <td className="py-2.5 px-3.5 text-center text-slate-700 tabular-nums border-r border-[#bfd6f6]">{c.seats || '—'}</td>
                              <td className="py-2.5 px-3.5 text-slate-600 border-r border-[#bfd6f6]">
                                {(c.exams_accepted || []).length > 0 ? c.exams_accepted.join(', ') : '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-semibold text-[#0f766e] whitespace-nowrap tabular-nums">
                                {c.fee_raw_text || (c.fee_min_inr ? inr(c.fee_min_inr) : 'On request')}
                              </td>
                            </tr>
                            {c.eligibility && (
                              <tr className="course-sub-row">
                                <td colSpan={6} className="py-2 px-3.5 text-xs text-slate-700 leading-relaxed">
                                  <span className="font-semibold text-[#0f1f3d]">Eligibility: </span>
                                  {c.eligibility}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        ))}
                      </table>
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* TAB 3: FEES — 3-PART PER-PROGRAMME BREAKDOWN */}
            {currentTab === 'fees' && (kind === 'boarding_school' ? data.fees?.length > 0 : (feeSections.hasAny || Boolean(data.fee_breakdown_override?.recurring?.length || data.fee_breakdown_override?.one_time?.length || data.fee_breakdown_override?.yearly_totals?.length))) && (
              <div className="divide-y divide-[#c7d8f5]">
                <section className="pb-4 space-y-1">
                  <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                    {data.section_headings?.fees || `${data.popular_name || data.name} — Fee Structure (${data.fees?.length || feeSections.programmeBreakdowns.length})`}
                  </h2>
                  <p className="text-xs text-slate-500 pl-3.5">
                    {kind === 'boarding_school'
                      ? 'Class-wise boarding, tuition, and one-time fee breakdown.'
                      : 'Each programme tuition fee, hostel fee, mess fee, and additional cost is shown in its own dedicated table.'}
                  </p>
                </section>

                {kind === 'boarding_school' ? (
                  <section className="py-5 last:pb-0 space-y-3">
                    <div className="overflow-x-auto border border-[#c7d8f5] rounded-xl bg-[#fbf7ef]">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Class / Grade</th>
                            <th className="py-2.5 px-3.5 text-left">Session</th>
                            <th className="py-2.5 px-3.5 text-left">Boarding Type</th>
                            <th className="py-2.5 px-3.5 text-right">Annual Fee</th>
                            <th className="py-2.5 px-3.5 text-right">Monthly Fee</th>
                            <th className="py-2.5 px-3.5 text-right">One-Time Fee</th>
                            <th className="py-2.5 px-3.5 text-left">Apply By</th>
                            <th className="py-2.5 px-3.5 text-left">Min Age</th>
                            <th className="py-2.5 px-3.5 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#dbeafe]">
                          {data.fees.map((f: any) => (
                            <tr key={f.id}>
                              <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d]">{f.grade_group || 'All'}</td>
                              <td className="py-2.5 px-3.5 text-slate-600">{f.session || data.academic_session || '—'}</td>
                              <td className="py-2.5 px-3.5 text-slate-600">{f.boarding_type || 'Full Boarding'}</td>
                              <td className="py-2.5 px-3.5 text-right tabular-nums font-semibold text-[#0f766e]">
                                {inr(f.annual_fee_inr || f.amount_min_inr)}
                              </td>
                              <td className="py-2.5 px-3.5 text-right tabular-nums text-slate-700">{inr(f.monthly_fee_inr)}</td>
                              <td className="py-2.5 px-3.5 text-right tabular-nums text-slate-700">{inr(f.one_time_fee_inr)}</td>
                              <td className="py-2.5 px-3.5 text-slate-600">{f.apply_by || '—'}</td>
                              <td className="py-2.5 px-3.5 text-slate-600">{f.min_age || '—'}</td>
                              <td className="py-2.5 px-3.5 text-center">
                                <span
                                  className={`px-2 py-0.5 text-[11px] rounded-full font-medium ${
                                    f.is_open !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {f.is_open !== false ? 'Open' : 'Closed'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ) : (
                  <>
                    {(() => {
                      const ov = data.fee_breakdown_override || {};
                      const rec = Array.isArray(ov.recurring) ? ov.recurring : [];
                      const ot = Array.isArray(ov.one_time) ? ov.one_time : [];
                      const yt = Array.isArray(ov.yearly_totals) ? ov.yearly_totals : [];
                      if (rec.length === 0 && ot.length === 0 && yt.length === 0) return null;
                      const recSum = rec.reduce((s: number, r: any) => s + Number(r.total_amount || 0), 0);
                      const otSum = ot.reduce((s: number, r: any) => s + Number(r.amount || 0), 0);
                      const grandSum = yt.length > 0 ? yt.reduce((s: number, r: any) => s + Number(r.amount || 0), 0) : recSum + otSum;
                      return (
                        <section className="py-6 space-y-4">
                          <h3 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                            {ov.course_label || 'Programme'} — Detailed Fee Breakdown
                          </h3>
                          {rec.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold uppercase tracking-wider text-[#11213d] pl-1">
                                A. Recurring Annual Fees
                              </div>
                              <div className="overflow-x-auto border border-[#94b2e3] rounded-xl bg-[#fbf7ef]">
                                <table className="w-full border-collapse text-sm">
                                  <thead>
                                    <tr className="text-[11px] uppercase tracking-wider">
                                      <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Component</th>
                                      <th className="py-2.5 px-3.5 text-right border border-[#2b4c80]">Per Year</th>
                                      <th className="py-2.5 px-3.5 text-right border border-[#2b4c80]">Total</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {rec.map((it: any, idx: number) => (
                                      <tr key={idx}>
                                        <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d] border border-[#c7d8f5]">{it.component}</td>
                                        <td className="py-2.5 px-3.5 text-right tabular-nums border border-[#c7d8f5]">{inr(it.annual_amount)}</td>
                                        <td className="py-2.5 px-3.5 text-right tabular-nums font-semibold text-[#0f766e] border border-[#c7d8f5]">{inr(it.total_amount)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                          {ot.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold uppercase tracking-wider text-[#11213d] pl-1">
                                B. One-Time Charges (Paid Once at Admission Only)
                              </div>
                              <div className="overflow-x-auto border border-[#94b2e3] rounded-xl bg-[#fbf7ef]">
                                <table className="w-full border-collapse text-sm">
                                  <thead>
                                    <tr className="text-[11px] uppercase tracking-wider">
                                      <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Component</th>
                                      <th className="py-2.5 px-3.5 text-right border border-[#2b4c80]">One-Time Amount</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {ot.map((it: any, idx: number) => (
                                      <tr key={idx}>
                                        <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d] border border-[#c7d8f5]">{it.component}</td>
                                        <td className="py-2.5 px-3.5 text-right tabular-nums font-semibold text-[#0f766e] border border-[#c7d8f5]">{inr(it.amount)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                          {yt.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold uppercase tracking-wider text-[#11213d] pl-1">
                                C. Year-by-Year Payment &amp; Total ({ov.course_label || 'Programme'})
                              </div>
                              <div className="overflow-x-auto border border-[#94b2e3] rounded-xl bg-[#fbf7ef]">
                                <table className="w-full border-collapse text-sm">
                                  <thead>
                                    <tr className="text-[11px] uppercase tracking-wider">
                                      <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Academic Year</th>
                                      <th className="py-2.5 px-3.5 text-right border border-[#2b4c80]">Payable Amount</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {yt.map((it: any, idx: number) => (
                                      <tr key={idx}>
                                        <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d] border border-[#c7d8f5]">{it.year_label}</td>
                                        <td className="py-2.5 px-3.5 text-right tabular-nums font-semibold text-[#0f1f3d] border border-[#c7d8f5]">{inr(it.amount)}</td>
                                      </tr>
                                    ))}
                                    <tr className="bg-[#eef5ff] font-bold">
                                      <td className="py-2.5 px-3.5 text-[#0f1f3d] border border-[#c7d8f5]">Total Payable</td>
                                      <td className="py-2.5 px-3.5 text-right tabular-nums text-[#0f766e] border border-[#c7d8f5]">{inr(grandSum)}</td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </section>
                      );
                    })()}
                    {feeSections.programmeBreakdowns.map((prog: any) => (
                      <section key={`prog-fee-${prog.id}`} className="py-6 last:pb-0 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                              {prog.title} ({prog.years} Years) — Fee Breakdown
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5 pl-3.5">
                              Structured annual recurring fees, one-time admission charges, and year-by-year total for one student.
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#e8f0fe] text-[#1d4ed8] border border-[#c7d8f5]">
                            {prog.degree} · {prog.years} Yrs
                          </span>
                        </div>

                        {/* A. Recurring Annual Fees */}
                        <div className="space-y-1.5">
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#11213d] pl-1">
                            A. Recurring Annual Fees (Paid Every Year × {prog.years} Years)
                          </div>
                          <div className="overflow-x-auto border border-[#94b2e3] rounded-xl bg-[#fbf7ef]">
                            <table className="w-full border-collapse text-sm">
                              <thead>
                                <tr className="text-[11px] uppercase tracking-wider">
                                  <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Component</th>
                                  <th className="py-2.5 px-3.5 text-right border border-[#2b4c80]">Per Year</th>
                                  <th className="py-2.5 px-3.5 text-right border border-[#2b4c80]">{prog.years}-Year Total</th>
                                </tr>
                              </thead>
                              <tbody>
                                {prog.recurringItems.map((it: any, idx: number) => (
                                  <tr key={idx} className="hover:bg-[#eef5ff] transition-colors duration-150">
                                    <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d] border border-[#c7d8f5]">{it.component}</td>
                                    <td className="py-2.5 px-3.5 text-right tabular-nums text-[#0f1f3d] border border-[#c7d8f5]">
                                      {it.annual ? inr(it.annual) : it.raw || 'On request'}
                                    </td>
                                    <td className="py-2.5 px-3.5 text-right font-semibold text-[#0f766e] tabular-nums border border-[#c7d8f5]">
                                      {it.total ? inr(it.total) : it.raw || 'On request'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot>
                                <tr className="bg-[#e8f0fe] border-t-2 border-[#3d7bff] font-bold text-[#0f1f3d]">
                                  <td className="py-2.5 px-3.5 text-left border border-[#94b2e3]">Annual Recurring Subtotal</td>
                                  <td className="py-2.5 px-3.5 text-right tabular-nums border border-[#94b2e3]">
                                    {prog.annualSubtotal ? `${inr(prog.annualSubtotal)} / yr` : 'On request'}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-right tabular-nums text-[#1d4ed8] border border-[#94b2e3]">
                                    {prog.recurringTotal ? inr(prog.recurringTotal) : 'On request'}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        </div>

                        {/* B. One-Time Charges (if present) */}
                        {prog.oneTimeItems.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-xs font-semibold uppercase tracking-wider text-[#11213d] pl-1">
                              B. One-Time Charges (Paid Once at Admission Only)
                            </div>
                            <div className="overflow-x-auto border border-[#94b2e3] rounded-xl bg-[#fbf7ef]">
                              <table className="w-full border-collapse text-sm">
                                <thead>
                                  <tr className="text-[11px] uppercase tracking-wider">
                                    <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Component</th>
                                    <th className="py-2.5 px-3.5 text-left border border-[#2b4c80]">Frequency</th>
                                    <th className="py-2.5 px-3.5 text-right border border-[#2b4c80]">Amount</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {prog.oneTimeItems.map((ot: any, idx: number) => (
                                    <tr key={idx} className="hover:bg-[#eef5ff] transition-colors duration-150">
                                      <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d] border border-[#c7d8f5]">{ot.label}</td>
                                      <td className="py-2.5 px-3.5 text-slate-600 border border-[#c7d8f5]">{ot.frequency}</td>
                                      <td className="py-2.5 px-3.5 text-right font-semibold text-[#0f766e] tabular-nums border border-[#c7d8f5]">
                                        {ot.amount ? inr(ot.amount) : ot.raw || 'On request'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot>
                                  <tr className="bg-[#e8f0fe] border-t-2 border-[#3d7bff] font-bold text-[#0f1f3d]">
                                    <td colSpan={2} className="py-2.5 px-3.5 text-left border border-[#94b2e3]">One-Time Subtotal</td>
                                    <td className="py-2.5 px-3.5 text-right tabular-nums text-[#1d4ed8] border border-[#94b2e3]">
                                      {prog.oneTimeSubtotal ? inr(prog.oneTimeSubtotal) : 'On request'}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* C. Year-by-Year Payment & Total Summary */}
                        <div className="rounded-xl border border-[#c7d8f5] bg-[#eef5ff]/70 p-4 space-y-2">
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#11213d]">
                            {prog.oneTimeItems.length > 0 ? 'C.' : 'B.'} Year-by-Year Payment &amp; Total ({prog.title})
                          </div>
                          {prog.hasTuition && prog.grandTotal > 0 ? (
                            <ul className="text-xs sm:text-sm text-[#0f1f3d] space-y-1">
                              <li>
                                <span className="font-semibold">Year 1:</span>{' '}
                                {prog.oneTimeSubtotal > 0
                                  ? `${inr(prog.annualSubtotal)} (Annual) + ${inr(prog.oneTimeSubtotal)} (One-Time) = `
                                  : ''}
                                <strong className="text-[#1d4ed8] tabular-nums">{inr(prog.year1Total)}</strong>
                              </li>
                              {prog.years > 1 && (
                                <li>
                                  <span className="font-semibold">
                                    {prog.years === 2 ? 'Year 2:' : `Years 2 – ${prog.years}:`}
                                  </span>{' '}
                                  <strong className="tabular-nums">{inr(prog.annualSubtotal)} / yr</strong>
                                </li>
                              )}
                              <li className="pt-1 border-t border-[#c7d8f5]">
                                <span className="font-bold">Total {prog.years}-Year Cost:</span>{' '}
                                <strong className="text-[#0f766e] tabular-nums">{inr(prog.grandTotal)}</strong>
                                {prog.netTotalAfterRefund > 0 && (
                                  <span className="text-xs text-slate-600">
                                    {' '}(or <strong>{inr(prog.netTotalAfterRefund)}</strong> net if the {inr(prog.refundableTotal)} caution deposit is refunded)
                                  </span>
                                )}
                              </li>
                            </ul>
                          ) : (
                            <div className="text-xs sm:text-sm text-[#0f1f3d]">
                              <span className="font-bold">Total {prog.years}-Year Cost:</span>{' '}
                              <strong className="text-[#1d4ed8]">On request</strong>
                            </div>
                          )}
                        </div>
                      </section>
                    ))}

                    {feeSections.programmeBreakdowns.length === 0 &&
                      feeSections.extraFeeTables.map((sec) => (
                        <section key={`extra-${sec.key}`} className="py-5 last:pb-0 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h3 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                                {sec.title} ({sec.rows.length})
                              </h3>
                              <p className="text-xs text-slate-500 mt-0.5 pl-3.5">{sec.subtitle}</p>
                            </div>
                          </div>
                          <div className="overflow-x-auto border border-[#c7d8f5] rounded-xl bg-[#fbf7ef]">
                            <table className="w-full border-collapse text-sm">
                              <thead>
                                <tr className="text-[11px] uppercase tracking-wider">
                                  <th className="py-2.5 px-3.5 text-left">Fee Component</th>
                                  <th className="py-2.5 px-3.5 text-left">Category</th>
                                  <th className="py-2.5 px-3.5 text-left">Period / Frequency</th>
                                  <th className="py-2.5 px-3.5 text-right">Amount (INR)</th>
                                  <th className="py-2.5 px-3.5 text-right">Published / Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#dbeafe]">
                                {sec.rows.map((f: any) => (
                                  <tr key={f.id} className="hover:bg-[#eef5ff] transition-colors duration-150">
                                    <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d]">{f.label || f.grade_group || sec.title}</td>
                                    <td className="py-2.5 px-3.5 text-slate-600">{f.category || 'All'}</td>
                                    <td className="py-2.5 px-3.5 text-slate-600 capitalize">
                                      {f.period?.replace(/_/g, ' ') || '—'}
                                    </td>
                                    <td className="py-2.5 px-3.5 text-right tabular-nums text-[#0f1f3d]">
                                      {inr(f.annual_fee_min_inr || f.amount_min_inr)}
                                    </td>
                                    <td className="py-2.5 px-3.5 text-right text-[#0f766e] font-semibold tabular-nums">
                                      {f.raw_text || inr(f.total_fee_min_inr || f.amount_max_inr)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </section>
                      ))}

                    {feeSections.waiverNotes.length > 0 && (
                      <section className="py-5 last:pb-0 space-y-2">
                        <h3 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                          Fee Waiver &amp; Income-Based Concessions
                        </h3>
                        <div className="space-y-2 pl-3.5">
                          {feeSections.waiverNotes.map((w: any, idx: number) => (
                            <div key={w.id || idx} className="p-3 rounded-xl border border-[#c7d8f5] bg-[#fbf7ef] text-xs text-slate-700 leading-relaxed">
                              {w.raw_text}
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                )}

                {kind === 'boarding_school' && data.fees_note && (
                  <p className="text-xs text-slate-600 leading-relaxed pt-3">
                    {String(data.fees_note).replace(/\{session\}/g, data.academic_session || '2027-28')}
                  </p>
                )}
              </div>
            )}

            {/* TAB 4: ADMISSIONS — CLEAN EDITORIAL TABLES + BOARDING ADMISSIONS */}
            {currentTab === 'admission' && (
              <div className="divide-y divide-[#c7d8f5]">
                {kind === 'boarding_school' && (data.deadline_date || data.application_fee || data.urgent_dates?.length > 0 || data.admission_steps?.length > 0 || data.documents_required?.length > 0) && (
                  <>
                    <section className="py-5 first:pt-0 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                          Boarding School Admissions ({data.academic_session || '2027-28'})
                        </h2>
                        <span
                          className={`px-3 py-0.5 text-xs font-semibold rounded-full ${
                            data.admissions_open !== false ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {data.admissions_open !== false ? 'Admissions Open' : 'Admissions Closed'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-1">
                        {data.deadline_date && (
                          <div className="pb-2 border-b border-[#dbeafe]">
                            <small className="block text-[10px] uppercase tracking-wider text-slate-500">Application Deadline</small>
                            <b className="text-sm font-semibold text-[#0f1f3d]">{data.deadline_date}</b>
                          </div>
                        )}
                        {data.application_fee != null && (
                          <div className="pb-2 border-b border-[#dbeafe]">
                            <small className="block text-[10px] uppercase tracking-wider text-slate-500">Application Fee</small>
                            <b className="text-sm font-semibold text-[#0f766e]">{inr(data.application_fee)}</b>
                          </div>
                        )}
                      </div>
                      {data.urgent_dates?.length > 0 && (
                        <div className="overflow-x-auto border border-[#c7d8f5] rounded-xl bg-[#fbf7ef] mt-2">
                          <table className="w-full border-collapse text-sm">
                            <thead>
                              <tr className="text-[11px] uppercase tracking-wider">
                                <th className="py-2.5 px-3.5 text-left">Admission Milestone</th>
                                <th className="py-2.5 px-3.5 text-left">Date</th>
                                <th className="py-2.5 px-3.5 text-left">Notes</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#dbeafe]">
                              {data.urgent_dates.map((ud: any, idx: number) => (
                                <tr key={ud.id || idx}>
                                  <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d]">
                                    {ud.title}
                                    {ud.isUrgent && (
                                      <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-red-50 text-red-600 border border-red-200">
                                        Urgent
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-[#0f766e] font-medium whitespace-nowrap">{ud.date}</td>
                                  <td className="py-2.5 px-3.5 text-slate-600">{ud.notes || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>

                    {data.admission_steps?.length > 0 && (
                      <section className="py-5 space-y-3">
                        <h3 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#35d0c0] pl-3">
                          Admission Process
                        </h3>
                        <ol className="space-y-2">
                          {data.admission_steps.map((step: string, idx: number) => (
                            <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                              <span className="w-5 h-5 rounded-full bg-[#1d4ed8] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="pt-0.5">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </section>
                    )}

                    {(data.documents_required?.length > 0 || data.documents_optional?.length > 0) && (
                      <section className="py-5 space-y-3">
                        <h3 className="text-base font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                          Documents Checklist
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {data.documents_required?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0f1f3d] mb-2">Required Documents</h4>
                              <ul className="space-y-1.5">
                                {data.documents_required.map((doc: string, idx: number) => (
                                  <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                                    <Check className="w-3.5 h-3.5 text-[#0f766e] shrink-0 mt-0.5" />
                                    <span>{doc}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {data.documents_optional?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Optional / If Applicable</h4>
                              <ul className="space-y-1.5">
                                {data.documents_optional.map((doc: string, idx: number) => (
                                  <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                                    <span className="text-slate-400">•</span>
                                    <span>{doc}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </section>
                    )}
                  </>
                )}

                {data.entrance_exams?.length > 0 && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                      {data.popular_name || data.name} — Entrance Exams Accepted ({data.entrance_exams.length})
                    </h2>
                    <div className="overflow-x-auto border border-[#c7d8f5] rounded-xl bg-[#fbf7ef]">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#e8f0fe] text-slate-500 text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Entrance Exam</th>
                            <th className="py-2.5 px-3.5 text-left">Event / Stage</th>
                            <th className="py-2.5 px-3.5 text-right">Schedule / Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#dbeafe]">
                          {data.entrance_exams.map((ex: any) => (
                            <tr key={ex.id} className="hover:bg-[#e8f0fe]/70">
                              <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d]">{cleanText(ex.exam)}</td>
                              <td className="py-2.5 px-3.5 text-slate-500">{cleanText(ex.event) || 'Admission / Selection'}</td>
                              <td className="py-2.5 px-3.5 text-right font-medium text-[#0f766e]">{cleanText(ex.date_text) || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {data.important_dates?.length > 0 && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#35d0c0] pl-3">
                      {data.popular_name || data.name} — Important Admission Dates ({data.important_dates.length})
                    </h2>
                    <div className="overflow-x-auto border border-[#c7d8f5] rounded-xl bg-[#fbf7ef]">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#e8f0fe] text-slate-500 text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Event</th>
                            <th className="py-2.5 px-3.5 text-left">Course / Exam</th>
                            <th className="py-2.5 px-3.5 text-left">Date</th>
                            <th className="py-2.5 px-3.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#dbeafe]">
                          {data.important_dates.map((dt: any) => (
                            <tr key={dt.id} className="hover:bg-[#e8f0fe]/70">
                              <td className="py-2.5 px-3.5 font-medium text-[#0f1f3d]">{cleanText(dt.event)}</td>
                              <td className="py-2.5 px-3.5 text-slate-500">{cleanText([dt.course, dt.exam].filter(Boolean).join(' · ')) || 'All Programmes'}</td>
                              <td className="py-2.5 px-3.5 text-[#0f1f3d]">{cleanText(dt.date_text) || '—'}</td>
                              <td className="py-2.5 px-3.5 text-right">
                                <span className="px-2.5 py-0.5 text-[11px] rounded-full border border-[#bfdbfe] text-[#1e3a8a] capitalize">
                                  {dt.status || 'upcoming'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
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
                <div className="divide-y divide-[#c7d8f5]">
                  <section className="pb-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                        Cutoffs ({deduped.length})
                      </h2>
                      <span className="text-xs text-slate-500">Grouped by Exam &amp; Year</span>
                    </div>
                    <input
                      value={cutoffQuery}
                      onChange={(e) => setCutoffQuery(e.target.value)}
                      placeholder="Search a branch, exam, or category"
                      aria-label="Search cutoff"
                      className="w-full h-10 px-3.5 text-sm text-[#0f1f3d] bg-[#e8f0fe] border border-[#c7d8f5] rounded-xl outline-none focus:border-[#35d0c0]"
                    />
                  </section>
                  {Object.entries(byExamYear).map(([groupTitle, rows]) => {
                    const isScholarship =
                      groupTitle.toLowerCase().includes('scholarship') ||
                      rows.every((r: any) => /^\d+%/.test(String(r.course || '').trim()));
                    const hasRound = !isScholarship && rows.some((r: any) => r.round && String(r.round).trim() !== '—');
                    const hasOpening = !isScholarship && rows.some((r: any) => r.opening_rank != null);
                    const hasCategory = rows.some((r: any) => r.category || r.quota);

                    return (
                      <section key={groupTitle} className="py-5 last:pb-0 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base md:text-lg font-semibold text-[#0f1f3d]">
                            {groupTitle} {isScholarship ? '' : 'Cutoffs '}({rows.length})
                          </h3>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] border border-blue-200/70">
                            {isScholarship ? 'Scholarship Criteria' : groupTitle}
                          </span>
                        </div>
                        <div className="overflow-x-auto max-h-[420px] overflow-y-auto border border-[#c7d8f5] rounded-xl">
                          <table className="w-full border-collapse text-sm">
                            <thead className="sticky top-0 bg-[#1e3a8a] text-white">
                              <tr className="text-white text-[11px] uppercase tracking-wider">
                                <th className="py-2.5 px-3.5 text-left">
                                  {isScholarship ? 'Scholarship Waiver' : 'Programme / Branch'}
                                </th>
                                {hasRound && <th className="py-2.5 px-3.5 text-left">Round</th>}
                                {hasCategory && (
                                  <th className="py-2.5 px-3.5 text-left">
                                    {isScholarship ? 'Eligibility / Category' : 'Category / Quota'}
                                  </th>
                                )}
                                {hasOpening && <th className="py-2.5 px-3.5 text-right">Opening</th>}
                                <th className="py-2.5 px-3.5 text-right">
                                  {isScholarship ? 'Min. Score / %' : 'Closing'}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#dbeafe]">
                              {rows.slice(0, 100).map((ct: any) => {
                                const prog =
                                  ct.course && ct.course !== ct.category
                                    ? ct.course
                                    : ct.source_table || ct.metric_label || 'General';
                                return (
                                  <tr key={ct.id} className="hover:bg-[#e8f0fe]/70">
                                    <td className="py-2.5 px-3.5 text-[#0f1f3d] font-medium">{prog}</td>
                                    {hasRound && <td className="py-2.5 px-3.5 text-slate-500">{ct.round || '—'}</td>}
                                    {hasCategory && (
                                      <td className="py-2.5 px-3.5 text-slate-700">
                                        {[ct.category, ct.quota].filter(Boolean).join(' · ') || '—'}
                                      </td>
                                    )}
                                    {hasOpening && (
                                      <td className="py-2.5 px-3.5 text-right tabular-nums">{ct.opening_rank ?? '—'}</td>
                                    )}
                                    <td className="py-2.5 px-3.5 text-right tabular-nums text-[#0f766e] font-semibold">
                                      {ct.closing_rank != null
                                        ? isScholarship
                                          ? `${ct.closing_rank}%`
                                          : ct.closing_rank
                                        : '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </section>
                    );
                  })}
                </div>
              );
            })()}

            {/* TAB 6: PLACEMENTS */}
            {currentTab === 'placements' && (
              <div className="divide-y divide-[#c7d8f5]">
                {(data.highest_package_lpa ||
                  data.average_package_lpa ||
                  data.median_package_lpa ||
                  data.placement_percent ||
                  data.placements?.length > 0) && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-4">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#35d0c0] pl-3">
                      Placement Report
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#c7d8f5] border-y border-[#dbeafe] py-3">
                      {data.highest_package_lpa && (
                        <div className="px-4 py-1 first:pl-0">
                          <small className="block text-[11px] uppercase text-slate-500">Highest package</small>
                          <b className="text-lg font-bold text-[#0f766e] tabular-nums">₹{data.highest_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.average_package_lpa && (
                        <div className="px-4 py-1">
                          <small className="block text-[11px] uppercase text-slate-500">Average package</small>
                          <b className="text-lg font-bold text-[#0f1f3d] tabular-nums">₹{data.average_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.median_package_lpa && (
                        <div className="px-4 py-1">
                          <small className="block text-[11px] uppercase text-slate-500">Median package</small>
                          <b className="text-lg font-bold text-[#0f1f3d] tabular-nums">₹{data.median_package_lpa} LPA</b>
                        </div>
                      )}
                      {data.placement_percent && (
                        <div className="px-4 py-1">
                          <small className="block text-[11px] uppercase text-slate-500">Placement rate</small>
                          <b className="text-lg font-bold text-[#0f766e] tabular-nums">{data.placement_percent}%</b>
                        </div>
                      )}
                    </div>

                    {data.placements?.length > 0 && (
                      <div className="overflow-x-auto border border-[#c7d8f5] rounded-xl">
                        <table className="w-full border-collapse text-sm">
                          <thead>
                            <tr className="bg-[#e8f0fe] text-slate-500 text-[11px] uppercase tracking-wider">
                              <th className="py-2.5 px-3.5 text-left">Year</th>
                              <th className="py-2.5 px-3.5 text-left">Course</th>
                              <th className="py-2.5 px-3.5 text-right">Highest</th>
                              <th className="py-2.5 px-3.5 text-right">Average</th>
                              <th className="py-2.5 px-3.5 text-right">Median</th>
                              <th className="py-2.5 px-3.5 text-right">Placed %</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#dbeafe]">
                            {data.placements.map((p: any) => (
                              <tr key={p.id}>
                                <td className="py-2.5 px-3.5 tabular-nums">{p.year || '–'}</td>
                                <td className="py-2.5 px-3.5 text-[#0f1f3d]">{p.course || 'Overall'}</td>
                                <td className="py-2.5 px-3.5 text-right tabular-nums text-[#0f766e]">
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
                  </section>
                )}

                {data.recruiters?.length > 0 && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">Top Recruiters</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-5 gap-y-2 text-slate-700">
                      {data.recruiters.map((r: any) => (
                        <span
                          key={r.id}
                          className="inline-flex items-center gap-2 py-1 text-xs font-medium border-b border-[#dbeafe]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#35d0c0] shrink-0" />
                          <span>{r.company_name}</span>
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* TAB 7: RANKINGS, RESULTS, ALUMNI, REVIEWS & FAQS */}
            {currentTab === 'rankings' && (
              <div className="divide-y divide-[#c7d8f5]">
                {kind === 'boarding_school' && data.show_results !== false && data.results?.length > 0 && (
                  <section className="py-5 first:pt-0 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                      Board Examination Results
                    </h2>
                    <div className="overflow-x-auto border border-[#c7d8f5] rounded-xl bg-[#fbf7ef]">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Year</th>
                            <th className="py-2.5 px-3.5 text-left">Board</th>
                            <th className="py-2.5 px-3.5 text-left">Class / Level</th>
                            <th className="py-2.5 px-3.5 text-right">Pass %</th>
                            <th className="py-2.5 px-3.5 text-right">Distinction %</th>
                            <th className="py-2.5 px-3.5 text-right">Top Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#dbeafe]">
                          {data.results.map((r: any, idx: number) => (
                            <tr key={idx}>
                              <td className="py-2.5 px-3.5 font-semibold text-[#0f1f3d]">{r.year}</td>
                              <td className="py-2.5 px-3.5 text-slate-600">{r.board}</td>
                              <td className="py-2.5 px-3.5 text-slate-600">{r.level}</td>
                              <td className="py-2.5 px-3.5 text-right font-semibold text-[#0f766e] tabular-nums">{r.passPercent}%</td>
                              <td className="py-2.5 px-3.5 text-right text-slate-700 tabular-nums">{r.distinction != null ? `${r.distinction}%` : '—'}</td>
                              <td className="py-2.5 px-3.5 text-right font-semibold text-[#1d4ed8]">{r.topScore || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {kind === 'boarding_school' && data.alumni?.length > 0 && (
                  <section className="py-5 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#d8b36a] pl-3">
                      Notable Alumni &amp; Achievers
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {data.alumni.map((al: any, idx: number) => (
                        <div key={idx} className="p-3 rounded-xl border border-[#c7d8f5] bg-[#fbf7ef] space-y-0.5">
                          <b className="text-sm text-[#0f1f3d] block">{al.name}</b>
                          <small className="text-xs text-[#0f766e] font-semibold block">
                            {[al.batch ? `Batch ${al.batch}` : null, al.rank].filter(Boolean).join(' · ')}
                          </small>
                          {al.wentTo && <p className="text-xs text-slate-600">{al.wentTo}</p>}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {kind === 'boarding_school' && data.reviews_list?.length > 0 && (
                  <section className="py-5 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#35d0c0] pl-3">
                      Parent &amp; Student Reviews ({data.reviews_list.length})
                    </h2>
                    <div className="divide-y divide-[#dbeafe]">
                      {data.reviews_list.map((rv: any, idx: number) => (
                        <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <b className="text-sm text-[#0f1f3d]">{rv.author || 'Parent'}</b>
                            {rv.rating && <span className="text-xs font-semibold text-amber-700">★ {rv.rating}</span>}
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{rv.comment || rv.text}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {data.rankings?.length > 0 && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#d8b36a] pl-3">Rankings</h2>
                    <div className="divide-y divide-[#dbeafe]">
                      {data.rankings.map((rk: any) => (
                        <div
                          key={rk.id}
                          className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                        >
                          <div>
                            <div className="font-semibold text-[#0f1f3d] text-sm">{rk.agency}</div>
                            <div className="text-xs text-slate-500">{[rk.category, rk.year].filter(Boolean).join(' · ')}</div>
                          </div>
                          <b className="text-xl font-bold text-amber-700 tabular-nums">#{rk.rank}</b>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {(() => {
                  const instLabel = data.popular_name || data.name;
                  const locCity = data.city || data.state || 'India';
                  const locState = data.state || '';
                  const templateFaqs = [
                    {
                      id: 'tpl-fee',
                      question: `What is the fee at ${instLabel}, ${locCity}?`,
                      answer: `The verified fee structure for ${instLabel}, ${locCity}${locState ? `, ${locState}` : ''} is listed in the Fee Structure section above. Contact the admissions office for scholarship and instalment options.`,
                    },
                    {
                      id: 'tpl-adm',
                      question: `How can I apply for admission to ${instLabel}, ${locCity}${locState ? `, ${locState}` : ''}?`,
                      answer: `You can submit an online admission enquiry or schedule a campus visit directly on AdmissionQuest for ${instLabel}, ${locCity}.`,
                    },
                  ];
                  const profileFaqs = data.faqs?.length > 0 ? data.faqs : templateFaqs;
                  return (
                    <section className="py-5 first:pt-0 last:pb-0 space-y-2.5">
                      <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3 mb-2">
                        Frequently Asked Questions — {instLabel}, {locCity}
                      </h2>
                      {profileFaqs.map((fq: any) => (
                        <details
                          key={fq.id}
                          open={openProfileFaq === fq.id}
                          className="rounded-xl border border-[#bfdbfe] px-4 py-3 transition-colors"
                          style={{ backgroundColor: '#eef4ff', color: '#0f1f3d' }}
                        >
                          <summary
                            onClick={(e) => {
                              e.preventDefault();
                              setOpenProfileFaq((prev) => (prev === fq.id ? null : fq.id));
                            }}
                            className="cursor-pointer font-semibold text-sm"
                            style={{ color: '#0f1f3d' }}
                          >
                            {cleanText(fq.question)}
                          </summary>
                          <p className="text-sm mt-2 leading-relaxed" style={{ color: '#334155' }}>
                            {cleanText(fq.answer)}
                          </p>
                        </details>
                      ))}
                    </section>
                  );
                })()}
              </div>
            )}

            {/* TAB 7A: DEDICATED SCHOLARSHIPS TAB */}
            {currentTab === 'scholarships' && data.scholarships?.length > 0 && (
              <div className="divide-y divide-[#c7d8f5]">
                <section className="py-5 first:pt-0 last:pb-0 space-y-3">
                  <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#35d0c0] pl-3">
                    {data.section_headings?.scholarships || 'Scholarships & Financial Aid'} ({data.scholarships.length})
                  </h2>
                  <div className="divide-y divide-[#dbeafe]">
                    {data.scholarships.map((sc: any) => (
                      <div key={sc.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex justify-between gap-2">
                          <b className="text-[#0f1f3d] text-sm">{sc.name}</b>
                          {sc.amount_raw && <span className="text-xs text-[#0f766e] font-semibold shrink-0">{sc.amount_raw}</span>}
                        </div>
                        {sc.eligibility && <p className="text-xs text-slate-700 leading-relaxed">{sc.eligibility}</p>}
                        {sc.details && <p className="text-xs text-slate-500 leading-relaxed">{sc.details}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* CUSTOM SUPER ADMIN TABS */}
            {currentTab.startsWith('custom_') && Array.isArray(data.custom_tabs) && (() => {
              const ct = data.custom_tabs.find((x: any) => `custom_${x.key}` === currentTab);
              if (!ct) return null;
              return (
                <div className="py-4 space-y-3">
                  <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">{ct.title || ct.label}</h2>
                  <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{ct.content}</div>
                </div>
              );
            })()}

            {/* TAB 7B: VERIFIED REVIEWS — GURUKUL GATEWAY MULTI-PARAMETER REVIEW SYSTEM */}
            {currentTab === 'reviews' && data?.id && (
              <div className="divide-y divide-[#c7d8f5]">
                <ProfileReviewsSection
                  kind={kind}
                  institutionId={data.id}
                  institutionName={data.popular_name || data.name}
                />
              </div>
            )}

            {/* TAB 8: CAMPUS & CONTACT — CLEAN EDITORIAL SECTIONS */}
            {currentTab === 'campus' && (
              <div className="divide-y divide-[#c7d8f5]">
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
                    <section className="py-5 first:pt-0 last:pb-0 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#35d0c0] pl-3">{data.popular_name || data.name}, {data.city || data.state} — Campus Facilities</h2>
                        {shortTags.length > 0 && (
                          <span className="text-xs text-slate-500">{shortTags.length} facilities available</span>
                        )}
                      </div>
                      {shortTags.length > 0 && (
                        <div className="flex flex-wrap gap-x-5 gap-y-2">
                          {shortTags.map((fac: any) => (
                            <span
                              key={fac.id}
                              className="py-0.5 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5"
                            >
                              <span className="text-[#0f766e]">✓</span>
                              <span>{fac.facility}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      {detailNotes.length > 0 && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => setShowFacilityDetails((v) => !v)}
                            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#e8f0fe] border border-[#c7d8f5] hover:border-[#35d0c0]/60 text-sm font-medium text-[#0f1f3d] transition cursor-pointer"
                          >
                            <span>View Detailed Facility Descriptions ({detailNotes.length})</span>
                            <span className="text-[#0f766e] text-xs font-semibold">
                              {showFacilityDetails ? 'Hide ▴' : 'Expand ▾'}
                            </span>
                          </button>
                          {showFacilityDetails && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-2 mt-3 bg-[#fbf7ef] border border-[#c7d8f5] rounded-xl p-3.5">
                              {detailNotes.map((fac: any) => {
                                const raw = String(fac.facility || '').trim();
                                const firstSpace = raw.indexOf(' ');
                                const title = raw.length > 45 && firstSpace > 0 ? raw.slice(0, firstSpace) : raw;
                                const body = raw.length > 45 && firstSpace > 0 ? raw.slice(firstSpace + 1) : fac.description;
                                return (
                                  <div key={`note-${fac.id}`} className="py-1.5 border-b border-[#dbeafe] space-y-0.5">
                                    <b className="text-xs font-semibold text-[#1d4ed8] block">{title}</b>
                                    <p className="text-[11px] text-slate-700 leading-snug">{body}</p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                  );
                })()}

                {data.images?.length > 0 && (
                  <section id="gallery-section" className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#35d0c0] pl-3">{data.popular_name || data.name}, {data.city || data.state} — Photo Gallery</h2>
                      <span className="text-xs text-slate-500">Click any photo to view full screen ({data.images.length})</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {data.images.map((img: any, idx: number) => {
                        const src = img.image || img.url;
                        return (
                          <button
                            key={img.id || idx}
                            type="button"
                            onClick={() => setLightboxIdx(idx)}
                            className="group aspect-[4/3] rounded-xl border border-[#c7d8f5] overflow-hidden bg-[#e8f0fe] hover:border-[#35d0c0] transition cursor-pointer relative"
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
                  </section>
                )}

                {kind === 'boarding_school' && data.videos?.length > 0 && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">Campus Video Tours</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {data.videos.map((vid: any, idx: number) => (
                        <div key={idx} className="rounded-xl overflow-hidden border border-[#c7d8f5] bg-[#fbf7ef]">
                          {vid.youtubeId && (
                            <iframe
                              title={vid.title || `Campus Video ${idx + 1}`}
                              className="w-full aspect-video border-0"
                              src={`https://www.youtube.com/embed/${vid.youtubeId}`}
                              allowFullScreen
                              loading="lazy"
                            />
                          )}
                          {vid.title && <div className="px-3 py-2 text-xs font-semibold text-[#0f1f3d]">{vid.title}</div>}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {data.documents?.length > 0 && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">Documents &amp; Brochures</h2>
                    <div className="flex flex-wrap gap-2.5">
                      {data.documents.map((doc: any) => (
                        <a
                          key={doc.id}
                          href={doc.file || doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-4 py-2 rounded-xl border border-[rgba(53,208,192,0.4)] bg-[#e8f0fe] text-xs font-medium text-[#0f766e]"
                        >
                          {doc.title || 'Download PDF'} ↗
                        </a>
                      ))}
                    </div>
                  </section>
                )}

                {(data.address || data.website || data.social_links?.length > 0) && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">Contact &amp; Location</h2>
                      <span className="text-xs text-[#0f766e] font-medium">
                        {[data.city, data.state].filter(Boolean).join(', ')}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                      <div className="bg-[#fbf7ef] border border-[#c7d8f5] rounded-xl p-4 divide-y divide-[#dbeafe] flex flex-col justify-center">
                        {data.address && (
                          <div className="py-3 first:pt-0 flex items-start gap-3">
                            <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#1d4ed8] border border-blue-200/70 flex items-center justify-center shrink-0 mt-0.5">
                              <MapPin className="w-4 h-4" />
                            </span>
                            <div>
                              <small className="block text-[10px] uppercase tracking-wider text-slate-500">Address</small>
                              <b className="text-xs sm:text-sm font-medium text-[#0f1f3d] leading-relaxed">
                                {[data.address, data.city, data.state, data.pincode].filter(Boolean).join(', ')}
                              </b>
                            </div>
                          </div>
                        )}
                        {(data.website || data.social_links?.length > 0) && (
                          <div className="pt-3 flex flex-wrap items-center justify-between gap-4">
                            {data.website && (
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-8 h-8 rounded-lg bg-[#d8b36a]/15 text-amber-700 flex items-center justify-center shrink-0">
                                  <Globe className="w-4 h-4" />
                                </span>
                                <div className="min-w-0">
                                  <small className="block text-[10px] uppercase tracking-wider text-slate-500">Official Website</small>
                                  <a href={data.website} target="_blank" rel="noreferrer" className="text-xs sm:text-sm font-medium text-[#1d4ed8] hover:underline break-all">
                                    {data.website.replace(/^https?:\/\//, '')} ↗
                                  </a>
                                </div>
                              </div>
                            )}
                            {data.social_links?.length > 0 && (
                              <div className="flex flex-wrap items-center gap-2">
                                {data.social_links.map((sl: any) => {
                                  const p = String(sl.platform || '').toLowerCase();
                                  const iconColor = p.includes('insta')
                                    ? 'text-pink-600 hover:border-pink-400 hover:bg-pink-50'
                                    : p.includes('link')
                                      ? 'text-blue-700 hover:border-blue-400 hover:bg-blue-50'
                                      : p.includes('you')
                                        ? 'text-red-600 hover:border-red-400 hover:bg-red-50'
                                        : p.includes('face')
                                          ? 'text-blue-600 hover:border-blue-400 hover:bg-blue-50'
                                          : 'text-[#11213d] hover:border-[#3d7bff] hover:bg-blue-50';
                                  return (
                                    <a
                                      key={sl.id}
                                      href={sl.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label={sl.platform}
                                      title={sl.platform}
                                      className={`w-9 h-9 rounded-full border border-[#c7d8f5] bg-[#fbf7ef] flex items-center justify-center transition ${iconColor}`}
                                    >
                                      {p.includes('insta') ? (
                                        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                                          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                                          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                                        </svg>
                                      ) : p.includes('link') ? (
                                        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                                          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
                                          <circle cx="4" cy="4" r="2" />
                                        </svg>
                                      ) : p.includes('you') ? (
                                        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                                          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                                        </svg>
                                      ) : p.includes('face') ? (
                                        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                                          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                                        </svg>
                                      ) : p.includes('twit') || p === 'x' ? (
                                        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                        </svg>
                                      ) : (
                                        <Globe className="w-4 h-4" />
                                      )}
                                    </a>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#c7d8f5] overflow-hidden bg-[#e8f0fe] min-h-[240px] flex flex-col">
                        {data.latitude && data.longitude ? (
                          <>
                            <iframe
                              title={`${data.name} Map`}
                              className="w-full flex-1 min-h-[200px] border-0"
                              loading="lazy"
                              src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(data.longitude) - 0.02}%2C${Number(data.latitude) - 0.02}%2C${Number(data.longitude) + 0.02}%2C${Number(data.latitude) + 0.02}&layer=mapnik&marker=${data.latitude}%2C${data.longitude}`}
                            />
                            <div className="px-3 py-2 border-t border-[#c7d8f5] flex justify-between text-xs">
                              <span className="text-slate-500 tabular-nums">{data.latitude}, {data.longitude}</span>
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${data.latitude},${data.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#0f766e] hover:underline"
                              >
                                Get Directions ↗
                              </a>
                            </div>
                          </>
                        ) : (
                          <div className="flex-1 flex items-center justify-center p-6 text-sm text-slate-500">
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data.name} ${data.city} ${data.state}`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#0f766e] underline"
                            >
                              Open {data.name} on Google Maps ↗
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                )}
              </div>
            )}
          </main>

          {/* STICKY RIGHT SIDEBAR — INDEPENDENTLY SCROLLABLE WHEN TALLER THAN VIEWPORT */}
          <aside className="lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-96px)] lg:overflow-y-auto space-y-4">
            <form
              onSubmit={handleLeadSubmit}
              className="bg-[#fbf7ef] border border-[#93b4f5] rounded-2xl overflow-hidden shadow-sm"
            >
              <div
                className="px-5 py-3.5 text-white shadow-[inset_0_1px_0_rgba(147,197,253,0.35),0_4px_14px_rgba(8,17,34,0.24)]"
                style={{ background: 'linear-gradient(125deg, #142749 0%, #1c3a6b 38%, #275394 52%, #1a3561 68%, #142749 100%)' }}
              >
                <div className="text-[10px] font-bold tracking-[0.12em] uppercase text-[#93c5fd]">
                  <span>FREE COUNSELLING</span>
                </div>
                <h2 className="text-base font-semibold text-white mt-0.5">
                  {kind === 'boarding_school'
                    ? 'Your next school is one conversation away'
                    : 'Talk to a counsellor'}
                </h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  Share a few details and a counsellor will reach out.
                </p>
              </div>
              <div className="p-5 space-y-3">

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    {kind === 'boarding_school' ? 'Parent name' : 'Student name'}
                  </label>
                  <input
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    placeholder="Full name"
                    aria-label="Full name"
                    className="w-full h-9 px-3 text-xs text-[#0f1f3d] bg-[#e8f0fe] border border-[#bfdbfe] rounded-lg outline-none focus:border-[#3d7bff]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      value={leadForm.phone}
                      onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                      placeholder="+91"
                      aria-label="Phone"
                      inputMode="tel"
                      className="w-full h-9 px-3 text-xs text-[#0f1f3d] bg-[#e8f0fe] border border-[#bfdbfe] rounded-lg outline-none focus:border-[#3d7bff]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={leadForm.email}
                      onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                      placeholder="you@email.com"
                      aria-label="Email"
                      className="w-full h-9 px-3 text-xs text-[#0f1f3d] bg-[#e8f0fe] border border-[#bfdbfe] rounded-lg outline-none focus:border-[#3d7bff]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    {kind === 'boarding_school' ? 'Class' : 'Course / Stream'}
                  </label>
                  <select
                    value={leadForm.interest}
                    onChange={(e) => setLeadForm({ ...leadForm, interest: e.target.value })}
                    aria-label={kind === 'boarding_school' ? 'Select class' : 'Select course'}
                    className="w-full h-9 px-3 text-xs text-[#0f1f3d] bg-[#e8f0fe] border border-[#bfdbfe] rounded-lg outline-none focus:border-[#3d7bff]"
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

              <p className="text-[11px] text-slate-500">
                By submitting you agree to the <Link href="/#privacy" className="text-[#1d4ed8] hover:underline">Privacy Policy</Link> and <Link href="/#terms" className="text-[#1d4ed8] hover:underline">Terms</Link>.
              </p>

              <button
                type="submit"
                disabled={leadLoading}
                className="w-full h-10 rounded-xl text-xs font-semibold text-[#0f1f3d] bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] text-white hover:brightness-110 transition cursor-pointer inline-flex items-center justify-center gap-2 shadow-md"
              >
                <span>{leadLoading ? 'Submitting...' : 'Get free counselling'}</span>
                <span>&rarr;</span>
              </button>
              {leadStatus && <p className="text-xs text-[#0f766e] mt-1">{leadStatus}</p>}
              </div>
            </form>

            <div className="bg-[#fbf7ef] border border-[#93b4f5] rounded-2xl overflow-hidden shadow-sm">
              <div
                className="px-5 py-3 flex items-center justify-between shadow-[inset_0_1px_0_rgba(147,197,253,0.35),0_4px_14px_rgba(8,17,34,0.24)]"
                style={{ background: 'linear-gradient(125deg, #142749 0%, #1c3a6b 38%, #275394 52%, #1a3561 68%, #142749 100%)' }}
              >
                <h2 className="text-base font-semibold text-white">Quick facts</h2>
                <span className="w-2 h-2 rounded-full bg-[#35d0c0]" />
              </div>
              <div className="p-5 text-xs text-slate-500 divide-y divide-[#dbeafe]">
                {[
                  ['Location', [data.city, data.state].filter(Boolean).join(', ')],
                  ['Type', data.ownership],
                  ['Established', data.established_year],
                  ['Exams', examsSummary],
                  ['Boards', kind === 'boarding_school' ? (data.boards || []).join(', ') : ''],
                ]
                  .filter(([, val]) => Boolean(val))
                  .map(([k, val]) => (
                    <div
                      key={String(k)}
                      className="flex justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                    >
                      <span className="text-slate-500 shrink-0">{k}</span>
                      <b className="text-[#0f1f3d] text-right font-semibold">{val}</b>
                    </div>
                  ))}
              </div>
            </div>
          </aside>
        </div>

        {/* FULL-WIDTH SIMILAR & RECOMMENDED COLLEGES (NO SIDEBAR FORM BESIDE THEM) */}
        {(similarItems.length > 0 || recommendedItems.length > 0) && (
          <div className="mt-6 space-y-5">
            {similarItems.length > 0 && (
              <section
                className="border rounded-2xl p-5 shadow-sm space-y-4"
                style={{ backgroundColor: '#f8fbff', borderColor: '#c7d8f5' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold border-l-2 border-[#1d4ed8] pl-3" style={{ color: '#0f1f3d' }}>
                    Similar {kind === 'boarding_school' ? 'Boarding Schools' : 'Colleges'} in {[data.city, data.state].filter(Boolean).join(', ')}
                  </h2>
                  <Link
                    href={`${kind === 'boarding_school' ? '/boarding-schools' : '/colleges'}?${data.state ? `state=${encodeURIComponent(data.state)}&` : ''}${data.city ? `city=${encodeURIComponent(data.city)}` : ''}`}
                    className="text-xs font-bold text-[#1d4ed8] hover:underline"
                  >
                    See more in {[data.city, data.state].filter(Boolean).join(', ')} →
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {similarItems.map((item: any) => (
                    <TicketCard
                      key={item.id}
                      id={item.id}
                      slug={item.slug}
                      name={item.name}
                      city={item.city}
                      state={item.state}
                      badge={item.ownership || item.boarding_type || 'College'}
                      chips={item.top_courses?.length ? item.top_courses : item.boards || ['Degree']}
                      feeText={item.min_fee_inr ? `₹${(item.min_fee_inr / 100000).toFixed(1)}L / yr` : undefined}
                      href={kind === 'boarding_school' ? `/boarding-school/${item.slug}` : `/college/${item.slug}`}
                      imageUrl={item.cover_image || item.cover_image_url}
                      rating={item.rating}
                      establishedYear={item.established_year}
                      coursesCount={item.courses_count}
                      shortDescription={item.short_description}
                      compact
                    />
                  ))}
                </div>
              </section>
            )}

            {recommendedItems.length > 0 && (
              <section
                className="border rounded-2xl p-5 shadow-sm space-y-4"
                style={{ backgroundColor: '#f8fbff', borderColor: '#c7d8f5' }}
              >
                <h2 className="text-base font-bold border-l-2 border-[#0f766e] pl-3" style={{ color: '#0f1f3d' }}>
                  Recommended {kind === 'boarding_school' ? 'Boarding Schools' : 'Colleges'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {recommendedItems.map((item: any) => (
                    <TicketCard
                      key={item.id}
                      id={item.id}
                      slug={item.slug}
                      name={item.name}
                      city={item.city}
                      state={item.state}
                      badge={item.ownership || item.boarding_type || 'Recommended'}
                      chips={item.top_courses?.length ? item.top_courses : item.boards || ['Degree']}
                      feeText={item.min_fee_inr ? `₹${(item.min_fee_inr / 100000).toFixed(1)}L / yr` : undefined}
                      href={kind === 'boarding_school' ? `/boarding-school/${item.slug}` : `/college/${item.slug}`}
                      imageUrl={item.cover_image || item.cover_image_url}
                      rating={item.rating}
                      establishedYear={item.established_year}
                      coursesCount={item.courses_count}
                      shortDescription={item.short_description}
                      compact
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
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

      <SiteFooter />

      {/* FLOATING HOME BUTTON */}
      <div className="group fixed bottom-5 right-5 z-50 flex items-center transform-gpu">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-full mr-2.5 whitespace-nowrap rounded-full bg-[#0f1f3d] border border-[#3d7bff]/40 px-3 py-1 text-[11px] font-semibold text-white shadow-md opacity-0 translate-x-1.5 transform-gpu transition-[opacity,transform] duration-150 ease-out group-hover:opacity-100 group-hover:translate-x-0"
        >
          Home
        </span>
        <Link
          href="/"
          prefetch={true}
          aria-label="Go to Homepage"
          title="Go to Homepage"
          className="w-11 h-11 rounded-full bg-[#0f1f3d] border border-[#3d7bff]/70 text-white shadow-[0_6px_20px_rgba(13,25,48,0.65)] hover:bg-[#2563eb] transform-gpu will-change-transform transition-transform duration-150 ease-out hover:scale-105 active:scale-95 flex items-center justify-center"
        >
          <Home className="w-5 h-5" />
        </Link>
      </div>
      <FavouriteAuthModal open={showFavAuth} onClose={() => setShowFavAuth(false)} institutionName={data?.name || ''} />
    </div>
  );
};

