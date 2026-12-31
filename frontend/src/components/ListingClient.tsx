'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Building2, SlidersHorizontal } from 'lucide-react';
import CategoryContactBar from '@/components/CategoryContactBar';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, normalizeMediaUrl, CollegeItem, BoardingSchoolItem } from '@/lib/api';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TicketCard } from '@/components/TicketCard';
import { FeaturedListingCarousel } from '@/components/FeaturedListingCarousel';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { BelowListingSeoBlock } from '@/components/BelowListingSeoBlock';
import { findBundledLocationSEO, buildListingSEO, getLocationHref } from '@/lib/seo';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import { AQCategory, AQGuideSection, getAdmissionQuestBottomGuide, getAdmissionQuestGuideSections, getAdmissionQuestListingHeader } from '@/lib/admissionquestTemplates';
import { DEFAULT_FEE_TIERS, fetchFeeTiers, type FeeTierOption } from '@/lib/feeTiers';
import '@/styles/listing-light-theme.css';

export const ListingClient: React.FC<{
  mode?: 'colleges' | 'boarding_school';
  initialSeo?: any | null;
  landingSlug?: string;
  defaultSection?: string;
  defaultState?: string;
  defaultCity?: string;
  defaultCourse?: string;
  defaultBoard?: string;
  defaultExam?: string;
  defaultFeatured?: boolean;
  initialItems?: (CollegeItem | BoardingSchoolItem)[];
  initialCount?: number;
  initialFacets?: any;
}> = ({
  mode = 'colleges',
  initialSeo,
  landingSlug = '',
  defaultSection = '',
  defaultState = '',
  defaultCity = '',
  defaultCourse = '',
  defaultBoard = '',
  defaultExam = '',
  defaultFeatured = false,
  initialItems = [],
  initialCount = 0,
  initialFacets = {},
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<(CollegeItem | BoardingSchoolItem)[]>(initialItems);
  const [count, setCount] = useState(initialCount);
  const [loading, setLoading] = useState(initialItems.length === 0);
  const initialMountRef = React.useRef(initialItems.length > 0);
  const [error, setError] = useState('');
  const [savedIds, setSavedIds] = useState<Record<number, boolean>>({});
  const [enquiryTarget, setEnquiryTarget] = useState<string | null>(null);
  const [enquiryForm, setEnquiryForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [enquiryStatus, setEnquiryStatus] = useState('');
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [showFullBottomDesc, setShowFullBottomDesc] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedGuideIdx, setSelectedGuideIdx] = useState<string>('all');
  const [selectedBottomGuideIdx, setSelectedBottomGuideIdx] = useState<string>('all');
  const [filterSearch, setFilterSearch] = useState('');
  const [showAllStates, setShowAllStates] = useState(false);
  const [showAllCities, setShowAllCities] = useState(false);
  const cityStripRef = React.useRef<HTMLDivElement | null>(null);
  const cityScrollPosRef = React.useRef<number>(0);
  const cityHoveredRef = React.useRef(false);
  const shortOpt = (s: string, max = 28) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  const [facets, setFacets] = useState<{
    sections?: string[];
    states?: string[];
    cities?: string[];
    ownerships?: string[];
    accreditations?: string[];
    degrees?: string[];
    exams?: string[];
    gender_types?: string[];
    boarding_types?: string[];
    classes?: string[];
    boards?: string[];
  }>(initialFacets || {});
  const [feeTiers, setFeeTiers] = useState<FeeTierOption[]>(DEFAULT_FEE_TIERS);
  const [guideCfg, setGuideCfg] = useState<any>(null);
  const facetsMountRef = React.useRef(Boolean(initialFacets && Object.keys(initialFacets).length > 0));
  const canGoBackRef = React.useRef(false);
  useEffect(() => {
    document.body.classList.add('aq-listing-light');
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (typeof window !== 'undefined') {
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
    }
    return () => {
      document.body.classList.remove('aq-listing-light');
    };
  }, []);

  useEffect(() => {
    fetchFeeTiers().then(setFeeTiers);
    api
      .get('/sections/listing-guide-config/', { params: { _t: Date.now() } })
      .then((res) => {
        if (res.data && typeof res.data === 'object') {
          setGuideCfg(res.data);
          if (typeof res.data.default_expanded === 'boolean') {
            setShowFullDesc(res.data.default_expanded);
          }
        }
      })
      .catch(() => {});
  }, []);

  const section = mode === 'boarding_school' ? 'boarding_school' : (searchParams.get('section') || defaultSection || '');
  const search = searchParams.get('search') || '';
  const [searchDraft, setSearchDraft] = useState(search);
  useEffect(() => {
    setSearchDraft(search);
  }, [search]);
  const state = searchParams.get('state') || defaultState || '';
  const city = searchParams.get('city') || defaultCity || '';
  const ownership = searchParams.get('ownership') || '';
  const course = searchParams.get('course') || defaultCourse || '';
  const specialty = searchParams.get('specialty') || '';
  const exam = searchParams.get('exam') || defaultExam || '';
  const accreditation = searchParams.get('accreditation') || '';
  const board = searchParams.get('board') || defaultBoard || '';
  const gender = searchParams.get('gender_type') || searchParams.get('gender') || '';
  const boardingType = searchParams.get('boarding_type') || '';
  const grades = searchParams.get('grades') || '';
  const maxFee = searchParams.get('max_fee') || '';
  const budget = searchParams.get('budget') || '';
  const featured = searchParams.get('featured') || searchParams.get('is_featured') || '';
  const isFeaturedOnly = featured === 'true' || featured === '1' || (defaultFeatured && featured !== 'false');
  const [sortOrder, setSortOrder] = useState(searchParams.get('ordering') || '');
  useEffect(() => {
    const paramOrd = searchParams.get('ordering') || '';
    if (paramOrd) {
      setSortOrder(paramOrd);
      return;
    }
    if (typeof window === 'undefined') return;
    try {
      const saved = sessionStorage.getItem(`aq_sort_${window.location.pathname}`);
      setSortOrder(saved || '');
    } catch {
      setSortOrder('');
    }
  }, [searchParams]);
  const handleSortChange = (val: string) => {
    setSortOrder(val);
    if (typeof window !== 'undefined') {
      try {
        if (val) sessionStorage.setItem(`aq_sort_${window.location.pathname}`, val);
        else sessionStorage.removeItem(`aq_sort_${window.location.pathname}`);
      } catch {}
    }
    updateParam('ordering', val);
  };
  const ordering = searchParams.get('ordering') || sortOrder || '';
  const page = Number(searchParams.get('page') || 1);
  const totalPages = Math.max(1, Math.ceil(count / 20));

  useEffect(() => {
    if (facetsMountRef.current) {
      facetsMountRef.current = false;
      return;
    }
    const facetEp = mode === 'boarding_school' ? '/boarding-schools/facets/' : '/colleges/facets/';
    const fp = new URLSearchParams();
    if (section && mode !== 'boarding_school') fp.set('section', section);
    if (state) fp.set('state', state);
    api
      .get(`${facetEp}?${fp.toString()}`)
      .then((res) => setFacets(res.data || {}))
      .catch(() => setFacets({}));
  }, [mode, section, state]);

  useEffect(() => {
    if (initialMountRef.current && !isFeaturedOnly) {
      initialMountRef.current = false;
      return;
    }
    initialMountRef.current = false;
    setLoading(true);
    setError('');
    const endpoint = mode === 'boarding_school' ? '/boarding-schools/' : '/colleges/';
    const params = new URLSearchParams();
    if (section && mode !== 'boarding_school') params.set('section', section);
    if (search) params.set('search', search);
    if (state) params.set('state', state);
    if (city) params.set('city', city);
    if (ownership) params.set('ownership', ownership);
    if (course) params.set('course', course);
    if (specialty) params.set('specialty', specialty);
    if (exam) params.set('exam', exam);
    if (accreditation) params.set('accreditation', accreditation);
    if (board) params.set('board', board);
    if (gender) params.set('gender_type', gender);
    if (boardingType) params.set('boarding_type', boardingType);
    if (grades) params.set('grades', grades);
    if (maxFee) params.set('max_fee', maxFee);
    if (budget) params.set('budget', budget);
    if (isFeaturedOnly) params.set('is_featured', 'true');
    if (ordering) params.set('ordering', ordering);
    params.set('page', String(page));

    api
      .get(`${endpoint}?${params.toString()}`)
      .then((res) => {
        const list = res.data?.results || res.data || [];
        setItems(Array.isArray(list) ? list : []);
        setCount(res.data?.count ?? (Array.isArray(list) ? list.length : 0));
      })
      .catch(() => setError('Failed to load institutions. Please try again.'))
      .finally(() => setLoading(false));
  }, [
    mode,
    section,
    search,
    state,
    city,
    ownership,
    course,
    specialty,
    exam,
    accreditation,
    board,
    gender,
    boardingType,
    grades,
    maxFee,
    budget,
    isFeaturedOnly,
    ordering,
    page,
  ]);

  const toSlug = (val: string) =>
    val
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const buildParamHref = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (val) next.set(key, val);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    if (next.get('page') === '1') next.delete('page');
    if (!next.get('search')) next.delete('search');

    const targetSection = mode === 'boarding_school' ? '' : key === 'section' ? val : section;
    const targetState = key === 'state' ? val : key === 'section' ? '' : state;
    const targetCity = key === 'city' ? val : key === 'state' || key === 'section' ? '' : city;
    const targetBoard = key === 'board' ? val : board;
    const targetCourse = key === 'course' ? val : course;
    const targetExam = key === 'exam' ? val : exam;

    const prefix =
      mode === 'boarding_school'
        ? 'boarding-schools'
        : targetSection === 'engineering'
          ? 'engineering-colleges'
          : targetSection === 'management'
            ? 'management-colleges'
            : 'colleges';

    next.delete('section');
    let base = `/${prefix}`;

    const courseSlugMap: Record<string, string> = {
      'b.tech': 'btech-colleges',
      btech: 'btech-colleges',
      'b.e.': 'be-colleges',
      be: 'be-colleges',
      'm.tech': 'mtech-colleges',
      mtech: 'mtech-colleges',
      'm.e.': 'me-colleges',
      me: 'me-colleges',
      'm.eng': 'meng-colleges',
      meng: 'meng-colleges',
      'diploma in engineering': 'diploma-in-engineering-colleges',
      mba: 'mba-colleges',
      pgdm: 'pgdm-colleges',
      bba: 'bba-colleges',
      bbm: 'bbm-colleges',
      'executive mba': 'executive-mba-colleges',
      bca: 'bca-colleges',
      mca: 'mca-colleges',
    };
    const examSlugMap: Record<string, string> = {
      'jee main': 'jee-main-colleges',
      'mht-cet': 'mht-cet-colleges',
      cat: 'cat-colleges',
      cmat: 'cmat-colleges',
      xat: 'xat-colleges',
      mat: 'mat-colleges',
      gate: 'gate-colleges',
      bitsat: 'bitsat-colleges',
      viteee: 'viteee-colleges',
      comedk: 'comedk-colleges',
      snap: 'snap-colleges',
      nmat: 'nmat-colleges',
      gmat: 'gmat-colleges',
    };
    const boardSlugMap: Record<string, string> = {
      cbse: 'cbse-boarding-schools',
      icse: 'icse-boarding-schools',
      ib: 'ib-boarding-schools',
      igcse: 'igcse-boarding-schools',
      state: 'state-boarding-schools',
      'state board': 'state-boarding-schools',
    };

    const singularPrefix =
      mode === 'boarding_school'
        ? 'boarding-school'
        : targetSection === 'engineering'
          ? 'engineering-college'
          : targetSection === 'management'
            ? 'management-college'
            : '';

    if (targetState && !targetCity) {
      const seoMatch = findBundledLocationSEO({
        mode: mode === 'boarding_school' ? 'boarding_school' : 'colleges',
        section: targetSection,
        state: targetState,
      });
      if (seoMatch?.url_path) {
        base = `/${seoMatch.url_path}`;
        next.delete('state');
      } else if (singularPrefix) {
        base = `/${singularPrefix}-available-in-${toSlug(targetState)}`;
        next.delete('state');
      }
    } else if (!targetState && targetCity) {
      const seoMatch = findBundledLocationSEO({
        mode: mode === 'boarding_school' ? 'boarding_school' : 'colleges',
        section: targetSection,
        city: targetCity,
      });
      if (seoMatch?.url_path) {
        base = `/${seoMatch.url_path}`;
        next.delete('city');
      } else if (singularPrefix) {
        base = `/${singularPrefix}-in-${toSlug(targetCity)}`;
        next.delete('city');
      } else {
        base = `/city/${toSlug(targetCity)}`;
        next.delete('city');
      }
    } else if (!targetState && !targetCity && mode === 'boarding_school' && targetBoard && boardSlugMap[targetBoard.toLowerCase()]) {
      base = `/${boardSlugMap[targetBoard.toLowerCase()]}`;
      next.delete('board');
    } else if (!targetState && !targetCity && mode !== 'boarding_school' && targetCourse && courseSlugMap[targetCourse.toLowerCase()]) {
      base = `/${courseSlugMap[targetCourse.toLowerCase()]}`;
      next.delete('course');
    } else if (!targetState && !targetCity && mode !== 'boarding_school' && targetExam && examSlugMap[targetExam.toLowerCase()]) {
      base = `/${examSlugMap[targetExam.toLowerCase()]}`;
      next.delete('exam');
    } else if (key === 'featured' && !targetState && !targetCity && !targetCourse && !targetExam && !targetBoard) {
      if (val === 'true') {
        base =
          mode === 'boarding_school'
            ? '/featured-boarding-schools'
            : targetSection === 'management'
              ? '/featured-management-colleges'
              : targetSection === 'engineering'
                ? '/featured-engineering-colleges'
                : base;
        if (base.startsWith('/featured-')) next.delete('featured');
      } else {
        next.delete('featured');
      }
    }

    const qs = next.toString();
    return qs ? `${base}?${qs}` : base;
  };

  const navigateFilterHref = (target: string) => {
    if (typeof window !== 'undefined') {
      const targetUrl = new URL(target, window.location.origin);
      if (targetUrl.pathname === window.location.pathname) {
        window.history.replaceState(null, '', `${targetUrl.pathname}${targetUrl.search}`);
        return;
      }
    }
    router.push(target, { scroll: false });
  };

  const updateParam = (key: string, val: string) => {
    const target = buildParamHref(key, val);
    navigateFilterHref(target);
  };

  useEffect(() => {
    if (searchDraft === search) return;
    const t = window.setTimeout(() => {
      navigateFilterHref(buildParamHref('search', searchDraft));
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchDraft, search]);

  const clearAllFilters = () => {
    const base =
      mode === 'boarding_school'
        ? '/boarding-schools'
        : section === 'engineering'
          ? '/engineering-colleges'
          : section === 'management'
            ? '/management-colleges'
            : '/colleges';
    router.replace(base, { scroll: false });
  };

  const cleanDegrees = useMemo(() => {
    const raw = (facets.degrees || [])
      .map((d) => String(d || '').replace(/^[?\uFFFD\s]+/, '').trim())
      .filter((d) => {
        if (!d || d.length > 42) return false;
        if (/[?\uFFFD]|â€/.test(d)) return false;
        if (/lateral entry|second shift|part-time|ssc cgl|iitgn|doeacc|\+/i.test(d)) return false;
        return true;
      });
    const isMgmtDeg = (v: string) =>
      /\b(mba|pgdm|bba|bbm|bms|mms|pgp|pgpex|mbe|mbm|mfm|mhrm|mim|mmm|mpm|emba|management|business)\b/i.test(v);
    const isEngDeg = (v: string) =>
      /\b(b\.?tech|b\.?e\.?|m\.?tech|m\.?e\.?|m\.?eng|polytechnic|diploma in engineering|engineering)\b/i.test(v);

    const priority =
      section === 'management'
        ? ['MBA', 'PGDM', 'BBA', 'BBM', 'Executive MBA', 'MMS', 'PGP']
        : section === 'engineering'
          ? ['B.Tech', 'B.E.', 'M.Tech', 'M.E.', 'M.Eng', 'Diploma in Engineering']
          : ['B.Tech', 'B.E.', 'M.Tech', 'Diploma in Engineering', 'MBA', 'PGDM', 'BBA', 'BBM', 'BCA', 'MCA'];
    const seen = new Set<string>();
    const out: string[] = [];
    const add = (val: string) => {
      if (section === 'engineering' && isMgmtDeg(val)) return;
      if (section === 'management' && isEngDeg(val)) return;
      const k = val.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
      if (!k || seen.has(k)) return;
      seen.add(k);
      out.push(val);
    };
    priority.forEach(add);
    raw.forEach((d) => {
      if (section === 'engineering' && !isEngDeg(d)) return;
      if (section === 'management' && !isMgmtDeg(d)) return;
      add(d);
    });
    return out;
  }, [facets.degrees, section]);

  const cleanExams = useMemo(() => {
    const raw = (facets.exams || [])
      .map((e) => String(e || '').replace(/^[?\uFFFD\s]+/, '').trim())
      .filter((e) => Boolean(e) && !/[?\uFFFD]|â€/.test(e));
    const mgmtPriority = ['CAT', 'CMAT', 'XAT', 'MAT', 'MAH MBA CET', 'GMAT', 'SNAP', 'NMAT', 'ATMA', 'IIFT', 'TANCET', 'TSICET'];
    const engPriority = ['JEE Main', 'JEE Advanced', 'MHT-CET', 'GATE', 'BITSAT', 'VITEEE', 'COMEDK', 'KCET', 'KEAM', 'WBJEE', 'AP EAMCET', 'TS EAMCET', 'GUJCET', 'UPSEE'];
    const seen = new Set<string>();
    const out: string[] = [];
    const add = (val: string) => {
      const k = val.toLowerCase().replace(/[^a-z0-9]+/g, '');
      if (!k || seen.has(k)) return;
      seen.add(k);
      out.push(val);
    };
    if (section === 'management') {
      mgmtPriority.forEach((p) => {
        if (raw.some((r) => r.toLowerCase() === p.toLowerCase()) || ['CAT', 'CMAT', 'XAT', 'MAT'].includes(p)) add(p);
      });
      return out;
    }
    if (section === 'engineering') {
      engPriority.forEach((p) => {
        if (raw.some((r) => r.toLowerCase() === p.toLowerCase()) || ['JEE Main', 'MHT-CET', 'GATE'].includes(p)) add(p);
      });
      return out;
    }
    [...engPriority, ...mgmtPriority, ...raw].forEach(add);
    return out;
  }, [facets.exams, section]);

  const cleanBoards = useMemo(() => {
    const exclude = new Set([
      'boarding', 'other', 'test', 'dummy', 'sample', 'na', 'n/a', 'none',
      'ugc', 'ugc deemed university', 'ugc recognized', 'aicte', 'nba', 'naac a++',
      'engineering', 'management', 'management & it', 'skill-based', 'professional',
      'university', 'university partnered', 'autonomous', 'aviation',
      'institute of eminence', 'makaut', 'makaut west bengal', 'gtu', 'rtu',
      'rtu kota', 'bput odisha', 'csvtu bhilai', 'mlsu', 'sgbau amravati',
      'university of kerala', 'university of rajasthan', 'tamil nadu dr. m.g.r. medical university',
    ]);
    const priority: Record<string, number> = {
      cbse: 0, icse: 1, cisce: 2, ib: 3, igcse: 4,
      cambridge: 5, isc: 6, 'state board': 7, nios: 8,
    };
    const seen = new Set<string>();
    const out: string[] = [];
    (facets.boards || []).forEach((b) => {
      let clean = String(b || '').replace(/^[?\uFFFD\s]+/, '').trim();
      if (!clean || /[?\uFFFD]/.test(clean)) return;
      if (!/[a-zA-Z]{2,}/.test(clean)) return;
      if ((clean.match(/\(/g) || []).length !== (clean.match(/\)/g) || []).length) return;
      if (/^ib board$/i.test(clean)) clean = 'IB';
      const k = clean.toLowerCase();
      if (exclude.has(k) || /\btest\b/.test(k) || seen.has(k)) return;
      seen.add(k);
      out.push(clean);
    });
    return out.sort((a, b) => (priority[a.toLowerCase()] ?? 99) - (priority[b.toLowerCase()] ?? 99) || a.localeCompare(b));
  }, [facets.boards]);

  const cleanClasses = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    (facets.classes || []).forEach((c) => {
      const raw = String(c || '').trim();
      if (!raw || /[?\uFFFD]/.test(raw)) return;
      const norm = raw
        .replace(/\s*class$/i, '')
        .replace(/\s*-\s*/g, ' - ')
        .trim()
        .toLowerCase();
      if (seen.has(norm)) return;
      seen.add(norm);
      out.push(raw);
    });
    return out;
  }, [facets.classes]);

  const activeFilters: [string, string][] = [
    ['search', search],
    ['state', state],
    ['city', city],
    ['ownership', ownership],
    ['course', course],
    ['specialty', specialty],
    ['exam', exam],
    ['board', board],
    ['gender_type', gender],
    ['boarding_type', boardingType],
    ['grades', grades],
    ['max_fee', maxFee ? `Up to ₹${Math.round(Number(maxFee) / 100000)}L/yr` : ''],
    ['budget', budget],
    ['featured', isFeaturedOnly ? 'Featured Only' : ''],
  ].filter(([, v]) => Boolean(v)) as [string, string][];

  const seoMatchesCurrentLocation =
    !initialSeo || course || exam
      ? false
      : search.trim()
        ? Boolean(initialSeo.search_key && initialSeo.search_key.toLowerCase() === search.trim().toLowerCase())
        : board
          ? Boolean(
              initialSeo.board_or_stream &&
                initialSeo.board_or_stream.toLowerCase() === board.toLowerCase() &&
                (initialSeo.city ? initialSeo.city.toLowerCase() === city.toLowerCase() : true) &&
                (initialSeo.state ? initialSeo.state.toLowerCase() === state.toLowerCase() && !city : true)
            )
          : initialSeo.city
            ? initialSeo.city.toLowerCase() === city.toLowerCase()
            : initialSeo.state
              ? initialSeo.state.toLowerCase() === state.toLowerCase() && !city
              : !city && !state;

  const activeSeoOverride = seoMatchesCurrentLocation ? initialSeo : null;

  const dynamicSeo = buildListingSEO({
    mode,
    section,
    state,
    city,
    degree: course,
    search,
    count,
    seoOverride: activeSeoOverride,
  });

  const inferredSectionFromCourse = (() => {
    const cLow = String(course || '').trim().toLowerCase();
    const eLow = String(exam || '').trim().toLowerCase();
    if (/^(mba|pgdm|bba|bbm|bms|mms|executive mba)$/.test(cLow) || /^(cat|xat|cmat|mat|gmat|nmat|snap)$/.test(eLow)) {
      return 'management';
    }
    if (/^(b\.?tech|b\.?e\.?|m\.?tech|m\.?e\.?|m\.?eng|bca|mca|diploma)/.test(cLow) || /^(jee|gate|mht-cet|kcet|comedk|wbjee|viteee)/.test(eLow)) {
      return 'engineering';
    }
    return '';
  })();

  const aqCat: AQCategory =
    mode === 'boarding_school'
      ? 'boarding'
      : section === 'engineering' || (!section && inferredSectionFromCourse === 'engineering')
        ? 'engineering'
        : section === 'management' || (!section && inferredSectionFromCourse === 'management')
          ? 'management'
          : 'all';

  const computedHeading = (() => {
    if (search.trim()) {
      if (activeSeoOverride?.h1 && activeSeoOverride?.search_key) {
        return activeSeoOverride.h1;
      }
      const cleanQ = search
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      return mode === 'boarding_school' ? `${cleanQ} — Boarding Schools` : `${cleanQ} — Colleges`;
    }
    if (mode === 'boarding_school' && isFeaturedOnly && !city && !state && !board && !search) {
      return 'Featured & Best Boarding Schools in India';
    }
    if (activeSeoOverride?.h1 && !course && !exam && !search && (!board || activeSeoOverride?.board_or_stream)) {
      return activeSeoOverride.h1;
    }
    const loc = city && state ? `${city}, ${state}` : city || state || '';
    const base = getAdmissionQuestListingHeader(aqCat, loc).heading;
    if (mode === 'boarding_school' && board) {
      return base.replace('Best Boarding Schools', `Best ${board} Boarding Schools`);
    }
    if (aqCat !== 'boarding' && course) {
      return base.replace('Engineering Colleges', `${course} Engineering Colleges`).replace('Management Colleges', `${course} Management Colleges`);
    }
    return base;
  })();

  const computedDescription = (() => {
    if (search.trim()) {
      return dynamicSeo.description;
    }
    const loc = city && state ? `${city}, ${state}` : city || state || 'India';
    return getAdmissionQuestListingHeader(aqCat, loc).description;
  })();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (dynamicSeo.title) {
      document.title = dynamicSeo.title;
    }
    const syncMeta = (name: string, val?: string) => {
      if (!val) return;
      let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('name', name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', val);
    };
    syncMeta('description', dynamicSeo.description);
    syncMeta('keywords', activeSeoOverride?.full_meta_keywords || activeSeoOverride?.focus_keyword || `${computedHeading}, AdmissionQuest`);
  }, [dynamicSeo.title, dynamicSeo.description, computedHeading, activeSeoOverride]);

  useEffect(() => {
    const el = cityStripRef.current;
    if (!el) return;
    cityScrollPosRef.current = el.scrollLeft;
    let rafId = 0;
    let lastTime = performance.now();
    let lastTick = 0;
    let inView = true;
    let half = el.scrollWidth / 2;
    let canScroll = el.scrollWidth > el.clientWidth + 4;

    const recalc = () => {
      half = el.scrollWidth / 2;
      canScroll = el.scrollWidth > el.clientWidth + 4;
    };

    const tick = (now: number) => {
      if (!inView) return;
      if (now - lastTick >= 32) {
        const dt = Math.min(0.08, Math.max(0, (now - lastTime) / 1000));
        lastTime = now;
        lastTick = now;
        if (!document.hidden && !cityHoveredRef.current && canScroll) {
          cityScrollPosRef.current += dt * 42;
          if (half > 0 && cityScrollPosRef.current >= half) {
            cityScrollPosRef.current -= half;
          }
          el.scrollLeft = cityScrollPosRef.current;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const io =
      'IntersectionObserver' in window
        ? new IntersectionObserver((entries) => {
            const vis = Boolean(entries[0]?.isIntersecting);
            if (vis === inView) return;
            inView = vis;
            if (vis) {
              lastTime = performance.now();
              window.cancelAnimationFrame(rafId);
              rafId = window.requestAnimationFrame(tick);
            } else {
              window.cancelAnimationFrame(rafId);
            }
          })
        : null;
    if (io) io.observe(el);
    window.addEventListener('resize', recalc);
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', recalc);
      if (io) io.disconnect();
    };
  }, [facets.cities, state, city]);

  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    ...(mode === 'boarding_school'
      ? [{ label: 'Boarding Schools', href: state || city ? '/boarding-schools' : undefined }]
      : [
          {
            label:
              section === 'management'
                ? 'Management Colleges'
                : section === 'engineering'
                  ? 'Engineering Colleges'
                  : 'All Colleges',
            href:
              state || city
                ? section === 'engineering'
                  ? '/engineering-colleges'
                  : section === 'management'
                    ? '/management-colleges'
                    : '/colleges'
                : undefined,
          },
        ]),
    ...(state ? [{ label: state, href: city ? getLocationHref({ mode, section, state }) : undefined }] : []),
    ...(city ? [{ label: city }] : []),
  ];

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryStatus('Sending...');
    try {
      await api.post('/leads/', {
        name: enquiryForm.name.trim(),
        phone: enquiryForm.phone.trim(),
        email: enquiryForm.email.trim(),
        stream_interest: `${mode === 'boarding_school' ? 'Boarding School' : section || 'College'} — ${enquiryTarget}`,
        notes: enquiryForm.message || `Listing Enquiry for ${enquiryTarget}`,
        source_page: typeof window !== 'undefined' ? window.location.pathname : '/colleges',
      });
      setEnquiryStatus('Thank you! Our counsellor will reach out shortly.');
      setEnquiryForm({ name: '', phone: '', email: '', message: '' });
    } catch {
      setEnquiryStatus('Please enter a valid name and 10-digit phone number.');
    }
  };

  return (
    <div
      className="aq-listing-root min-h-screen text-[#0e2140]"
      style={{
        fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
        backgroundColor: '#eef5ff',
        backgroundImage: [
          'linear-gradient(180deg, rgba(236, 244, 255, 0.54) 0%, rgba(242, 247, 255, 0.44) 45%, rgba(232, 242, 255, 0.58) 100%)',
          "url('/hero/choose-path-crystal-bg.webp')",
        ].join(', '),
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'scroll',
      }}
    >
      <SiteHeader />

      <main className="w-full min-h-[82vh] px-3 sm:px-4 md:px-8 pt-5 sm:pt-6 pb-8">
        <div className="w-full space-y-3 sm:space-y-4">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-xs pt-1">
            <Breadcrumbs items={breadcrumbItems} />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined' && canGoBackRef.current && window.history.length > 1) {
                    const before = window.location.href;
                    router.back();
                    window.setTimeout(() => {
                      if (window.location.href === before) {
                        router.push('/');
                      }
                    }, 180);
                  } else {
                    router.push('/');
                  }
                }}
                aria-label="Go back"
                title="Go back"
                style={{ background: '#1d4ed8', color: '#ffffff' }}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#93c5fd]/75 text-sm font-bold shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:brightness-110 transition cursor-pointer"
              >
                &larr;
              </button>
            </div>
          </div>

          {/* CENTERED EDITORIAL LISTING HEADER + FULL-WIDTH GUIDE CARD IN HERO SLOT */}
          <div className="aq-listing-hero-head text-center w-full pt-1 pb-2 space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/85 border border-[#2563eb]/20 shadow-sm text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">
              <span>{mode === 'boarding_school' ? 'Residential Schools Directory' : section ? `${section} Directory` : 'Verified Institutions Directory'}</span>
              <span className="text-[#93c5fd]">•</span>
              <span className="tabular-nums text-[#0f766e]">{count.toLocaleString('en-IN')} Listed</span>
            </div>
            <h1
              className="w-full mx-auto text-center text-2xl sm:text-3xl md:text-[2.35rem] font-semibold leading-tight text-[#0b2249] tracking-tight"
              style={{ fontFamily: "'Fraunces', Georgia, serif" }}
            >
              {computedHeading}
            </h1>
            {(() => {
              const loc = city && state ? `${city}, ${state}` : city || state || 'India';
              const seoIntro = String(activeSeoOverride?.seo_description || initialSeo?.intro_paragraph || '').trim();
              const descText = seoIntro || computedDescription;
              const helplinePhone =
                guideCfg?.categories?.[aqCat]?.contact_phone ||
                guideCfg?.contact_phone ||
                (aqCat === 'boarding'
                  ? '+91 98100 22001'
                  : aqCat === 'engineering'
                    ? '+91 98100 22002'
                    : aqCat === 'management'
                      ? '+91 98100 22003'
                      : '+91 98100 22000');
              const replaceLoc = (s?: string) =>
                String(s || '')
                  .replace(/\{location\}/gi, loc)
                  .replace(/\{place\}/gi, loc)
                  .replace(/\{city\}/gi, city || loc)
                  .replace(/\{state\}/gi, state || loc)
                  .replace(/\{count\}/gi, count.toLocaleString('en-IN'))
                  .replace(/\{phone\}/gi, helplinePhone);
              const customCatSections = guideCfg?.categories?.[aqCat]?.sections;
              const guideSections: AQGuideSection[] =
                Array.isArray(customCatSections) && customCatSections.length > 0
                  ? customCatSections.map((cs: any) => ({
                      title: replaceLoc(cs.title),
                      intro: cs.intro ? replaceLoc(cs.intro) : undefined,
                      paragraphs: Array.isArray(cs.paragraphs)
                        ? cs.paragraphs.map((p: string) => replaceLoc(p)).filter(Boolean)
                        : undefined,
                      bullets: Array.isArray(cs.bullets)
                        ? cs.bullets.map((b: any) => ({
                            label: b.label ? replaceLoc(b.label) : undefined,
                            text: replaceLoc(b.text),
                          }))
                        : undefined,
                    }))
                  : getAdmissionQuestGuideSections(aqCat, loc, helplinePhone);

              const guideAlign =
                guideCfg?.alignment === 'center'
                  ? 'text-center'
                  : guideCfg?.alignment === 'justify'
                    ? 'text-justify'
                    : 'text-left';
              const guideSpace =
                guideCfg?.spacing === 'compact'
                  ? 'space-y-2.5'
                  : guideCfg?.spacing === 'relaxed'
                    ? 'space-y-6'
                    : 'space-y-4';
              const pointerStyle: 'disc' | 'arrow' | 'check' | 'number' | 'none' =
                guideCfg?.pointer_style || 'disc';
              const guideCardSurface =
                guideCfg?.card_theme === 'navy'
                  ? 'bg-[#f4f8ff] border-[#93c5fd]'
                  : 'bg-white border-[#bfdbfe]';

              return (
                <>
                  {descText && (
                    <p className="max-w-4xl mx-auto text-center text-sm sm:text-base text-[#2c4466] leading-relaxed px-2">
                      {descText}
                    </p>
                  )}
                  <svg className="mx-auto w-44 h-3" viewBox="0 0 180 12" fill="none" aria-hidden="true">
                    <path d="M4 9 C54 2, 126 2, 176 9" stroke="url(#aqListHeadCurve)" strokeWidth="2.8" strokeLinecap="round" />
                    <defs>
                      <linearGradient id="aqListHeadCurve" x1="0" y1="0" x2="180" y2="0" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
                        <stop offset="50%" stopColor="#1d4ed8" />
                        <stop offset="100%" stopColor="#0d9488" stopOpacity="0.45" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div
                    id="aq-listing-guide"
                  className={`w-full rounded-2xl border shadow-[0_12px_32px_-16px_rgba(11,30,77,0.2)] overflow-hidden ${guideCardSurface}`}
                >
                  {/* Top Bar — wraps cleanly on mobile so badge text never clips */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2.5 bg-gradient-to-r from-[#eff6ff] via-[#f8fbff] to-[#ecfeff] border-b border-[#dbeafe]">
                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full bg-[#dbeafe]/80 border border-[#93c5fd] text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-[#1d4ed8] max-w-full break-words">
                      {aqCat === 'boarding'
                        ? 'BOARDING SCHOOLS GUIDE'
                        : aqCat === 'engineering'
                          ? 'ENGINEERING COLLEGES GUIDE'
                          : aqCat === 'management'
                            ? 'MANAGEMENT COLLEGES GUIDE'
                            : 'INSTITUTIONS GUIDE'}{' '}
                      • {loc.toUpperCase()}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                      {guideSections.length > 1 && (
                        <select
                          aria-label="Select guide section"
                          value={selectedGuideIdx}
                          onChange={(e) => {
                            setSelectedGuideIdx(e.target.value);
                            if (e.target.value !== 'all') setShowFullDesc(true);
                          }}
                          className="max-w-[138px] sm:max-w-[190px] truncate px-2.5 py-1 rounded-full bg-white border border-[#93c5fd] text-[10.5px] font-bold text-[#1d4ed8] outline-none cursor-pointer"
                        >
                          <option value="all">All Sections</option>
                          {guideSections.map((sec, idx) => (
                            <option key={idx} value={String(idx)}>
                              {sec.title}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowFullDesc((v) => !v)}
                        className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-white border border-[#cbd5e1] text-[11px] font-bold text-[#0b2249] hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition cursor-pointer"
                      >
                        {showFullDesc ? 'Show Less ⌃' : 'Read More ⌄'}
                      </button>
                    </div>
                  </div>

                  {/* Card Body — Always renders actual guide content, clamped to 6 lines until Read More */}
                  <div className={`px-3.5 sm:px-7 py-4 bg-white min-w-0 overflow-hidden break-words ${guideAlign}`}>
                    <div className={`relative transition-all ${!showFullDesc ? 'max-h-[136px] overflow-hidden' : ''}`}>
                      <div className={`${guideSpace} text-xs sm:text-sm leading-relaxed text-[#2c4466]`}>
                        {guideSections
                          .filter((_, sIdx) => selectedGuideIdx === 'all' || String(sIdx) === selectedGuideIdx)
                          .map((sec, sIdx) => (
                          <div key={`${sec.title}-${sIdx}`} className="space-y-1.5 pt-2 first:pt-0 first:border-t-0 border-t border-[#dbe7f7]/80">
                            {sIdx === 0 ? (
                              <h2
                                className="text-lg sm:text-xl font-bold text-[#0b2249] m-0 text-center"
                                style={{ fontFamily: "'Fraunces', Georgia, serif" }}
                              >
                                {sec.title}
                              </h2>
                            ) : (
                              <h3 className="text-sm sm:text-base font-bold text-[#1d4ed8] m-0">
                                {sec.title}
                              </h3>
                            )}
                            {sec.intro && <p className="m-0 text-[#2c4466]">{sec.intro}</p>}
                            {sec.paragraphs?.map((p, pIdx) => (
                              <p key={pIdx} className="m-0 text-[#2c4466]">
                                {p}
                              </p>
                            ))}
                            {sec.bullets && sec.bullets.length > 0 && (
                              <ul
                                className={`m-0 space-y-1.5 text-[#2c4466] ${
                                  pointerStyle === 'disc'
                                    ? 'list-disc pl-5'
                                    : pointerStyle === 'number'
                                      ? 'list-decimal pl-5'
                                      : 'list-none pl-0'
                                }`}
                              >
                                {sec.bullets.map((b, bIdx) => (
                                  <li key={bIdx} className={pointerStyle === 'arrow' || pointerStyle === 'check' ? 'flex items-start gap-2' : ''}>
                                    {pointerStyle === 'arrow' && (
                                      <span className="text-[#1d4ed8] font-bold shrink-0">→</span>
                                    )}
                                    {pointerStyle === 'check' && (
                                      <span className="text-[#0d9488] font-bold shrink-0">✓</span>
                                    )}
                                    <span>
                                      {b.label && <strong className="text-[#0b2249]">{b.label}: </strong>}
                                      <span>{b.text}</span>
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                      {!showFullDesc && (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
                      )}
                    </div>
                  </div>

                  {/* Bottom Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2 bg-[#f8fbff] border-t border-[#dbeafe] text-[11px]">
                    <button
                      type="button"
                      onClick={() => setShowFullDesc((v) => !v)}
                      className="font-bold text-[#1d4ed8] hover:text-[#0b2249] transition cursor-pointer"
                    >
                      {showFullDesc ? 'Collapse Complete Guide ⌃' : 'Expand Complete Guide ⌄'}
                    </button>
                    <span className="font-medium text-[#4d6288] tabular-nums">
                      Showing {items.length} of {count.toLocaleString('en-IN')} · Page {page} of {totalPages}
                    </span>
                  </div>
                </div>
                </>
              );
            })()}
          </div>

          <CategoryContactBar
            category={mode === 'boarding_school' ? 'boarding' : section === 'management' ? 'management' : 'engineering'}
            state={state}
            city={city}
            placement="mobile_sticky"
          />

          {/* FILTER BAR — Normal flow on mobile/tablet so it never overlaps cards; sticky on desktop */}
          <div className="lg:sticky lg:top-[64px] z-30 rounded-2xl bg-white border border-[#bfdbfe] shadow-[0_8px_24px_-12px_rgba(11,30,77,0.22)] px-3 sm:px-4 py-2.5 sm:py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              {/* Enhanced Search Pill with High-Contrast Search Button */}
              <form
                onSubmit={(e) => e.preventDefault()}
                className="relative flex flex-nowrap items-center w-full sm:w-auto sm:flex-1 min-w-0 sm:min-w-[240px] sm:max-w-[440px] rounded-full bg-[#f8fbff] border border-[#93c5fd] shadow-xs focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#2563eb]/20 transition"
              >
                <svg viewBox="0 0 24 24" className="ml-3.5 w-4 h-4 text-[#1d4ed8] shrink-0 fill-none stroke-current" strokeWidth="2.2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  type="search"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  placeholder={mode === 'boarding_school' ? 'Search boarding school, board, or city...' : 'Search college, course, exam, or city...'}
                  className="w-full min-w-0 bg-transparent rounded-full pl-2.5 pr-1.5 py-2 text-xs sm:text-sm text-[#0b2249] placeholder-[#64748b] outline-none"
                />
                {searchDraft && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchDraft('');
                      updateParam('search', '');
                    }}
                    aria-label="Clear search"
                    className="mr-1 px-2 py-1 text-xs font-bold text-[#64748b] hover:text-[#0b1e4d] cursor-pointer"
                  >
                    ✕
                  </button>
                )}
                <button
                  type="submit"
                  style={{ background: 'linear-gradient(135deg, #1d4ed8, #0b1e4d)', color: '#ffffff' }}
                  className="mr-1 shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold shadow-sm hover:brightness-110 transition cursor-pointer"
                >
                  <span>Search</span>
                </button>
              </form>

              {/* DESKTOP / TABLET PILL CONTROLS */}
              <div className="hidden sm:flex flex-wrap items-center gap-2 w-auto min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  style={{ background: '#0b1e4d', color: '#ffffff' }}
                  className="lg:hidden shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer shadow-xs"
                >
                  <span>{mobileFiltersOpen ? 'Close ✕' : 'Filters ▾'}</span>
                </button>

                {/* Segmented Stream / Board crawlable links */}
                {mode !== 'boarding_school' ? (
                  <div className="inline-flex max-w-full overflow-x-auto items-center rounded-full bg-[#eff6ff] p-1 border border-[#bfdbfe] no-scrollbar">
                    {[
                      ['', 'All'],
                      ['engineering', 'Engineering'],
                      ['management', 'Management'],
                    ].map(([val, label]) => (
                      <Link
                        key={val}
                        href={buildParamHref('section', val)}
                        className={`px-2.5 sm:px-4 py-1 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap no-underline shrink-0 ${
                          section === val
                            ? 'bg-[#1d4ed8] text-white shadow-sm'
                            : 'text-[#1e3a8a] hover:bg-white/80'
                        }`}
                      >
                        {label}
                      </Link>
                    ))}
                    <Link
                      href="/boarding-schools"
                      className="inline-flex px-2.5 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-bold text-[#0d9488] hover:bg-white/80 transition whitespace-nowrap no-underline shrink-0"
                    >
                      Boarding
                    </Link>
                  </div>
                ) : (
                cleanBoards.length > 0 && (
                  <div className="inline-flex flex-wrap items-center rounded-full bg-[#eff6ff] p-1 border border-[#bfdbfe]">
                    <Link
                      href={buildParamHref('board', '')}
                      scroll={false}
                      className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer no-underline ${
                        !board ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#1e3a8a] hover:bg-white/80'
                      }`}
                    >
                      All Boards
                    </Link>
                    {cleanBoards.slice(0, 5).map((b) => (
                      <Link
                        key={b}
                        href={buildParamHref('board', board === b ? '' : b)}
                        scroll={false}
                        className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer no-underline ${
                          board === b ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#1e3a8a] hover:bg-white/80'
                        }`}
                      >
                        {b}
                      </Link>
                    ))}
                  </div>
                )
              )}

                {/* Gender filter pill for boarding schools only */}
                {mode === 'boarding_school' && facets.gender_types && facets.gender_types.length > 0 && (
                  <select
                    value={gender}
                    onChange={(e) => updateParam('gender_type', e.target.value)}
                    aria-label="Filter by Gender"
                    className="w-full sm:w-auto sm:max-w-[155px] truncate bg-[#0b1e4d] border border-[#1d4ed8]/40 rounded-full px-3 py-1.5 text-xs font-semibold text-white outline-none cursor-pointer transition"
                  >
                    <option value="" className="bg-[#10284f] text-white">Gender: All</option>
                    {facets.gender_types.map((g) => (
                      <option key={g} value={g} className="bg-[#10284f] text-white">
                        {g}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {activeFilters.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#0b1e4d]">Active Filters:</span>
                  {activeFilters.map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => updateParam(k, '')}
                      style={{ backgroundColor: '#dbeafe', color: '#0b1e4d' }}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#93c5fd] font-bold hover:brightness-95 transition cursor-pointer"
                    >
                      <span>{v}</span>
                      <span className="text-[#1d4ed8]">×</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}
                  className="px-3 py-1 rounded-full border border-[#fecaca] text-xs font-bold hover:brightness-95 transition cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>

          {/* FEATURED INSTITUTIONS / BOARDING SCHOOLS SHOWCASE CAROUSEL */}
          <FeaturedListingCarousel
            mode={mode}
            section={section}
            state={state}
            city={city}
          />

          {/* EXPLORE BY CITY IN INDIA / SELECTED FILTERS (AUTO-MOVING, GRADIENT CARDS, NO PERSISTENT SCROLLBAR) */}
          {(() => {
            const hasActiveFilter = Boolean(city || state || board || course || exam || ownership || budget || maxFee || search);
            const itemCities = Array.from(
              new Set(
                items
                  .map((it: any) => String(it.city || '').trim())
                  .filter(Boolean)
              )
            );
            const displayCities = city
              ? [city]
              : hasActiveFilter && itemCities.length > 0
                ? itemCities
                : facets.cities || [];
            if (displayCities.length === 0) return null;
            return (
              <div
                role="region"
                aria-label="Explore by City"
                className="space-y-2 py-0 my-0"
              >
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">
                      Campus Clusters
                    </div>
                    <h2
                      className="text-xl sm:text-2xl font-bold text-[#0b1e4d] tracking-tight m-0"
                      style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                    >
                      Explore by City in {city || state || 'India'}
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-[#4d6288]">
                    {displayCities.length} {displayCities.length === 1 ? 'city' : 'cities'}
                  </span>
                </div>
                <div
                  ref={cityStripRef}
                  onMouseEnter={() => {
                    cityHoveredRef.current = true;
                  }}
                  onMouseLeave={() => {
                    cityHoveredRef.current = false;
                  }}
                  className="flex items-stretch gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  {(displayCities.length >= 4
                    ? [...displayCities.slice(0, 36), ...displayCities.slice(0, 36)]
                    : displayCities.slice(0, 36)
                  ).map((ct, idx) => {
                    const active = city === ct;
                    return (
                      <Link
                        key={`${ct}-${idx}`}
                        href={buildParamHref('city', active ? '' : ct)}
                        scroll={false}
                        className={`min-w-[168px] shrink-0 rounded-2xl border p-4 transition no-underline shadow-xs hover:shadow-md ${
                          active
                            ? 'bg-gradient-to-br from-[#0b1e4d] to-[#1d4ed8] border-[#0b1e4d] text-white'
                            : 'bg-gradient-to-br from-white via-[#f4f8ff] to-[#e4efff] border-[#bfdbfe] hover:border-[#1d4ed8] text-[#0b1e4d]'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
                            active ? 'bg-white/20 text-white' : 'bg-white border border-[#bfdbfe] text-[#1d4ed8] shadow-xs'
                          }`}
                        >
                          <Building2 className="w-4 h-4" />
                        </span>
                        <div className={`text-sm font-bold truncate ${active ? 'text-white' : 'text-[#0b1e4d]'}`}>
                          {ct}
                        </div>
                        <div className={`text-xs mt-0.5 truncate ${active ? 'text-blue-100' : 'text-[#4d6288]'}`}>
                          {state || (mode === 'boarding_school' ? 'Boarding Hub' : 'Education Hub')}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* MOBILE 1-ROW STICKY FILTER BAR (Stays pinned under header across entire page) */}
          <div className="sticky top-[57px] z-40 grid grid-cols-3 gap-1.5 w-full bg-white/95 backdrop-blur-xs px-2 py-1.5 rounded-xl border border-[#bfdbfe] shadow-sm sm:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              style={{ background: '#0b1e4d', color: '#ffffff' }}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-bold cursor-pointer shadow-xs whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3 h-3 shrink-0" />
              <span>{mobileFiltersOpen ? 'Close ✕' : activeFilters.length > 0 ? `Filters (${activeFilters.length})` : 'Filters'}</span>
            </button>

            {mode !== 'boarding_school' ? (
              <select
                value={section}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'boarding') router.push('/boarding-schools');
                  else navigateFilterHref(buildParamHref('section', val));
                }}
                aria-label="Filter by Stream"
                className="w-full min-w-0 truncate bg-[#eff6ff] border border-[#bfdbfe] rounded-xl px-2 py-2 text-[11px] font-bold text-[#0b1e4d] outline-none cursor-pointer"
              >
                <option value="">All Streams</option>
                <option value="engineering">Engineering</option>
                <option value="management">Management</option>
                <option value="boarding">Boarding</option>
              </select>
            ) : (
              <select
                value={board}
                onChange={(e) => navigateFilterHref(buildParamHref('board', e.target.value))}
                aria-label="Filter by Board"
                className="w-full min-w-0 truncate bg-[#eff6ff] border border-[#bfdbfe] rounded-xl px-2 py-2 text-[11px] font-bold text-[#0b1e4d] outline-none cursor-pointer"
              >
                <option value="">All Boards</option>
                {(facets.boards || []).map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            )}

            {mode === 'boarding_school' && facets.gender_types && facets.gender_types.length > 0 ? (
              <select
                value={gender}
                onChange={(e) => updateParam('gender_type', e.target.value)}
                aria-label="Filter by Gender"
                className="w-full min-w-0 truncate bg-[#0b1e4d] border border-[#1d4ed8]/40 rounded-xl px-2 py-2 text-[11px] font-bold text-white outline-none cursor-pointer"
              >
                <option value="" className="bg-[#10284f] text-white">Gender: All</option>
                {facets.gender_types.map((g) => (
                  <option key={g} value={g} className="bg-[#10284f] text-white">{g}</option>
                ))}
              </select>
            ) : (
              <select
                value={ordering}
                onChange={(e) => updateParam('ordering', e.target.value)}
                aria-label="Sort results"
                className="w-full min-w-0 truncate bg-[#0b1e4d] border border-[#1d4ed8]/40 rounded-xl px-2 py-2 text-[11px] font-bold text-white outline-none cursor-pointer"
              >
                <option value="" className="bg-[#10284f] text-white">Sort: Default</option>
                <option value="-rating" className="bg-[#10284f] text-white">Top Rated</option>
                <option value="-view_count" className="bg-[#10284f] text-white">Most Viewed</option>
                <option value={mode === 'boarding_school' ? 'annual_fee_min_inr' : 'min_fee_inr'} className="bg-[#10284f] text-white">Lowest Fee</option>
              </select>
            )}
          </div>

          {/* 12-COLUMN GRID: 3-COL LEFT RAIL + 9-COL FULL-WIDTH RESULTS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* MOBILE SLIDE-OVER DRAWER BACKDROP */}
            {mobileFiltersOpen && (
              <div
                className="fixed inset-0 z-[9998] bg-slate-950/60 backdrop-blur-xs lg:hidden"
                onClick={() => setMobileFiltersOpen(false)}
                aria-hidden="true"
              />
            )}
            {/* LEFT FILTER RAIL (SIDEBAR ON DESKTOP, LEFT SLIDE-OVER SIDEBAR ON MOBILE) */}
            <aside
              className={`${
                mobileFiltersOpen
                  ? 'fixed inset-y-0 left-0 z-[9999] w-[86vw] max-w-[340px] overflow-y-auto rounded-r-2xl rounded-l-none pb-2 lg:static lg:w-auto lg:max-w-none lg:rounded-2xl lg:max-h-[calc(100vh-148px)]'
                  : 'hidden'
              } lg:block lg:col-span-3 bg-white border border-[#bfdbfe] rounded-2xl p-5 space-y-5 lg:sticky lg:top-[132px] lg:max-h-[calc(100vh-148px)] lg:overflow-y-auto [scrollbar-width:thin] shadow-[0_12px_32px_-16px_rgba(11,30,77,0.16)] text-[#0b1e4d]`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#0b1e4d]" />
                  <h2
                    className="text-lg font-bold text-[#0b1e4d] m-0"
                    style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                  >
                    {mode === 'boarding_school' ? 'Boarding Filters' : 'College Filters'}
                  </h2>
                </div>
                <div className="flex items-center gap-2.5">
                  {activeFilters.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-bold text-[#1d4ed8] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    aria-label="Close filters"
                    className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Search inside Filter */}
              <div className="relative">
                <svg viewBox="0 0 24 24" className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 fill-none stroke-current pointer-events-none" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  type="text"
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="Search state or city..."
                  className="w-full rounded-xl bg-[#f8fbff] border border-[#cbd5e1] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#0b1e4d] placeholder-slate-400 outline-none focus:border-[#1d4ed8]"
                />
              </div>

              {/* Spotlight / Featured Toggle */}
              <div className="border-b border-slate-200 pb-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Spotlight
                </div>
                <label className="flex items-center gap-2.5 text-sm cursor-pointer px-2.5 py-2 rounded-xl border border-[#bfdbfe] bg-[#f8fbff] hover:bg-[#eff6ff] transition">
                  <input
                    type="checkbox"
                    checked={isFeaturedOnly}
                    onChange={() => updateParam('featured', isFeaturedOnly ? '' : 'true')}
                    className="accent-[#1d4ed8] w-4 h-4 cursor-pointer"
                  />
                  <span className="font-bold text-[#0b1e4d] text-xs sm:text-sm">
                    {mode === 'boarding_school' ? 'Featured Schools Only' : 'Featured Colleges Only'}
                  </span>
                </label>
              </div>

              {/* CATEGORY / STREAM DROPDOWN */}
              <div className="border-b border-slate-200 pb-4 space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Category
                </label>
                <select
                  value={
                    mode === 'boarding_school'
                      ? '/boarding-schools'
                      : section === 'engineering'
                        ? '/engineering-colleges'
                        : section === 'management'
                          ? '/management-colleges'
                          : '/colleges'
                  }
                  onChange={(e) => router.replace(e.target.value, { scroll: false })}
                  className="w-full rounded-xl bg-[#f8fbff] border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0b1e4d] outline-none focus:border-[#1d4ed8] cursor-pointer"
                >
                  <option value="/colleges">All Colleges</option>
                  <option value="/engineering-colleges">Engineering Colleges</option>
                  <option value="/management-colleges">Management Colleges</option>
                  <option value="/boarding-schools">Boarding Schools</option>
                </select>
              </div>

              {/* SORT BY / RATING */}
              <div className="border-b border-slate-200 pb-4 space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sort By
                </label>
                <select
                  value={ordering}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="w-full rounded-xl bg-[#f8fbff] border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0b1e4d] outline-none focus:border-[#1d4ed8] cursor-pointer"
                >
                  <option value="">Recommended</option>
                  <option value="-rating">High Rating (High to Low)</option>
                  <option value="rating">Low Rating (Low to High)</option>
                  {mode === 'boarding_school' ? (
                    <>
                      <option value="annual_fee_min_inr">Fees (Low to High)</option>
                      <option value="-annual_fee_min_inr">Fees (High to Low)</option>
                    </>
                  ) : (
                    <>
                      <option value="-highest_package_lpa">Highest Package (LPA)</option>
                      <option value="-average_package_lpa">Average Package (LPA)</option>
                    </>
                  )}
                  <option value="-created_at">Newest Listed</option>
                  <option value="name">Name (A–Z)</option>
                </select>
              </div>

              {/* COURSES / DEGREES DROPDOWN (CLEAN SEO LINKS) */}
              {mode !== 'boarding_school' && cleanDegrees.length > 0 && (
                <div className="border-b border-slate-200 pb-4 space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Courses & Degrees
                  </label>
                  <select
                    value={course}
                    onChange={(e) => updateParam('course', e.target.value)}
                    className="w-full rounded-xl bg-[#f8fbff] border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0b1e4d] outline-none focus:border-[#1d4ed8] cursor-pointer"
                  >
                    <option value="">All Courses & Degrees</option>
                    {cleanDegrees.map((deg) => (
                      <option key={deg} value={deg}>
                        {deg}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* ENTRANCE EXAMS DROPDOWN (CLEAN SEO LINKS) */}
              {mode !== 'boarding_school' && cleanExams.length > 0 && (
                <div className="border-b border-slate-200 pb-4 space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Entrance Exams
                  </label>
                  <select
                    value={exam}
                    onChange={(e) => updateParam('exam', e.target.value)}
                    className="w-full rounded-xl bg-[#f8fbff] border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0b1e4d] outline-none focus:border-[#1d4ed8] cursor-pointer"
                  >
                    <option value="">All Entrance Exams</option>
                    {cleanExams.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* BOARDING SCHOOL BOARDS DROPDOWN (CLEAN SEO LINKS) */}
              {mode === 'boarding_school' && cleanBoards.length > 0 && (
                <div className="border-b border-slate-200 pb-4 space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    School Board
                  </label>
                  <select
                    value={board}
                    onChange={(e) => updateParam('board', e.target.value)}
                    className="w-full rounded-xl bg-[#f8fbff] border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0b1e4d] outline-none focus:border-[#1d4ed8] cursor-pointer"
                  >
                    <option value="">All Boards</option>
                    {cleanBoards.map((bd) => (
                      <option key={bd} value={bd}>
                        {bd}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* STATES RADIO LIST FROM DB */}
              {facets.states && facets.states.length > 0 && (() => {
                const q = filterSearch.trim().toLowerCase();
                const filteredStates = q
                  ? facets.states.filter((st) => st.toLowerCase().includes(q))
                  : facets.states;
                const visibleStates = showAllStates || q ? filteredStates : filteredStates.slice(0, 8);
                const remaining = filteredStates.length - visibleStates.length;
                return (
                  <div className="border-b border-slate-200 pb-4 space-y-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      STATE ({filteredStates.length})
                    </div>
                    <div className="space-y-1.5">
                      {visibleStates.map((st) => {
                        const checked = state === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              const next = new URLSearchParams(searchParams.toString());
                              next.delete('state');
                              next.delete('city');
                              next.delete('page');
                              next.delete('section');
                              if (!next.get('search')) next.delete('search');
                              const prefix =
                                mode === 'boarding_school'
                                  ? 'boarding-schools'
                                  : section === 'engineering'
                                    ? 'engineering-colleges'
                                    : section === 'management'
                                      ? 'management-colleges'
                                      : 'colleges';
                              let base = `/${prefix}`;
                              if (!checked && prefix !== 'colleges') {
                                base = `/${prefix}-in-${toSlug(st)}`;
                              } else if (!checked) {
                                next.set('state', st);
                              }
                              const qs = next.toString();
                              router.replace(qs ? `${base}?${qs}` : base, { scroll: false });
                            }}
                            className="w-full flex items-center gap-2.5 py-1 text-left text-sm text-[#1e293b] hover:text-[#1d4ed8] transition cursor-pointer"
                          >
                            <span
                              className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 ${
                                checked ? 'border-[#1d4ed8]' : 'border-slate-400'
                              }`}
                            >
                              {checked && <span className="w-2 h-2 rounded-full bg-[#1d4ed8]" />}
                            </span>
                            <span className={`truncate ${checked ? 'font-bold text-[#1d4ed8]' : 'font-normal'}`}>
                              {st}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {!q && filteredStates.length > 8 && (
                      <button
                        type="button"
                        onClick={() => setShowAllStates((v) => !v)}
                        className="text-xs font-bold text-[#b45309] hover:text-[#1d4ed8] transition cursor-pointer"
                      >
                        {showAllStates ? 'Show Less' : `+ Show More (${remaining})`}
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* CITIES CHECKBOX LIST FROM DB */}
              {facets.cities && facets.cities.length > 0 && (() => {
                const q = filterSearch.trim().toLowerCase();
                const filteredCities = q
                  ? facets.cities.filter((ct) => ct.toLowerCase().includes(q))
                  : facets.cities;
                const visibleCities = showAllCities || q ? filteredCities : filteredCities.slice(0, 6);
                const remaining = filteredCities.length - visibleCities.length;
                return (
                  <div className="border-b border-slate-200 pb-4 space-y-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      CITY IN INDIA ({filteredCities.length})
                    </div>
                    <div className="space-y-1.5">
                      {visibleCities.map((ct) => {
                        const checked = city === ct;
                        return (
                          <button
                            key={ct}
                            type="button"
                            onClick={() => updateParam('city', checked ? '' : ct)}
                            className="w-full flex items-center gap-2.5 py-1 text-left text-sm text-[#1e293b] hover:text-[#1d4ed8] transition cursor-pointer"
                          >
                            <span
                              className={`w-4 h-4 rounded border-[1.5px] flex items-center justify-center shrink-0 text-[10px] font-bold ${
                                checked
                                  ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
                                  : 'border-slate-400 bg-white'
                              }`}
                            >
                              {checked ? '✓' : ''}
                            </span>
                            <span className={`truncate ${checked ? 'font-bold text-[#1d4ed8]' : 'font-normal'}`}>
                              {ct}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {!q && filteredCities.length > 6 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCities((v) => !v)}
                        className="text-xs font-bold text-[#b45309] hover:text-[#1d4ed8] transition cursor-pointer"
                      >
                        {showAllCities ? 'Show Less' : `+ Show More (${remaining})`}
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* OWNERSHIP RADIO LIST FROM DB */}
              {facets.ownerships && facets.ownerships.length > 0 && (
                <div className="border-b border-slate-200 pb-4 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Ownership</div>
                  <div className="flex flex-wrap gap-1.5">
                    {facets.ownerships.map((own) => {
                      const active = ownership === own;
                      return (
                        <button
                          key={own}
                          type="button"
                          onClick={() => updateParam('ownership', active ? '' : own)}
                          className={`px-3 py-1 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
                              : 'bg-[#f8fbff] border-slate-200 text-[#1e293b] hover:border-[#1d4ed8]'
                          }`}
                        >
                          {own}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* BOARDING SCHOOL DB-DRIVEN FILTERS: GENDER, CLASSES, BOARDING TYPE */}
              {mode === 'boarding_school' && (
                <>
                  {facets.gender_types && facets.gender_types.length > 0 && (
                    <div className="border-b border-slate-200 pb-4 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Gender</div>
                      <div className="flex flex-wrap gap-1.5">
                        {facets.gender_types.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => updateParam('gender_type', gender === g ? '' : g)}
                            className={`px-3 py-1 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                              gender === g
                                ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
                                : 'bg-[#f8fbff] border-slate-200 text-[#1e293b] hover:border-[#1d4ed8]'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {cleanClasses.length > 0 && (
                    <div className="border-b border-slate-200 pb-4 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Classes / Grades</label>
                      <select
                        value={grades}
                        onChange={(e) => updateParam('grades', e.target.value)}
                        className="w-full rounded-xl bg-[#f8fbff] border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0b1e4d] outline-none focus:border-[#1d4ed8] cursor-pointer"
                      >
                        <option value="">All Classes</option>
                        {cleanClasses.map((cl) => (
                          <option key={cl} value={cl}>
                            {cl}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {facets.boarding_types && facets.boarding_types.length > 0 && (
                    <div className="border-b border-slate-200 pb-4 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Boarding Type</div>
                      <div className="space-y-1.5">
                        {facets.boarding_types.map((bt) => {
                          const checked = boardingType === bt;
                          return (
                            <button
                              key={bt}
                              type="button"
                              onClick={() => updateParam('boarding_type', checked ? '' : bt)}
                              className="w-full flex items-center gap-2.5 py-0.5 text-left text-sm text-[#1e293b] hover:text-[#1d4ed8] cursor-pointer"
                            >
                              <span
                                className={`w-4 h-4 rounded border-[1.5px] flex items-center justify-center shrink-0 text-[10px] font-bold ${
                                  checked ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white' : 'border-slate-400 bg-white'
                                }`}
                              >
                                {checked ? '✓' : ''}
                              </span>
                              <span className={checked ? 'font-bold text-[#1d4ed8]' : ''}>{bt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* COLLEGE DB-DRIVEN FILTERS: SPECIALIZATION, MAX FEE */}
              {mode !== 'boarding_school' && (
                <>
                  <div className="border-b border-slate-200 pb-4 space-y-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Specialization</label>
                    <input
                      type="text"
                      value={specialty}
                      onChange={(e) => updateParam('specialty', e.target.value)}
                      placeholder="e.g. AI, Finance, Mechanical"
                      className="w-full rounded-xl bg-[#f8fbff] border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0b1e4d] placeholder-slate-400 outline-none focus:border-[#1d4ed8]"
                    />
                  </div>

                  <div className="border-b border-slate-200 pb-4">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Max Annual Fee: <span className="text-[#1d4ed8]">{maxFee ? `₹${(Number(maxFee) / 100000).toFixed(1)}L` : 'Any'}</span>
                    </label>
                    <input
                      type="range"
                      min={50000}
                      max={1000000}
                      step={50000}
                      value={maxFee || 1000000}
                      onChange={(e) => updateParam('max_fee', e.target.value === '1000000' ? '' : e.target.value)}
                      className="w-full accent-[#1d4ed8]"
                    />
                    <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                      <span>₹50K</span>
                      <span>₹5L</span>
                      <span>₹10L+</span>
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-2 pb-16 lg:pb-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Budget Bracket</div>
                <div className="space-y-1.5">
                  {[
                    ['', 'All Budgets'],
                    ...feeTiers.map((t) => [t.slug, t.label]),
                  ].map(([val, label]) => {
                    const checked = budget === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateParam('budget', val)}
                        className="w-full flex items-center gap-2.5 py-0.5 text-left text-sm text-[#1e293b] hover:text-[#1d4ed8] cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 ${
                            checked ? 'border-[#1d4ed8]' : 'border-slate-400'
                          }`}
                        >
                          {checked && <span className="w-2 h-2 rounded-full bg-[#1d4ed8]" />}
                        </span>
                        <span className={checked ? 'font-bold text-[#1d4ed8]' : ''}>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="lg:hidden sticky bottom-0 pt-3 pb-1 bg-white border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  style={{ background: 'linear-gradient(135deg, #1d4ed8, #0b1e4d)', color: '#ffffff' }}
                  className="aq-apply-btn w-full py-2.5 rounded-xl text-xs font-bold shadow-sm cursor-pointer"
                >
                  Apply &amp; View Results ({count})
                </button>
              </div>
            </aside>

            {/* RIGHT RESULTS LIST (9 COLS, FULL REMAINING WIDTH) */}
            <div className="lg:col-span-9 space-y-4">
              {loading && items.length === 0 && (
                <div className="gr animate-pulse" aria-label="Loading institutions">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-[#10284f] border border-[#8cafeb]/15 p-5 space-y-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-xl bg-[#102647] shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-3/4 rounded bg-[#102647]" />
                          <div className="h-3 w-1/2 rounded bg-[#0e203c]" />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="h-5 w-20 rounded-full bg-[#102647]" />
                        <div className="h-5 w-24 rounded-full bg-[#102647]" />
                      </div>
                      <div className="h-10 w-full rounded-xl bg-[#0e203c]" />
                    </div>
                  ))}
                </div>
              )}
              {error && <div className="empty text-red-400">{error}</div>}
              {!loading && !error && items.length === 0 && (
                <div className="rounded-2xl bg-white/92 backdrop-blur-md border border-[#2563eb]/20 p-8 text-center shadow-sm space-y-3">
                  <p className="text-base font-semibold text-[#0b2249]">
                    No institutions match your current filters.
                  </p>
                  <p className="text-xs sm:text-sm text-[#4d6288]">
                    Try clearing one or more filters to explore all verified campuses in our database.
                  </p>
                  {activeFilters.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#2563eb] to-[#173a96] text-white text-xs font-semibold shadow-sm hover:brightness-110 transition cursor-pointer"
                    >
                      Reset all filters
                    </button>
                  )}
                </div>
              )}

              <div className={`gr listing-one-col transition-opacity duration-150 ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
                {items.map((item: any, idx: number) => {
                  const accents = [
                    { border: '#1d4ed8', soft: 'rgba(29,78,216,0.14)', topArc: false },
                    { border: '#0d9488', soft: 'rgba(13,148,136,0.14)', topArc: true },
                    { border: '#2563eb', soft: 'rgba(37,99,235,0.14)', topArc: true },
                    { border: '#0284c7', soft: 'rgba(2,132,199,0.14)', topArc: false },
                  ];
                  const acc = accents[idx % accents.length];
                  return (
                    <div
                      key={item.id}
                      className="relative p-1.5 sm:p-2 rounded-[22px] sm:rounded-[26px] border border-[#0b1e4d]/20 bg-white/45 overflow-hidden"
                      style={{ boxShadow: `0 14px 30px -16px ${acc.soft}` }}
                    >
                      {acc.topArc ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-[2px] -left-[2px] w-14 h-14 rounded-tl-[26px] border-t-[4px] border-l-[4px]"
                          style={{ borderColor: acc.border }}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-[2px] -left-[2px] w-14 h-14 rounded-bl-[26px] border-b-[4px] border-l-[4px]"
                          style={{ borderColor: acc.border }}
                        />
                      )}
                      {acc.topArc ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-[2px] -right-[2px] w-12 h-12 rounded-br-[26px] border-b-[4px] border-r-[4px] opacity-75"
                          style={{ borderColor: acc.border }}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-[2px] -right-[2px] w-12 h-12 rounded-tr-[26px] border-t-[4px] border-r-[4px] opacity-75"
                          style={{ borderColor: acc.border }}
                        />
                      )}
                      <div className="relative z-10">
                        {mode === 'boarding_school' ? (
                          <TicketCard
                            id={item.id}
                            slug={item.slug}
                            name={item.name}
                            city={item.city}
                            state={item.state}
                            badge={item.boarding_type || 'Boarding'}
                            chips={item.boards?.length ? item.boards : [item.gender_type || 'Co-ed']}
                            feeText={
                              item.annual_fee_min_inr ? `₹${(item.annual_fee_min_inr / 100000).toFixed(1)}L / yr` : undefined
                            }
                            href={`/boarding-school/${item.slug}`}
                            imageUrl={normalizeMediaUrl(item.cover_image_url || item.cover_image)}
                            imageAlt={item.image_alt_text}
                            rating={item.rating}
                            viewCount={typeof item.view_count === 'number' ? item.view_count : typeof item.views === 'number' ? item.views : null}
                            establishedYear={item.established_year}
                            gradesOffered={item.grades_offered}
                            genderType={item.gender_type}
                            medium={item.medium_of_instruction}
                            shortDescription={item.short_description}
                            isVerified={item.is_verified === true}
                          />
                        ) : (
                          <TicketCard
                            id={item.id}
                            slug={item.slug}
                            name={item.name}
                            city={item.city}
                            state={item.state}
                            badge={item.ownership || 'College'}
                            chips={item.top_courses?.length ? item.top_courses : item.sections || ['College']}
                            feeText={item.min_fee_inr ? `₹${(item.min_fee_inr / 100000).toFixed(1)}L / yr` : undefined}
                            href={getInstitutionProfilePath({ kind: 'college', sections: item.sections, slug: item.slug }, section)}
                            imageUrl={normalizeMediaUrl(item.cover_image_url || item.cover_image)}
                            imageAlt={item.image_alt_text}
                            rating={item.rating}
                            viewCount={typeof item.view_count === 'number' ? item.view_count : typeof item.views === 'number' ? item.views : null}
                            establishedYear={item.established_year}
                            accreditation={item.accreditation}
                            exams={item.exams}
                            highestPackageLpa={item.highest_package_lpa}
                            averagePackageLpa={item.average_package_lpa}
                            coursesCount={item.courses_count}
                            bestRank={item.best_rank}
                            shortDescription={item.short_description}
                            isVerified={item.is_verified === true}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* CRAWLABLE PAGINATION */}
              {(() => {
                const startPage = Math.max(1, Math.min(page - 3, Math.max(1, totalPages - 6)));
                const endPage = Math.min(totalPages, startPage + 6);
                const pageNumbers = Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i);
                return (
                  <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2 pt-6">
                    {page > 1 ? (
                      <Link
                        href={buildParamHref('page', String(page - 1))}
                        onClick={(e) => {
                          e.preventDefault();
                          updateParam('page', String(page - 1));
                        }}
                        replace
                        scroll={false}
                        className="btn o no-underline"
                      >
                        &larr; Previous
                      </Link>
                    ) : (
                      <span className="btn o opacity-40 pointer-events-none" aria-disabled="true">
                        &larr; Previous
                      </span>
                    )}
                    {pageNumbers.map((p) => (
                      <Link
                        key={p}
                        href={buildParamHref('page', String(p))}
                        onClick={(e) => {
                          e.preventDefault();
                          if (p !== page) updateParam('page', String(p));
                        }}
                        replace
                        scroll={false}
                        aria-current={p === page ? 'page' : undefined}
                        className={`px-3.5 py-2 rounded-lg text-sm font-medium tabular-nums no-underline ${
                          p === page ? 'bg-[#3d7bff] text-white' : 'bg-[#10284f] border border-[#8cafeb]/20 text-[#9db0ca] hover:text-white'
                        }`}
                      >
                        {p}
                      </Link>
                    ))}
                    {page < totalPages ? (
                      <Link
                        href={buildParamHref('page', String(page + 1))}
                        onClick={(e) => {
                          e.preventDefault();
                          updateParam('page', String(page + 1));
                        }}
                        replace
                        scroll={false}
                        className="btn o no-underline"
                      >
                        Next →
                      </Link>
                    ) : (
                      <span className="btn o opacity-40 pointer-events-none" aria-disabled="true">
                        Next →
                      </span>
                    )}
                  </nav>
                );
              })()}
            </div>
          </div>
        </div>

        {(() => {
          const bCat: AQCategory =
            mode === 'boarding_school'
              ? 'boarding'
              : section === 'management'
                ? 'management'
                : section === 'engineering'
                  ? 'engineering'
                  : 'all';
          const bLoc = city || state || 'India';
          const bPhone =
            guideCfg?.categories?.[bCat]?.contact_phone ||
            guideCfg?.contact_phone ||
            (bCat === 'boarding'
              ? '+91 98100 22001'
              : bCat === 'management'
                ? '+91 98100 22003'
                : '+91 98100 22002');
          const bottomGuide = getAdmissionQuestBottomGuide(bCat, bLoc, bPhone);
          if (!bottomGuide) return null;
          return (
            <div className="w-full mt-8 rounded-2xl bg-white border border-[#dbeafe] shadow-sm overflow-hidden">
              {/* Top Bar — matching All Sections Dropdown + Read More */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2.5 bg-gradient-to-r from-[#eff6ff] via-[#f8fbff] to-[#ecfeff] border-b border-[#dbeafe]">
                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full bg-[#dbeafe]/80 border border-[#93c5fd] text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-[#1d4ed8] max-w-full break-words">
                  ADMISSIONS GUIDE • {bLoc.toUpperCase()}
                </span>
                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  {bottomGuide.sections.length > 1 && (
                    <select
                      aria-label="Select bottom guide section"
                      value={selectedBottomGuideIdx}
                      onChange={(e) => {
                        setSelectedBottomGuideIdx(e.target.value);
                        if (e.target.value !== 'all') setShowFullBottomDesc(true);
                      }}
                      className="max-w-[138px] sm:max-w-[190px] truncate px-2.5 py-1 rounded-full bg-white border border-[#93c5fd] text-[10.5px] font-bold text-[#1d4ed8] outline-none cursor-pointer"
                    >
                      <option value="all">All Sections</option>
                      {bottomGuide.sections.map((sec, idx) => (
                        <option key={idx} value={String(idx)}>
                          {sec.title}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowFullBottomDesc((v) => !v)}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-white border border-[#cbd5e1] text-[11px] font-bold text-[#0b2249] hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition cursor-pointer"
                  >
                    {showFullBottomDesc ? 'Show Less ⌃' : 'Read More ⌄'}
                  </button>
                </div>
              </div>

              <div className="px-3.5 sm:px-6 pt-4 pb-3 border-b border-[#eff6ff] flex flex-wrap items-center justify-between gap-2 min-w-0">
                <h2
                  className="text-base sm:text-xl font-extrabold text-[#0b2249] m-0 break-words"
                  style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                >
                  {bottomGuide.heading}
                </h2>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[11px] font-bold text-[#1d4ed8] whitespace-nowrap shrink-0">
                  Helpline: {bPhone}
                </span>
              </div>

              <div className="px-3.5 sm:px-6 py-4 bg-white min-w-0 overflow-hidden break-words">
                <div className={`relative transition-all ${!showFullBottomDesc ? 'max-h-[160px] overflow-hidden' : ''}`}>
                  <div className="space-y-4 text-xs sm:text-[15px] leading-relaxed text-[#334155]">
                    {bottomGuide.sections
                      .filter((_, idx) => selectedBottomGuideIdx === 'all' || String(idx) === selectedBottomGuideIdx)
                      .map((sec, idx) => (
                      <div key={idx} className="space-y-2 pt-2 first:pt-0 first:border-t-0 border-t border-[#eff6ff]">
                        <h3 className="text-sm sm:text-[17px] font-bold text-[#0b2249] m-0">{sec.title}</h3>
                        {sec.paragraphs?.map((p, pi) => (
                          <p key={pi} className="m-0">
                            {p}
                          </p>
                        ))}
                        {sec.bullets && sec.bullets.length > 0 && (
                          <ul className="space-y-1.5 pl-4 sm:pl-5 m-0 list-disc text-[#334155]">
                            {sec.bullets.map((b, bi) => (
                              <li key={bi}>
                                {b.label && <strong className="text-[#0b2249]">{b.label}: </strong>}
                                <span>{b.text}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {sec.intro && <p className="m-0">{sec.intro}</p>}
                      </div>
                    ))}
                  </div>
                  {!showFullBottomDesc && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
                  )}
                </div>
              </div>

              <div className="px-3.5 sm:px-6 py-2.5 bg-[#f8fbff] border-t border-[#dbeafe] flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowFullBottomDesc((v) => !v)}
                  className="font-bold text-[#1d4ed8] hover:text-[#0b2249] transition cursor-pointer"
                >
                  {showFullBottomDesc ? 'Collapse Complete Guide ⌃' : 'Expand Complete Guide ⌄'}
                </button>
                <span className="text-[11px] font-medium text-[#64748b]">
                  AdmissionQuest.com &bull; 2027-28 Admissions Guide
                </span>
              </div>
            </div>
          );
        })()}
      </main>

      {/* APPLY / ENQUIRY MODAL */}
      {enquiryTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#10284f] border border-[#8cafeb]/30 rounded-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-white">Request Callback / Apply</h3>
                <p className="text-xs text-[#35d0c0]">{enquiryTarget}</p>
              </div>
              <button type="button" onClick={() => setEnquiryTarget(null)} className="text-[#9db0ca] hover:text-white">
                ✕
              </button>
            </div>
            <form onSubmit={handleEnquirySubmit} className="space-y-3">
              <input
                required
                placeholder="Your Full Name *"
                value={enquiryForm.name}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, name: e.target.value })}
                className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
              />
              <input
                required
                placeholder="10-Digit Phone Number *"
                value={enquiryForm.phone}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={enquiryForm.email}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, email: e.target.value })}
                className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white"
              />
              <textarea
                placeholder="Questions about fees, cutoffs, or hostel..."
                value={enquiryForm.message}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })}
                className="w-full bg-[#040d1a] border border-[#8cafeb]/25 rounded-lg px-3 py-2 text-sm text-white h-20"
              />
              {enquiryStatus && <p className="text-xs text-[#35d0c0]">{enquiryStatus}</p>}
              <button type="submit" className="btn w-full justify-center">
                Submit Enquiry →
              </button>
            </form>
          </div>
        </div>
      )}

      <BelowListingSeoBlock
        pageKey={mode === 'boarding_school' ? 'boarding_school' : (section || 'colleges')}
        state={state}
        city={city}
        course={course}
        board={board}
        exam={exam}
        landingSlug={landingSlug}
        initialSeo={initialSeo}
      />
      <SiteFooter />
    </div>
  );
};

