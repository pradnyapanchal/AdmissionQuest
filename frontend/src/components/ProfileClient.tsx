'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Award, BarChart3, BookOpen, Briefcase, Building2, Calendar, CheckCircle2, ChevronLeft, ChevronRight, Eye, Globe, GraduationCap, Heart, Home, Images, IndianRupee, Landmark, Mail, MapPin, Phone, Users, X } from 'lucide-react';
import { api, getStoredUser } from '@/lib/api';
import { FavouriteAuthModal } from '@/components/FavouriteAuthModal';
import { TicketCard } from './TicketCard';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { MobileBottomNav } from './MobileBottomNav';
import { ProfileReviewsSection } from './ProfileReviewsSection';
import { InstitutionMapEmbed } from './InstitutionMapEmbed';
import { PortalLoadingLogo } from './PortalLoadingLogo';
import CategoryContactBar from './CategoryContactBar';
import { getLocationHref } from '@/lib/seo';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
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

function formatSectionHeading(rawName?: string | null, city?: string | null, state?: string | null): string {
  const base = String(rawName || '')
    .replace(/[-–]\s*[A-Z]\b/g, '')
    .replace(/,\s*$/, '')
    .trim();
  const parts: string[] = [base];
  const lowerBase = base.toLowerCase();
  if (city && !lowerBase.includes(city.trim().toLowerCase())) {
    parts.push(city.trim());
  }
  if (state && !lowerBase.includes(state.trim().toLowerCase()) && state.trim().toLowerCase() !== (city || '').trim().toLowerCase()) {
    parts.push(state.trim());
  }
  return parts.filter(Boolean).join(', ');
}

const inFlightTrackViews = new Map<string, Promise<number | null>>();

const TAB_ICONS: Record<TabKey, React.ReactNode> = {
  overview: <Home className="w-3.5 h-3.5 shrink-0" />,
  courses: <BookOpen className="w-3.5 h-3.5 shrink-0" />,
  fees: <IndianRupee className="w-3.5 h-3.5 shrink-0" />,
  admission: <Landmark className="w-3.5 h-3.5 shrink-0" />,
  cutoffs: <BarChart3 className="w-3.5 h-3.5 shrink-0" />,
  placements: <Briefcase className="w-3.5 h-3.5 shrink-0" />,
  rankings: <Award className="w-3.5 h-3.5 shrink-0" />,
  scholarships: <Landmark className="w-3.5 h-3.5 shrink-0" />,
  reviews: <GraduationCap className="w-3.5 h-3.5 shrink-0" />,
  campus: <MapPin className="w-3.5 h-3.5 shrink-0" />,
};

export const ProfileClient: React.FC<{
  kind: 'college' | 'boarding_school';
  slug: string;
  initialData?: any;
  initialTab?: TabKey;
  routeBase?: string;
}> = ({
  kind,
  slug,
  initialData,
  initialTab = 'overview',
  routeBase,
}) => {
  const router = useRouter();
  const [data, setData] = useState<any>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  const [courseLevel, setCourseLevel] = useState('All');
  const [cutoffQuery, setCutoffQuery] = useState('');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<{ title: string; desc: string } | null>(null);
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
  const canGoBackRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let hadInApp = false;
    try {
      hadInApp = sessionStorage.getItem('aq_in_app') === '1';
      sessionStorage.setItem('aq_in_app', '1');
    } catch {}
    let sameOriginRef = false;
    try {
      if (document.referrer) {
        sameOriginRef = new URL(document.referrer).origin === window.location.origin;
      }
    } catch {}
    canGoBackRef.current = window.history.length > 1 && (hadInApp || sameOriginRef);
  }, [slug]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('enquire') === '1' || window.location.hash === '#profile-counselling-form') {
      window.setTimeout(() => {
        const el = document.getElementById('profile-counselling-form');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const input = el.querySelector('input');
          if (input instanceof HTMLInputElement) input.focus();
        }
      }, 220);
    }
  }, [slug]);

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
        try {
          const raw = sessionStorage.getItem('aq_views_cache');
          const map = raw ? JSON.parse(raw) : {};
          map[slug] = nextCount;
          sessionStorage.setItem('aq_views_cache', JSON.stringify(map));
          window.dispatchEvent(new CustomEvent('aq-view-updated', { detail: { slug, count: nextCount } }));
        } catch {}
      }
    });

    return () => {
      active = false;
    };
  }, [kind, slug]);

  // Fetch Similar Colleges/Schools (deferred slightly so main profile paints/hydrates first)
  useEffect(() => {
    if (!data?.id) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const basePath = kind === 'boarding_school' ? '/boarding-schools/' : '/colleges/';
      const cityEp = data.city
        ? `${basePath}?city=${encodeURIComponent(data.city)}&page_size=24`
        : null;
      const stateEp = data.state
        ? `${basePath}?state=${encodeURIComponent(data.state)}&page_size=24`
        : null;

      Promise.all([
        cityEp ? api.get(cityEp).catch(() => ({ data: { results: [] } })) : Promise.resolve({ data: { results: [] } }),
        stateEp ? api.get(stateEp).catch(() => ({ data: { results: [] } })) : Promise.resolve({ data: { results: [] } }),
        api.get('/sections/homepage/').catch(() => ({ data: null })),
      ]).then(([cityRes, stateRes, hpRes]) => {
        if (cancelled) return;
        const cityList = (cityRes.data?.results || cityRes.data || []).filter((x: any) => x.slug !== slug);
        const stateList = (stateRes.data?.results || stateRes.data || []).filter((x: any) => x.slug !== slug);
        const seen = new Set<string>();
        const pool: any[] = [];
        for (const item of [...cityList, ...stateList]) {
          if (!item?.slug || seen.has(item.slug)) continue;
          seen.add(item.slug);
          pool.push(item);
        }
        const dataScore = (it: any) => {
          let s = 0;
          if (it.cover_image || it.cover_image_url) s += 30;
          if (it.logo || it.logo_url) s += 20;
          const desc = String(it.short_description || it.description || it.about || '').trim();
          if (desc.length >= 80) s += 20;
          else if (desc.length > 0) s += 8;
          if (Number(it.rating) > 0) s += 15;
          if (it.annual_fee_min_inr || it.min_fee_inr || it.highest_package_lpa) s += 10;
          if (Number(it.courses_count || 0) > 0 || (Array.isArray(it.boards) && it.boards.length > 0)) s += 8;
          if (Number(it.view_count || 0) > 0) s += 4;
          return s;
        };
        pool.sort((a, b) => dataScore(b) - dataScore(a));
        setSimilarItems(pool.slice(0, 6));

        const recEntries = (hpRes.data?.recommended || [])
          .map((r: any) => (kind === 'boarding_school' ? r.boarding_school_data : r.college_data))
          .filter((x: any) => x && x.slug !== slug);
        setRecommendedItems(recEntries.slice(0, 3));
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [data?.id, data?.city, data?.state, kind, slug]);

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

  const selectTab = (id: TabKey, tabEl?: HTMLElement | null) => {
    setActiveTab(id);
    if (typeof window !== 'undefined') {
      const basePath =
        routeBase ||
        (kind === 'boarding_school'
          ? `/boarding-school/${slug}`
          : getInstitutionProfilePath({ kind: 'college', sections: data?.sections, slug }));
      const nextPath = id === 'overview' ? basePath : `${basePath}-${id}`;
      if (window.location.pathname !== nextPath) {
        (window as any).__aqSkipNextScrollTop = true;
        window.history.replaceState(null, '', nextPath);
      }
      if (tabEl && tabEl.parentElement) {
        const container = tabEl.parentElement;
        const targetLeft = tabEl.offsetLeft - container.clientWidth / 2 + tabEl.clientWidth / 2;
        container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
      const targetEl = document.getElementById(`sec-${id}`);
      if (targetEl) {
        const y = targetEl.getBoundingClientRect().top + window.scrollY - 128;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !data) return;
    const ids = availableTabs.map((t) => t.id);
    const els = ids
      .map((id) => ({ id, el: document.getElementById(`sec-${id}`) }))
      .filter((x): x is { id: string; el: HTMLElement } => Boolean(x.el));
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const hitId = visible[0].target.id.replace(/^sec-/, '');
          if (hitId) setActiveTab(hitId);
        }
      },
      { rootMargin: '-140px 0px -60% 0px', threshold: 0.01 }
    );
    els.forEach((x) => io.observe(x.el));
    return () => io.disconnect();
  }, [data, availableTabs]);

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
    // Showcase hero uses full-width responsive CSS; no legacy left-offset shift needed
    if (rbxRef.current) rbxRef.current.style.left = '';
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

  const normalizeMediaSrc = (u?: string | null) => {
    if (!u || typeof u !== 'string') return '';
    const s = u.trim();
    const m = s.match(/^https?:\/\/(?:www\.)?(?:admissionquest\.com|191\.215\.52\.117(?::\d+)?|127\.0\.0\.1(?::\d+)?|localhost(?::\d+)?)(\/media\/.+)$/i);
    return m ? m[1] : s;
  };

  // Resolve Profile Picture (Logo) and Cover Banner from direct fields OR images array
  const logoImg =
    normalizeMediaSrc(data.logo_url) ||
    normalizeMediaSrc(data.logo) ||
    normalizeMediaSrc(data.images?.find((img: any) => img.kind === 'logo')?.url) ||
    normalizeMediaSrc(data.images?.find((img: any) => img.kind === 'logo')?.image);

  const dbPhotoCandidates = [
    normalizeMediaSrc(data.cover_image_url),
    normalizeMediaSrc(data.cover_image),
    ...(Array.isArray(data.images)
      ? [
          ...data.images.filter((img: any) => img?.kind === 'cover').map((img: any) => normalizeMediaSrc(img.url || img.image)),
          ...data.images.filter((img: any) => img?.kind !== 'logo').map((img: any) => normalizeMediaSrc(img.url || img.image)),
          ...data.images.map((img: any) => normalizeMediaSrc(img.url || img.image)),
        ]
      : []),
  ].filter((u, idx, arr): u is string => typeof u === 'string' && u.trim().length > 0 && arr.indexOf(u) === idx);

  const coverImg = dbPhotoCandidates[0] || '';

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
  const handleBack = useCallback(() => {
    if (typeof window !== 'undefined' && canGoBackRef.current && window.history.length > 1) {
      const before = window.location.href;
      router.back();
      window.setTimeout(() => {
        if (window.location.href === before) {
          router.push(backHref);
        }
      }, 180);
    } else {
      router.push(backHref);
    }
  }, [router, backHref]);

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
      {/* Unified Shared AdmissionQuest Navigation Header */}
      <SiteHeader />

      {/* PROFILE HERO WITH ENHANCED EDITORIAL BACKDROP & LARGE CUTOUT */}
      <section
        ref={heroRef}
        className="relative overflow-hidden text-[#0B1B3F]"
        style={{
          background:
            'radial-gradient(760px 440px at 14% 22%, rgba(37, 99, 235, 0.18), transparent 62%), radial-gradient(680px 420px at 88% 78%, rgba(13, 148, 136, 0.2), transparent 62%), linear-gradient(135deg, #d8e9ff 0%, #ebf4ff 48%, #d7f1f0 100%)',
          minHeight: '580px',
          padding: '28px 5% 48px',
          boxSizing: 'border-box',
        }}
      >
        {/* Subtle Editorial Decorative Glows & Architectural Grid (Matches Free Counselling #help) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[110px] -right-[90px] w-[360px] h-[360px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(37, 99, 235, 0.18) 0%, rgba(14, 165, 233, 0.06) 55%, transparent 72%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[95px] -left-[80px] w-[300px] h-[300px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(13, 148, 136, 0.18) 0%, rgba(56, 189, 248, 0.05) 58%, transparent 74%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage: 'radial-gradient(rgba(29, 78, 216, 0.28) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
        {/* Top Back Button + Breadcrumb & Views Pill Bar */}
        <div className="relative z-30 mb-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2.5 text-[#1F3559] min-w-0">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              title="Go back"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white border-[1.5px] border-[#0A3578] text-[#0A3578] hover:bg-[#0A3578] hover:text-white transition shadow-sm shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Link
              href={backHref}
              className="inline-flex items-center font-bold text-[#08214F] hover:text-[#1d4ed8] transition no-underline shrink-0"
            >
              <span>{kind === 'boarding_school' ? 'Boarding Schools' : 'Institutes'}</span>
            </Link>
            <span className="text-[#2B466E]">/</span>
            <span className="truncate font-bold text-[#08214F]">{data.name}</span>
          </nav>
          <div className="hidden sm:inline-flex items-center gap-2">
            <CategoryContactBar
              category={
                kind === 'boarding_school'
                  ? 'boarding'
                  : Array.isArray(data?.sections) && data.sections.includes('management') && !data.sections.includes('engineering')
                    ? 'management'
                    : 'engineering'
              }
              state={data?.state || ''}
              city={data?.city || ''}
              placement="detail"
            />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-[#9FC6EA] px-3 py-1 font-bold text-[#08214F] shadow-xs">
              <Eye className="w-3.5 h-3.5 text-[#0A3578]" />
              <span>{viewCount.toLocaleString('en-IN')} {viewCount === 1 ? 'view' : 'views'}</span>
            </span>
          </div>
        </div>

        <div className="relative z-20 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-7 lg:gap-10">
          {/* Info Column (2nd on mobile, 1st on desktop) */}
          <div className="order-2 lg:order-1 w-full lg:w-[48%] flex flex-col items-start sm:items-center lg:items-start text-left sm:text-center lg:text-left gap-4 sm:gap-5" ref={infoRef}>
          {/* Header Block: stacked left on mobile, centered on tablet, side-by-side (Logo left, Title right) on desktop */}
          <div className="flex flex-col items-start sm:items-center lg:flex-row lg:items-center gap-4 w-full">
          {/* Overlapping Logo + Campus Mini-Photo / Icon Stack */}
          <div className="relative w-fit sm:mx-auto lg:mx-0 shrink-0">
            <div className="w-[76px] h-[76px] rounded-[18px] bg-white p-1.5 flex items-center justify-center shadow-[0_8px_20px_rgba(10,53,120,.15)] overflow-hidden">
              {logoImg ? (
                <img
                  src={logoImg}
                  alt={`${data.name} logo`}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                    if (fallback) fallback.style.display = 'flex';
                  }}
                />
              ) : null}
              <span
                className="font-serif font-bold text-xl text-[#08214F] items-center justify-center"
                style={{ display: logoImg ? 'none' : 'flex' }}
              >
                {(data.name || 'AQ').slice(0, 2).toUpperCase()}
              </span>
            </div>
            <div
              className="absolute -bottom-2 -right-2.5 w-8 h-8 rounded-full border-2 border-white shadow-md overflow-hidden bg-[#1d4ed8] flex items-center justify-center"
              aria-hidden="true"
            >
              {coverImg ? (
                <img
                  src={coverImg}
                  alt=""
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                    if (fallback) fallback.style.display = 'block';
                  }}
                />
              ) : null}
              <GraduationCap className="w-4 h-4 text-white" style={{ display: coverImg ? 'none' : 'block' }} />
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-center lg:items-start gap-2.5 min-w-0 flex-1 w-full">
          <h1
            className="font-bold text-[24px] sm:text-[34px] lg:text-[40px] leading-[1.18] tracking-[-0.01em] m-0 break-words w-full"
            style={{ color: '#08214F', fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
          >
            {data.name}
          </h1>

          {/* Mobile & Tablet Pill Badges (unchanged) */}
          <div className="flex lg:hidden flex-wrap items-center justify-start sm:justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#9FC6EA] text-[13px] font-bold text-[#0B1B3F]">
              <MapPin className="w-3.5 h-3.5 text-[#0A3578] shrink-0" />
              <span>{[data.city, data.state].filter(Boolean).join(', ')}</span>
            </span>
            {data.ownership && (
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-[#9FC6EA] text-[13px] font-bold text-[#0B1B3F]">
                {data.ownership} institute
              </span>
            )}
            {Number(data.rating) > 0 && (
              <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#F97316] text-white text-[13px] font-bold shadow-xs">
                ★ {Number(data.rating).toFixed(1)}
              </span>
            )}
            {data.established_year && (
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-[#9FC6EA] text-[13px] font-bold text-[#0B1B3F]">
                Est. {data.established_year}
              </span>
            )}
            {Number(data.reviews_count ?? 0) > 0 && (
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-[#9FC6EA] text-[13px] font-bold text-[#0d9488]">
                {Number(data.reviews_count).toLocaleString('en-IN')} reviews
              </span>
            )}
          </div>
          </div>
          </div>

          {/* Desktop Address + Inline Meta Row (flush left on desktop) */}
          <div className="hidden lg:flex flex-col gap-2 w-full">
            <div className="flex items-start gap-1.5 text-[14px] font-medium text-[#1F3559]">
              <MapPin className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
              <span>
                {[data.address, data.city, data.state, data.pincode].filter(Boolean).join(', ')}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] font-semibold text-[#0B1B3F]">
              {kind === 'boarding_school' ? (
                <>
                  {Array.isArray(data.boards) && data.boards.length > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                      <span>{data.boards.join(', ')}</span>
                    </span>
                  )}
                  {data.grades_offered && (
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                      <span>{data.grades_offered}</span>
                    </span>
                  )}
                  {data.gender_type && (
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                      <span>{data.gender_type}</span>
                    </span>
                  )}
                  {data.boarding_type && (
                    <span className="inline-flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                      <span>{data.boarding_type}</span>
                    </span>
                  )}
                </>
              ) : (
                <>
                  {data.ownership && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                      <span>{data.ownership}</span>
                    </span>
                  )}
                  {(data.affiliation || (Array.isArray(data.accreditations) && data.accreditations.length > 0)) && (
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                      <span>{data.affiliation || data.accreditations[0]}</span>
                    </span>
                  )}
                  {data.established_year && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                      <span>Est. {data.established_year}</span>
                    </span>
                  )}
                </>
              )}
              {Number(data.rating) > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F97316] text-white text-[12px] font-bold shadow-xs">
                  ★ {Number(data.rating).toFixed(1)}
                </span>
              )}
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/90 border border-[#9FC6EA] text-[12px] font-bold text-[#0d9488]">
                {Number(data.reviews_count ?? 0) > 0
                  ? `${Number(data.reviews_count).toLocaleString('en-IN')} reviews`
                  : 'No reviews yet'}
              </span>
            </div>
          </div>

          {shortDesc && (
            <div className="space-y-1.5 max-w-[560px] mx-auto lg:mx-0 text-center lg:text-left">
              <p className="text-[15px] sm:text-[17px] leading-[1.65] font-medium text-[#1F3559] line-clamp-3 m-0">
                {shortDesc}
              </p>
              <button
                type="button"
                onClick={() => selectTab('overview')}
                className="inline-flex items-center justify-center lg:justify-start gap-1 text-[13px] font-bold text-[#0A3578] hover:text-[#08214F] underline underline-offset-4 cursor-pointer"
              >
                Read Full About &amp; Highlights ↓
              </button>
            </div>
          )}

          {/* Key Stats (left-aligned on mobile, centered on tablet, left-aligned on desktop) */}
          {topStats.length > 0 && (
            <div className="flex flex-wrap items-start justify-start sm:justify-center lg:justify-start gap-6 sm:gap-8 w-full max-w-[540px] sm:mx-auto lg:mx-0 pt-1">
              {topStats.slice(0, 3).map((s) => (
                <div key={s.label} className="text-left sm:text-center lg:text-left">
                  <div className="text-[13px] font-semibold text-[#2B466E] mb-1">
                    {s.label}
                  </div>
                  <div className="font-serif font-bold text-[22px] sm:text-[26px] text-[#0A3578] leading-tight">
                    {s.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Executive Pill/Rounded-Rectangle Action Buttons Row (2 per row on mobile, 1 row centered on tablet, 1 row left on desktop) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center justify-start sm:justify-center lg:justify-start gap-2 sm:gap-2.5 pt-1 w-full sm:overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => document.getElementById('profile-counselling-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 sm:px-4 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] hover:brightness-105 text-white text-[13px] sm:text-[13.5px] font-bold shadow-[0_10px_22px_rgba(249,115,22,.32)] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Enquire now</span>
            </button>

            <button
              type="button"
              aria-pressed={shortlisted}
              onClick={toggleShortlist}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 sm:px-4 rounded-xl border-[1.5px] text-[13px] sm:text-[13.5px] font-bold transition shadow-xs cursor-pointer whitespace-nowrap shrink-0 ${
                shortlisted
                  ? 'bg-[#0b1e4d] border-[#0b1e4d] text-white'
                  : 'bg-white border-[#0A3578] text-[#0A3578] hover:bg-[#eff6ff]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${shortlisted ? 'fill-white' : ''}`} />
              <span>{shortlisted ? 'Shortlisted' : 'Shortlist'}</span>
            </button>

            <Link
              href={`${backHref}?search=${encodeURIComponent(data.city || '')}`}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 sm:px-4 rounded-xl bg-white border-[1.5px] border-[#0A3578] text-[#0A3578] hover:bg-[#eff6ff] text-[13px] sm:text-[13.5px] font-bold shadow-xs transition no-underline whitespace-nowrap shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Compare</span>
            </Link>

            <Link
              href={`/institution/register?claim=1&id=${encodeURIComponent(String(data.id || ''))}&institution=${encodeURIComponent(data.name || '')}&slug=${encodeURIComponent(slug)}&kind=${encodeURIComponent(kind)}&city=${encodeURIComponent(data.city || '')}&state=${encodeURIComponent(data.state || '')}`}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 sm:px-4 rounded-xl bg-white border-[1.5px] border-[#0A3578] text-[#0A3578] hover:bg-[#eff6ff] text-[13px] sm:text-[13.5px] font-bold shadow-xs transition no-underline whitespace-nowrap shrink-0"
            >
              <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Claim {kind === 'boarding_school' ? 'school' : 'college'}</span>
            </Link>

            {Boolean(brochureUrl) && (
              <button
                type="button"
                onClick={() => window.open(brochureUrl, '_blank', 'noopener,noreferrer')}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 sm:px-4 rounded-xl bg-white border-[1.5px] border-[#0A3578] text-[#0A3578] hover:bg-[#eff6ff] text-[13px] sm:text-[13.5px] font-bold shadow-xs transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Brochure</span>
              </button>
            )}
          </div>
        </div>

          {/* Cover Image with Clean Rectangular Frame & Crisp Borders (1st on mobile, right on desktop) */}
          <div className="order-1 lg:order-2 relative w-full lg:w-[50%] flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[680px] h-[230px] sm:h-[360px] lg:h-[450px] rounded-2xl overflow-hidden bg-[#DCEEFB] border-[3px] border-white ring-1 ring-[#9FC6EA]/75 shadow-[0_24px_56px_-14px_rgba(8,33,79,0.26)]">
              {coverImg ? (
                <img
                  src={coverImg}
                  alt={`${data.name}, ${data.city || 'India'} campus`}
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover block"
                  onError={(e) => {
                    const imgEl = e.currentTarget;
                    const tried = Number(imgEl.dataset.fallbackIdx || '0');
                    const nextUrl = dbPhotoCandidates[tried + 1];
                    if (nextUrl) {
                      imgEl.dataset.fallbackIdx = String(tried + 1);
                      imgEl.src = nextUrl;
                    }
                  }}
                />
              ) : (
                <svg className="w-full h-full block" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <rect width="1000" height="310" fill="#dbeafe" />
                  <rect y="300" width="1000" height="120" fill="#86efac" />
                  <rect x="275" y="138" width="450" height="172" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                  <rect x="275" y="126" width="450" height="14" fill="#1d4ed8" />
                  <polygon points="410,126 500,66 590,126" fill="#173a96" />
                  <rect x="462" y="178" width="76" height="132" rx="4" fill="#1e3a8a" />
                </svg>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(11,30,77,0.04) 45%, rgba(8,33,79,0.42) 100%)',
                }}
              />
              {data.images?.length > 1 && (
                <button
                  type="button"
                  onClick={() => selectTab('campus')}
                  className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-[#0b1e4d]/85 backdrop-blur-md border border-white/25 text-white text-xs font-bold shadow-lg hover:bg-[#1d4ed8] transition cursor-pointer"
                >
                  <span className="flex -space-x-2" aria-hidden="true">
                    {data.images
                      .filter((img: any) => Boolean(normalizeMediaUrl(img?.image || img?.url)))
                      .slice(0, 3)
                      .map((img: any, idx: number) => (
                        <img
                          key={img.id || idx}
                          src={normalizeMediaUrl(img.image || img.url)}
                          alt=""
                          className="w-6 h-6 rounded-full object-cover border-2 border-white shadow-xs"
                        />
                      ))}
                  </span>
                  <Images className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                  <span>{data.images.length}</span>
                </button>
              )}
            </div>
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
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back to listing"
              title="Go back to listing"
              className="pf-tab-back inline-flex items-center justify-center w-8 h-8 mr-1 rounded-full border border-[#bfdbfe] bg-[#eff6ff] hover:bg-[#1d4ed8] text-[#0b1e4d] hover:text-white transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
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
                  selectTab(t.id, e.currentTarget);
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
      <div className="pg-wrap pb-20 lg:pb-6">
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
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          <main role="tabpanel" className="min-w-0 flex flex-col space-y-8">
            {/* SECTION 1: OVERVIEW — CLEAN EDITORIAL CARDS & HIGHLIGHT BOXES */}
            {Boolean(data) && (
              <div id="sec-overview" className="scroll-mt-[132px] space-y-5 flex-1">
                {(data.description || data.city || data.state) && (
                  <section className="bg-white rounded-2xl border border-[#dbeafe] border-l-4 border-l-[#1d4ed8] shadow-sm p-4 sm:p-7 space-y-4">
                    <div className="space-y-2">
                      <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#1d4ed8]">
                        Institution Profile
                      </div>
                      <h2
                        className="text-xl sm:text-2xl font-bold text-[#0b1e4d] m-0 leading-snug"
                        style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                      >
                        About {data.popular_name || data.name}{data.city ? `, ${data.city}` : ''}{data.state ? `, ${data.state}` : ''}
                      </h2>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {(data.boards?.length ? data.boards : data.accreditations?.length ? data.accreditations : [data.ownership || 'Verified Institution'])
                          .slice(0, 3)
                          .map((tag: string) => (
                            <span
                              key={tag}
                              className="px-2.5 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[11px] font-bold text-[#1d4ed8]"
                            >
                              {tag}
                            </span>
                          ))}
                      </div>
                    </div>

                    {data.description && (() => {
                      const cleaned = String(data.description)
                        .replace(/^About\s+Us\s+/i, '')
                        .replace(/([a-z0-9])\.([A-Z])/g, '$1. $2')
                        .replace(/\s+/g, ' ')
                        .trim();
                      const rawParas = String(data.description).includes('\n')
                        ? String(data.description).split(/\n+/).map((p) => p.replace(/^About\s+Us\s+/i, '').replace(/([a-z0-9])\.([A-Z])/g, '$1. $2').trim()).filter(Boolean)
                        : (() => {
                            const sentences = cleaned.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [cleaned];
                            const grouped: string[] = [];
                            for (let i = 0; i < sentences.length; i += 3) {
                              grouped.push(sentences.slice(i, i + 3).join(' ').trim());
                            }
                            return grouped;
                          })();
                      return (
                        <>
                          <div className={`space-y-3 text-[#334155] text-[14.5px] sm:text-[16px] leading-[1.72] text-left ${!showFullAbout ? 'line-clamp-6' : ''}`}>
                            {rawParas.map((para, idx) => (
                              <p key={idx} className="m-0">
                                {para}
                              </p>
                            ))}
                          </div>
                          {cleaned.length > 260 && (
                            <button
                              type="button"
                              onClick={() => setShowFullAbout((v) => !v)}
                              className="text-xs font-bold text-[#1d4ed8] hover:underline cursor-pointer"
                            >
                              {showFullAbout ? 'Show Less ▴' : 'Read More ▾'}
                            </button>
                          )}
                        </>
                      );
                    })()}

                    {/* 2-Column Mobile / 3-Column Desktop Icon Fact Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-2">
                      {[
                        {
                          icon: BookOpen,
                          label: kind === 'boarding_school' ? 'Affiliation / Board' : 'Accreditation / Approval',
                          value: (data.boards?.length ? data.boards.join(', ') : data.accreditations?.join(', ')) || 'Recognized',
                        },
                        {
                          icon: Building2,
                          label: kind === 'boarding_school' ? 'Boarding Type' : 'Ownership',
                          value: (kind === 'boarding_school' ? data.boarding_type : data.ownership) || 'Private',
                        },
                        {
                          icon: Users,
                          label: kind === 'boarding_school' ? 'Gender' : 'Campus Type',
                          value: data.gender_type || (data.hostel ? 'Hostel Available' : 'Co-ed'),
                        },
                        {
                          icon: GraduationCap,
                          label: kind === 'boarding_school' ? 'Grades Offered' : 'Programs',
                          value: data.grades_offered || (data.courses?.length ? `${data.courses.length} Courses` : 'UG & PG'),
                        },
                        {
                          icon: Calendar,
                          label: 'Established',
                          value: data.established_year ? String(data.established_year) : '—',
                        },
                        {
                          icon: Award,
                          label: 'Campus Area',
                          value: data.campus_area_acres ? `${data.campus_area_acres} Acres` : data.campus_size || '—',
                        },
                        {
                          icon: MapPin,
                          label: 'Locality / Area',
                          value: data.area || data.locality || data.city || '—',
                        },
                        {
                          icon: Globe,
                          label: 'City & State',
                          value: [data.city, data.state].filter(Boolean).join(', ') || 'India',
                        },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <div
                            key={item.label}
                            className="rounded-xl bg-[#f8fbff] border border-[#dbeafe] p-3 space-y-1"
                          >
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#4d6288]">
                              <Icon className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </div>
                            <div className="text-xs sm:text-sm font-bold text-[#0b1e4d] leading-snug break-words">
                              {item.value}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {data.campus_description && (
                  <section className="bg-white rounded-2xl border border-slate-200/85 border-l-4 border-l-[#0d9488] shadow-sm p-5 sm:p-7 space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0d9488]">
                      Campus Life
                    </div>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] m-0">
                      Campus &amp; Environment
                    </h2>
                    <p className={`text-slate-700 text-[15.5px] sm:text-[16.5px] lg:text-[18px] leading-[1.75] whitespace-pre-line ${!showFullCampusDesc ? 'line-clamp-5' : ''}`}>
                      {data.campus_description}
                    </p>
                    {data.campus_description.length > 260 && (
                      <button
                        type="button"
                        onClick={() => setShowFullCampusDesc((v) => !v)}
                        className="text-xs font-bold text-[#0d9488] hover:underline cursor-pointer"
                      >
                        {showFullCampusDesc ? 'Show Less ▴' : 'Read More ▾'}
                      </button>
                    )}
                  </section>
                )}

                {kind === 'boarding_school' && data.about && (
                  <section className="py-5 first:pt-0 space-y-2.5">
                    <h2 className="text-lg font-semibold text-[#0f1f3d] border-l-2 border-[#3d7bff] pl-3">
                      School Overview &amp; Ethos
                    </h2>
                    <p className="text-slate-700 text-[15.5px] sm:text-[16.5px] lg:text-[18px] leading-[1.75] whitespace-pre-line">{data.about}</p>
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

                {(data.highlights?.length > 0 || topStats.length > 0) && (
                  <section className="bg-white rounded-2xl border border-slate-200/85 border-l-4 border-l-[#1d4ed8] shadow-sm p-5 sm:p-7 space-y-4">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1d4ed8]">
                        At a Glance
                      </div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] mt-1 m-0">
                        Key Highlights
                      </h2>
                    </div>
                    {topStats.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {topStats.map((s) => (
                          <div key={s.label} className="rounded-xl bg-[#f8fbff] border border-slate-200/80 p-3.5">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              {s.label}
                            </div>
                            <div className="font-bold text-[#0b1e4d] text-sm sm:text-base mt-1">
                              {s.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {data.highlights?.length > 0 && (
                      typeof data.highlights[0] === 'string' ? (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          {data.highlights.map((h: string, idx: number) => (
                            <li key={idx} className="text-xs sm:text-sm text-[#334155] flex items-start gap-2.5 rounded-xl bg-[#f8fbff] border border-[#dbeafe] px-3.5 py-2.5">
                              <CheckCircle2 className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-0.5" />
                              <span className="font-medium text-[#0b1e4d]">{h}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                          {data.highlights.map((h: any) => (
                            <div key={h.id} className="rounded-xl bg-[#f8fbff] border border-slate-200/80 p-3.5">
                              <small className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                                {h.label.replace(/_/g, ' ')}
                              </small>
                              <b className="font-bold text-[#0b1e4d] text-xs sm:text-sm mt-1 block leading-snug">{h.value}</b>
                            </div>
                          ))}
                        </div>
                      )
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
                  <section className="bg-white rounded-2xl border border-slate-200/85 border-l-4 border-l-[#0d9488] shadow-sm p-5 sm:p-7 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] m-0">
                        Specialties &amp; Key Strengths
                      </h2>
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#f0fdfa] border border-[#99f6e4] text-xs font-bold text-[#0d9488]">
                        {data.specialties.length} highlights
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {(showAllSpecialties ? data.specialties : data.specialties.slice(0, 6)).map((s: string, i: number) => (
                        <div
                          key={i}
                          className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#f8fbff] border border-[#bfdbfe] text-xs sm:text-sm font-semibold text-[#0b1e4d] shadow-xs"
                        >
                          <span className="w-6 h-6 rounded-lg bg-[#1d4ed8] text-white inline-flex items-center justify-center shrink-0">
                            <GraduationCap className="w-3.5 h-3.5" />
                          </span>
                          <span>{s}</span>
                        </div>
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

            {/* SECTION 2: COURSES — SEPARATE TABLE PER DEGREE */}
            {coursesByDegree.length > 0 && (
              <div id="sec-courses" className="scroll-mt-[138px] space-y-5">
                <section className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5 sm:p-7 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] border-l-4 border-[#2563eb] pl-3">
                      Courses &amp; Eligibility at {formatSectionHeading(data.popular_name || data.name, data.city, data.state)} ({filteredCourses.length})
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

            {/* SECTION 3: FEES — 3-PART PER-PROGRAMME BREAKDOWN */}
            {(kind === 'boarding_school' ? data.fees?.length > 0 : (feeSections.hasAny || Boolean(data.fee_breakdown_override?.recurring?.length || data.fee_breakdown_override?.one_time?.length || data.fee_breakdown_override?.yearly_totals?.length))) && (
              <div id="sec-fees" className="scroll-mt-[132px] divide-y divide-[#c7d8f5] bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5 sm:p-7">
                <section className="pb-4 space-y-1">
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] border-l-4 border-[#2563eb] pl-3">
                    {data.section_headings?.fees || `Fee Structure of ${formatSectionHeading(data.popular_name || data.name, data.city, data.state)} (${data.fees?.length || feeSections.programmeBreakdowns.length})`}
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

            {/* SECTION 4: ADMISSIONS — ONLY RENDER WHEN ADMISSION CONTENT EXISTS */}
            {availableTabs.some((t) => t.id === 'admission') && (
              <div id="sec-admission" className="scroll-mt-[132px] divide-y divide-[#c7d8f5] bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5 sm:p-7">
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
                                    <Award className="w-3.5 h-3.5 text-[#0d9488] shrink-0 mt-0.5" />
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

            {/* SECTION 5: CUTOFFS — SEPARATE TABLE PER EXAM & YEAR */}
            {data.cutoffs?.length > 0 && (() => {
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
                <div id="sec-cutoffs" className="scroll-mt-[132px] divide-y divide-[#c7d8f5] bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5 sm:p-7">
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

            {/* SECTION 6: PLACEMENTS — ONLY RENDER WHEN PLACEMENT CONTENT EXISTS */}
            {availableTabs.some((t) => t.id === 'placements') && (
              <div id="sec-placements" className="scroll-mt-[132px] divide-y divide-[#c7d8f5] bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5 sm:p-7">
                {(data.highest_package_lpa ||
                  data.average_package_lpa ||
                  data.median_package_lpa ||
                  data.placement_percent ||
                  data.placements?.length > 0) && (
                  <section className="py-5 first:pt-0 last:pb-0 space-y-4">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] border-l-4 border-[#1d4ed8] pl-3">
                      Placement Report of {formatSectionHeading(data.popular_name || data.name, data.city, data.state)}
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

            {/* SECTION 7: RANKINGS, RESULTS, ALUMNI & FAQS — ONLY RENDER WHEN CONTENT EXISTS */}
            {availableTabs.some((t) => t.id === 'rankings') && (
              <div id="sec-rankings" className="scroll-mt-[132px] divide-y divide-[#c7d8f5] bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5 sm:p-7">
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

            {/* SECTION 7A: DEDICATED SCHOLARSHIPS */}
            {data.scholarships?.length > 0 && (
              <div id="sec-scholarships" className="scroll-mt-[132px] divide-y divide-[#c7d8f5] bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5 sm:p-7">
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

            {/* SECTION 7B: VERIFIED REVIEWS */}
            {Boolean(data?.id) && (
              <div id="sec-reviews" className="scroll-mt-[132px] divide-y divide-[#c7d8f5] bg-white rounded-2xl border border-slate-200/85 shadow-sm p-3.5 sm:p-7 overflow-hidden">
                <ProfileReviewsSection
                  kind={kind}
                  institutionId={data.id}
                  institutionName={data.popular_name || data.name}
                />
              </div>
            )}

            {/* SECTION 8: CAMPUS, FACILITIES, GALLERY & LOCATION */}
            {Boolean(data) && (
              <div id="sec-campus" className="scroll-mt-[132px] divide-y divide-[#c7d8f5] bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5 sm:p-7">
                {data.facilities?.length > 0 && (() => {
                  const seen = new Set<string>();
                  const uniqueFacs = data.facilities.filter((fac: any) => {
                    const key = String(fac.facility || '').trim().toLowerCase();
                    if (!key || seen.has(key)) return false;
                    seen.add(key);
                    return true;
                  });
                  const badgePalettes = [
                    { bg: 'bg-white', border: 'border-slate-200 hover:border-[#1d4ed8]/45', iconBg: 'bg-gradient-to-br from-[#0b1e4d] to-[#1e3a8a]', titleColor: 'text-[#0b1e4d]' },
                    { bg: 'bg-[#f8fbff]', border: 'border-[#dbeafe] hover:border-[#1d4ed8]/45', iconBg: 'bg-gradient-to-br from-[#1e3a8a] to-[#2563eb]', titleColor: 'text-[#0b1e4d]' },
                  ];
                  return (
                    <section className="py-5 first:pt-0 last:pb-0 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] border-l-4 border-[#1d4ed8] pl-3">
                          Campus Facilities at {formatSectionHeading(data.popular_name || data.name, data.city, data.state)}
                        </h2>
                        <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#f1f5f9] border border-slate-200 text-xs font-bold text-[#0b1e4d]">
                          {uniqueFacs.length} Campus Facilities
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-start">
                        {uniqueFacs.map((fac: any, idx: number) => {
                          const raw = String(fac.facility || '').trim();
                          const colonIdx = raw.indexOf(':');
                          const dashIdx = raw.indexOf(' - ');
                          let title = raw;
                          let desc =
                            fac.description && fac.description.trim().toLowerCase() !== raw.toLowerCase()
                              ? fac.description.trim()
                              : '';
                          if (raw.length > 45) {
                            if (colonIdx > 2 && colonIdx < 35) {
                              title = raw.slice(0, colonIdx).trim();
                              desc = raw.slice(colonIdx + 1).trim();
                            } else if (dashIdx > 2 && dashIdx < 35) {
                              title = raw.slice(0, dashIdx).trim();
                              desc = raw.slice(dashIdx + 3).trim();
                            } else {
                              const lower = raw.toLowerCase();
                              title = lower.includes('hostel')
                                ? 'Hostel Accommodation'
                                : lower.includes('library')
                                  ? 'Library & Study Centre'
                                  : lower.includes('lab')
                                    ? 'Laboratories & Computing'
                                    : lower.includes('sport') || lower.includes('ground')
                                      ? 'Sports & Recreation'
                                      : 'Campus Highlight';
                              desc = raw.replace(/^in short,\s*/i, '').trim();
                            }
                          }
                          const palette = badgePalettes[idx % badgePalettes.length];
                          const IconComp =
                            idx % 4 === 0 ? Landmark : idx % 4 === 1 ? BookOpen : idx % 4 === 2 ? Award : GraduationCap;
                          const isLong = desc.length > 95;

                          return (
                            <div
                              key={fac.id || `${raw}-${idx}`}
                              onClick={() => {
                                if (isLong) setSelectedFacility({ title, desc });
                              }}
                              className={`group flex items-start gap-3 p-3.5 rounded-2xl border min-w-0 overflow-hidden ${palette.bg} ${palette.border} shadow-xs hover:shadow-md transition-all ${isLong ? 'cursor-pointer' : ''}`}
                            >
                              <span
                                className={`w-9 h-9 rounded-xl ${palette.iconBg} text-white flex items-center justify-center shrink-0 shadow-xs`}
                                aria-hidden="true"
                              >
                                <IconComp className="w-4 h-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <h3 className={`text-sm font-bold leading-snug break-words ${palette.titleColor}`}>
                                  {title}
                                </h3>
                                {desc && (
                                  <p className="mt-1 text-xs text-slate-700 leading-relaxed break-words line-clamp-2">
                                    {desc}
                                  </p>
                                )}
                                {isLong && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedFacility({ title, desc });
                                    }}
                                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#1d4ed8] hover:underline cursor-pointer"
                                  >
                                    Read more →
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {selectedFacility && (
                        <div
                          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
                          onClick={() => setSelectedFacility(null)}
                        >
                          <div
                            role="dialog"
                            aria-modal="true"
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[85vh] overflow-y-auto"
                          >
                            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                              <h3 className="font-serif text-lg font-bold text-[#0b1e4d]">
                                {selectedFacility.title}
                              </h3>
                              <button
                                type="button"
                                onClick={() => setSelectedFacility(null)}
                                aria-label="Close"
                                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                            <p className="mt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                              {selectedFacility.desc}
                            </p>
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })()}

                {data.images?.length > 0 && (
                  <section id="gallery-section" className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] border-l-4 border-[#1d4ed8] pl-3">
                        Photo Gallery of {formatSectionHeading(data.popular_name || data.name, data.city, data.state)}
                      </h2>
                      <span className="text-xs text-slate-500">Click any photo to view full screen ({data.images.length})</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {data.images.map((img: any, idx: number) => {
                        const src = normalizeMediaUrl(img?.image || img?.url);
                        if (!src) return null;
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
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0b1e4d] border-l-4 border-[#1d4ed8] pl-3">
                        Contact &amp; Location of {formatSectionHeading(data.popular_name || data.name, data.city, data.state)}
                      </h2>
                      <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#eff6ff] border border-[#bfdbfe] text-xs font-bold text-[#0b1e4d]">
                        {[data.city, data.state].filter(Boolean).join(', ')}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                      <div className="bg-gradient-to-br from-[#f8fbff] to-white border border-[#bfdbfe] rounded-2xl p-5 divide-y divide-[#e2e8f0] flex flex-col justify-center shadow-xs">
                        {data.address && (
                          <div className="py-3 first:pt-0 flex items-start gap-3">
                            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0b1e4d] to-[#1e3a8a] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                              <MapPin className="w-4 h-4" />
                            </span>
                            <div>
                              <small className="block text-[10px] font-bold uppercase tracking-wider text-[#475569]">Campus Address</small>
                              <b className="text-xs sm:text-sm font-semibold text-[#0b1e4d] leading-relaxed">
                                {[data.address, data.city, data.state, data.pincode].filter(Boolean).join(', ')}
                              </b>
                            </div>
                          </div>
                        )}
                        {(data.website || data.social_links?.length > 0) && (
                          <div className="pt-3.5 flex flex-wrap items-center justify-between gap-4">
                            {data.website && (
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-9 h-9 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] flex items-center justify-center shrink-0">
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

                      <div className="rounded-xl border border-[#c7d8f5] overflow-hidden bg-[#f4f8ff] w-full">
                        {(() => {
                          const hasCoords = Boolean(data.latitude && data.longitude);
                          const mapQuery = hasCoords
                            ? `${data.latitude},${data.longitude}`
                            : encodeURIComponent(`${data.name} ${data.city || ''} ${data.state || ''}`);
                          const fullUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
                          return (
                            <>
                              <InstitutionMapEmbed
                                name={data.name}
                                city={data.city}
                                state={data.state}
                                latitude={data.latitude}
                                longitude={data.longitude}
                                fullUrl={fullUrl}
                              />
                              <div className="px-3.5 py-2.5 bg-white border-t border-[#c7d8f5] flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="text-slate-500 tabular-nums">
                                  {hasCoords ? `${data.latitude}, ${data.longitude}` : [data.city, data.state].filter(Boolean).join(', ')}
                                </span>
                                <div className="flex items-center gap-3">
                                  <a
                                    href={fullUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-bold text-[#1d4ed8] hover:underline no-underline"
                                  >
                                    Full Screen Map ↗
                                  </a>
                                  <a
                                    href={fullUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-bold text-[#0d9488] hover:underline no-underline"
                                  >
                                    Get Directions ↗
                                  </a>
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </section>
                )}
              </div>
            )}
          </main>

          {/* COMPACT STICKY RIGHT SIDEBAR — STAYS PINNED ON SCROLL */}
          <aside className="lg:sticky lg:top-[124px] lg:self-start space-y-3 pb-4">
            <form
              id="profile-counselling-form"
              onSubmit={handleLeadSubmit}
              className="bg-[#f8fbff] border border-[#c7d8f5] rounded-2xl overflow-hidden shadow-sm"
            >
              <div
                className="px-4 py-2.5 text-white shadow-[inset_0_1px_0_rgba(147,197,253,0.35),0_4px_12px_rgba(8,17,34,0.2)]"
                style={{ background: 'linear-gradient(125deg, #142749 0%, #1c3a6b 38%, #275394 52%, #1a3561 68%, #142749 100%)' }}
              >
                <div className="text-[9.5px] font-bold tracking-[0.12em] uppercase text-[#93c5fd]">
                  <span>FREE COUNSELLING</span>
                </div>
                <h2 className="text-[14px] font-semibold text-white mt-0.5 leading-snug">
                  {kind === 'boarding_school'
                    ? 'Your next school is one conversation away'
                    : 'Talk to a counsellor'}
                </h2>
                <p className="text-[11px] text-blue-100 mt-0.5 leading-snug">
                  Share a few details and a counsellor will reach out.
                </p>
              </div>
              <div className="p-3.5 space-y-2">

              <div className="space-y-2">
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-700 mb-0.5">
                    {kind === 'boarding_school' ? 'Parent name' : 'Student name'}
                  </label>
                  <input
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    placeholder="Full name"
                    aria-label="Full name"
                    className="w-full h-8 px-2.5 text-[11.5px] text-[#0f1f3d] bg-white border border-[#bfdbfe] rounded-lg outline-none focus:border-[#2563eb]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10.5px] font-semibold text-slate-700 mb-0.5">Phone</label>
                    <input
                      value={leadForm.phone}
                      onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                      placeholder="+91"
                      aria-label="Phone"
                      inputMode="tel"
                      className="w-full h-8 px-2.5 text-[11.5px] text-[#0f1f3d] bg-white border border-[#bfdbfe] rounded-lg outline-none focus:border-[#2563eb]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-slate-700 mb-0.5">Email</label>
                    <input
                      type="email"
                      value={leadForm.email}
                      onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                      placeholder="you@email.com"
                      aria-label="Email"
                      className="w-full h-8 px-2.5 text-[11.5px] text-[#0f1f3d] bg-white border border-[#bfdbfe] rounded-lg outline-none focus:border-[#2563eb]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-700 mb-0.5">
                    {kind === 'boarding_school' ? 'Class' : 'Course / Stream'}
                  </label>
                  <select
                    value={leadForm.interest}
                    onChange={(e) => setLeadForm({ ...leadForm, interest: e.target.value })}
                    aria-label={kind === 'boarding_school' ? 'Select class' : 'Select course'}
                    className="w-full h-8 px-2.5 text-[11.5px] text-[#0f1f3d] bg-white border border-[#bfdbfe] rounded-lg outline-none focus:border-[#2563eb]"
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

              <p className="text-[10px] leading-snug text-slate-500">
                By submitting you agree to the <Link href="/privacy" className="text-[#1d4ed8] hover:underline">Privacy Policy</Link> and <Link href="/terms" className="text-[#1d4ed8] hover:underline">Terms</Link>.
              </p>

              <button
                type="submit"
                disabled={leadLoading}
                className="w-full h-9 rounded-xl text-[11.5px] font-semibold bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] text-white hover:brightness-110 transition cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>{leadLoading ? 'Submitting...' : 'Get free counselling'}</span>
                <span>&rarr;</span>
              </button>
              {leadStatus && <p className="text-[11px] text-[#0f766e] mt-1">{leadStatus}</p>}
              </div>
            </form>

            <div className="bg-[#f8fbff] border border-[#c7d8f5] rounded-2xl overflow-hidden shadow-sm">
              <div
                className="px-4 py-2.5 flex items-center justify-between shadow-[inset_0_1px_0_rgba(147,197,253,0.35),0_4px_12px_rgba(8,17,34,0.2)]"
                style={{ background: 'linear-gradient(125deg, #142749 0%, #1c3a6b 38%, #275394 52%, #1a3561 68%, #142749 100%)' }}
              >
                <h2 className="text-[14px] font-semibold text-white">Quick facts</h2>
                <span className="w-2 h-2 rounded-full bg-[#35d0c0]" />
              </div>
              <div className="px-4 py-2.5 text-[11.5px] text-slate-500 divide-y divide-[#dbeafe]">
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
                      className="flex items-start justify-between gap-3 py-1.5 first:pt-0.5 last:pb-0.5"
                    >
                      <span className="text-slate-500 shrink-0">{k}</span>
                      <b className="text-[#0f1f3d] text-right font-semibold break-words min-w-0 leading-snug">{val}</b>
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
                className="border rounded-2xl p-2.5 sm:p-5 shadow-sm space-y-4"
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
                      href={getInstitutionProfilePath({ kind, sections: item.sections, slug: item.slug })}
                      imageUrl={item.cover_image || item.cover_image_url}
                      rating={item.rating}
                      establishedYear={item.established_year}
                      coursesCount={item.courses_count}
                      shortDescription={item.short_description}
                      viewCount={item.view_count ?? item.views ?? 0}
                    />
                  ))}
                </div>
              </section>
            )}

            {recommendedItems.length > 0 && (
              <section
                className="border rounded-2xl p-2.5 sm:p-5 shadow-sm space-y-4"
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
                      href={getInstitutionProfilePath({ kind, sections: item.sections, slug: item.slug })}
                      imageUrl={item.cover_image || item.cover_image_url}
                      rating={item.rating}
                      establishedYear={item.established_year}
                      coursesCount={item.courses_count}
                      shortDescription={item.short_description}
                      viewCount={item.view_count ?? item.views ?? 0}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
      </div>

      <CategoryContactBar
        category={
          kind === 'boarding_school'
            ? 'boarding'
            : Array.isArray(data?.sections) && data.sections.includes('management') && !data.sections.includes('engineering')
              ? 'management'
              : 'engineering'
        }
        state={data?.state || ''}
        city={data?.city || ''}
        placement="mobile_sticky"
      />

      {/* MOBILE STICKY BOTTOM ENQUIRY BAR */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0b1e4d]/95 backdrop-blur-md border-t border-[#93c5fd]/25 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate">{data.name}</div>
          <div className="text-[11px] text-[#93c5fd] truncate">{[data.city, data.state].filter(Boolean).join(', ')}</div>
        </div>
        <button
          type="button"
          onClick={() => document.getElementById('profile-counselling-form')?.scrollIntoView({ behavior: 'smooth' })}
          className="shrink-0 px-4 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-bold shadow-md cursor-pointer"
        >
          Enquire Now
        </button>
      </div>

      {lightboxIdx !== null && data.images?.[lightboxIdx] && (() => {
        const imgs = data.images;
        const active = imgs[lightboxIdx];
        const src = normalizeMediaUrl(active?.image || active?.url);
        if (!src) return null;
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

      {/* CRAWLABLE DOWNSIDE NAVIGATION BAR */}
      <nav aria-label="Related institution links" className="bg-[#eff6ff] border-t border-slate-200 py-5 px-4 pb-20 lg:pb-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#0e2140] mr-1">Explore More:</span>
            <Link href={backHref} className="px-3 py-1.5 rounded-full bg-white border border-slate-200 font-semibold text-[#1d4ed8] hover:bg-[#1d4ed8] hover:text-white transition no-underline">
              All {kind === 'boarding_school' ? 'Boarding Schools' : 'Colleges'} →
            </Link>
            {data.state && (
              <Link href={getLocationHref({ mode: kind === 'boarding_school' ? 'boarding_school' : 'colleges', section: kind === 'boarding_school' ? '' : (data.sections?.[0] || 'engineering'), state: data.state })} className="px-3 py-1.5 rounded-full bg-white border border-slate-200 font-semibold text-[#0e2140] hover:border-[#1d4ed8] transition no-underline">
                {kind === 'boarding_school' ? 'Schools' : 'Colleges'} in {data.state}
              </Link>
            )}
            {data.city && (
              <Link href={getLocationHref({ mode: kind === 'boarding_school' ? 'boarding_school' : 'colleges', section: kind === 'boarding_school' ? '' : (data.sections?.[0] || 'engineering'), state: data.state || '', city: data.city })} className="px-3 py-1.5 rounded-full bg-white border border-slate-200 font-semibold text-[#0e2140] hover:border-[#1d4ed8] transition no-underline">
                {kind === 'boarding_school' ? 'Schools' : 'Colleges'} in {data.city}
              </Link>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/compare"
              style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)', color: '#ffffff' }}
              className="px-4 py-2 rounded-full font-semibold shadow-sm hover:brightness-110 transition no-underline"
            >
              Compare Institutions
            </Link>
            <Link
              href="/counselling"
              style={{ background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)', color: '#ffffff' }}
              className="px-4 py-2 rounded-full font-semibold shadow-sm hover:brightness-110 transition no-underline"
            >
              Free Counselling
            </Link>
          </div>
        </div>
      </nav>

      <SiteFooter />
      <MobileBottomNav institutesHref={kind === 'boarding_school' ? '/boarding-schools' : '/colleges'} />

      {/* FLOATING HOME BUTTON (Desktop) */}
      <div className="hidden md:flex group fixed bottom-5 right-5 z-50 items-center transform-gpu">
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
          style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }}
          className="w-11 h-11 rounded-full border border-[#60a5fa]/70 shadow-[0_6px_20px_rgba(13,25,48,0.45)] transform-gpu will-change-transform transition-transform duration-150 ease-out hover:scale-105 active:scale-95 flex items-center justify-center"
        >
          <Home className="w-5 h-5" style={{ color: '#ffffff' }} />
        </Link>
      </div>
      <FavouriteAuthModal open={showFavAuth} onClose={() => setShowFavAuth(false)} institutionName={data?.name || ''} />
    </div>
  );
};

