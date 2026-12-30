'use client';

import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { api, normalizeMediaUrl, CollegeItem, BoardingSchoolItem } from '../lib/api';
import { TicketCard } from '../components/TicketCard';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { BUNDLED_CORE_SEO, findBundledLocationSEO, getLocationHref } from '../lib/seo';
import { getInstitutionProfilePath } from '../lib/institutionUrl';
import { NotificationBell } from '../components/NotificationBell';
import { EntryPromoModal } from '../components/EntryPromoModal';
import { ExactHeroBackdrop, MobileGalaxyOverlay } from './ExactHeroBackdrop';
import '@/styles/home.css';
import '@/styles/home-girl-theme.css';

declare global {
  interface Window {
    initAQHomeFX?: () => void;
    initAQGirlHomeFX?: () => (() => void) | void;
  }
}

type SectionTab = 'management' | 'engineering' | 'boarding_school';

const TAB_LABELS: { id: SectionTab; label: string }[] = [
  { id: 'management', label: 'Management' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'boarding_school', label: 'Boarding Schools' },
];

const ELIGIBILITY_RESULTS: Record<string, { badge: string; title: string; desc: string; pills: string[]; to: string }> = {
  '10': {
    badge: 'Foundation & Boarding',
    title: 'Senior Secondary & Boarding Schools',
    desc: 'Compare residential campuses across CBSE, ICSE and IB boards with clear fee structures and campus facilities.',
    pills: ['CBSE', 'ICSE', 'IB / IGCSE', 'Full Boarding'],
    to: '/boarding-schools',
  },
  '12': {
    badge: 'Undergraduate Admissions',
    title: 'B.Tech, B.E. & BBA Programmes',
    desc: 'Filter engineering and management colleges by JEE Main, state CETs, branches, fees and placement records.',
    pills: ['B.Tech / B.E.', 'BBA', 'JEE Main', 'State CET'],
    to: '/engineering-colleges',
  },
  grad: {
    badge: 'Postgraduate Management',
    title: 'MBA & PGDM B-Schools',
    desc: 'Compare CAT, XAT, CMAT and MAT accepting institutes by median package, ROI, accreditation and city.',
    pills: ['MBA', 'PGDM', 'CAT / XAT', 'Executive'],
    to: '/management-colleges',
  },
  bs: {
    badge: 'Residential Schools',
    title: 'All-India Boarding Campuses',
    desc: 'Explore verified hill-station and metro residential schools by grade range, gender type and annual fee.',
    pills: ['Grades 1–12', 'Co-ed / Girls / Boys', 'Sports & Hostels'],
    to: '/boarding-schools',
  },
};

export const HomeClient: React.FC<{
  initialHomepage?: any;
  initialColleges?: CollegeItem[];
  initialSchools?: BoardingSchoolItem[];
  initialBoards?: { name: string; slug: string; count: number }[];
}> = ({ initialHomepage = null, initialColleges = [], initialSchools = [], initialBoards = [] }) => {
  const router = useRouter();
  const [homepage, setHomepage] = useState<any>(initialHomepage);
  const [colleges, setColleges] = useState<CollegeItem[]>(initialColleges);
  const [schools, setSchools] = useState<BoardingSchoolItem[]>(initialSchools);
  const [coursePage, setCoursePage] = useState(0);
  const [showAllScholarships, setShowAllScholarships] = useState(false);
  const [featTab, setFeatTab] = useState<SectionTab>('management');
  const [recTab, setRecTab] = useState<SectionTab>('management');
  const [rankTab, setRankTab] = useState<SectionTab>('management');
  const [locTab, setLocTab] = useState<SectionTab>('management');
  const [eligChoice, setEligChoice] = useState<string>('12');
  const [budgetTab, setBudgetTab] = useState<SectionTab>('management');
  const [budgetFilter, setBudgetFilter] = useState('');
  const [budgetBoardFilter, setBudgetBoardFilter] = useState('');
  const [budgetGenderFilter, setBudgetGenderFilter] = useState('');
  const [budgetCategoryFilter, setBudgetCategoryFilter] = useState('');
  const [activeJourneyStep, setActiveJourneyStep] = useState<number>(0);
  const prevBudgetTabRef = React.useRef<SectionTab>('management');
  useEffect(() => {
    if (prevBudgetTabRef.current !== budgetTab) {
      prevBudgetTabRef.current = budgetTab;
      setBudgetBoardFilter('');
    }
  }, [budgetTab]);
  const [searchQ, setSearchQ] = useState('');
  const [searchSec, setSearchSec] = useState<SectionTab>('management');
  const [leadForm, setLeadForm] = useState({ name: '', phone: '', email: '', stream_interest: 'Management Colleges' });
  const [leadStatus, setLeadStatus] = useState('');
  const [ddOpen, setDdOpen] = useState<string | null>(null);
  const [boardingBoards, setBoardingBoards] = useState<{ name: string; slug: string; count: number }[]>(
    initialBoards.length > 0
      ? initialBoards
      : [
          { name: 'CBSE', slug: 'cbse', count: 0 },
          { name: 'ICSE', slug: 'icse', count: 0 },
          { name: 'CISCE', slug: 'cisce', count: 0 },
          { name: 'IB', slug: 'ib', count: 0 },
          { name: 'IGCSE', slug: 'igcse', count: 0 },
          { name: 'Cambridge', slug: 'cambridge', count: 0 },
          { name: 'ISC', slug: 'isc', count: 0 },
          { name: 'State Board', slug: 'state-board', count: 0 },
        ]
  );

  useEffect(() => {
    // Only fetch on client if SSR data was unavailable
    if (initialHomepage && initialColleges.length > 0 && initialSchools.length > 0) {
      if (initialBoards.length === 0) {
        api.get('/boarding-schools/affiliated-summary/').then((res) => {
          if (Array.isArray(res.data?.boards) && res.data.boards.length > 0) {
            setBoardingBoards(res.data.boards);
          }
        }).catch(() => {});
      }
      return;
    }
    Promise.all([
      initialHomepage ? Promise.resolve({ data: null }) : api.get('/sections/homepage/').catch(() => ({ data: null })),
      initialColleges.length > 0 ? Promise.resolve({ data: null }) : api.get('/colleges/?page_size=24').catch(() => ({ data: { results: [] } })),
      initialSchools.length > 0 ? Promise.resolve({ data: null }) : api.get('/boarding-schools/?page_size=12').catch(() => ({ data: { results: [] } })),
      initialBoards.length > 0 ? Promise.resolve({ data: null }) : api.get('/boarding-schools/affiliated-summary/').catch(() => ({ data: null })),
    ]).then(([hpRes, colRes, bsRes, brdRes]) => {
      if (hpRes.data) setHomepage(hpRes.data);
      const colList = colRes.data?.results || colRes.data || [];
      const bsList = bsRes.data?.results || bsRes.data || [];
      const apiBoards = brdRes.data?.boards;
      if (Array.isArray(colList) && colList.length > 0) setColleges(colList);
      if (Array.isArray(bsList) && bsList.length > 0) setSchools(bsList);
      if (Array.isArray(apiBoards) && apiBoards.length > 0) setBoardingBoards(apiBoards);
    });
  }, []);

  const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

  const uiHydratedRef = React.useRef(false);

  useIsoLayoutEffect(() => {
    document.body.classList.add('aq-home-light');
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    try {
      sessionStorage.setItem('aq_in_app', '1');
      const raw = sessionStorage.getItem('aq_home_ui_state_v1');
      if (raw) {
        const s = JSON.parse(raw);
        if (s.featTab) setFeatTab(s.featTab);
        if (s.recTab) setRecTab(s.recTab);
        if (s.rankTab) setRankTab(s.rankTab);
        if (s.locTab) setLocTab(s.locTab);
        if (s.budgetTab) {
          prevBudgetTabRef.current = s.budgetTab;
          setBudgetTab(s.budgetTab);
        }
        if (s.eligChoice) setEligChoice(s.eligChoice);
        if (typeof s.budgetFilter === 'string') setBudgetFilter(s.budgetFilter);
        if (typeof s.budgetBoardFilter === 'string') setBudgetBoardFilter(s.budgetBoardFilter);
        if (typeof s.budgetGenderFilter === 'string') setBudgetGenderFilter(s.budgetGenderFilter);
        if (typeof s.budgetCategoryFilter === 'string') setBudgetCategoryFilter(s.budgetCategoryFilter);
        if (typeof s.showAllScholarships === 'boolean') setShowAllScholarships(s.showAllScholarships);
        if (typeof s.activeJourneyStep === 'number') setActiveJourneyStep(s.activeJourneyStep);
      }
    } catch {}
    uiHydratedRef.current = true;
    return () => {
      document.body.classList.remove('aq-home-light');
    };
  }, []);

  useEffect(() => {
    if (!uiHydratedRef.current) return;
    try {
      sessionStorage.setItem(
        'aq_home_ui_state_v1',
        JSON.stringify({
          featTab,
          recTab,
          rankTab,
          locTab,
          budgetTab,
          eligChoice,
          budgetFilter,
          budgetBoardFilter,
          budgetGenderFilter,
          budgetCategoryFilter,
          showAllScholarships,
          activeJourneyStep,
        })
      );
    } catch {}
  }, [
    featTab,
    recTab,
    rankTab,
    locTab,
    budgetTab,
    eligChoice,
    budgetFilter,
    budgetBoardFilter,
    budgetGenderFilter,
    budgetCategoryFilter,
    showAllScholarships,
    activeJourneyStep,
  ]);

  useEffect(() => {
    document.body.classList.add('aq-home-light');
    if (siteConfig?.theme) {
      const t = siteConfig.theme;
      const root = document.documentElement.style;
      if (t.headerBg) root.setProperty('--aq-header-bg', t.headerBg);
      if (t.headerText) root.setProperty('--aq-header-text', t.headerText);
      if (t.primary) root.setProperty('--aq-primary', t.primary);
      if (t.accent) root.setProperty('--aq-accent', t.accent);
      if (t.heroBg) root.setProperty('--aq-hero-bg', t.heroBg);
      if (t.headingText) root.setProperty('--aq-heading-text', t.headingText);
      if (t.bodyText) root.setProperty('--aq-body-text', t.bodyText);
    }
    let cleanupGirlFx: (() => void) | undefined;
    let cancelled = false;
    let attempts = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const revealVisible = (margin = 0) => {
      const vh = window.innerHeight + margin;
      const targets = Array.from(document.querySelectorAll('.rv:not(.in), .rl:not(.in), .rr:not(.in), .rz:not(.in)'));
      const toShow = targets.filter((el) => el.getBoundingClientRect().top < vh);
      toShow.forEach((el) => el.classList.add('in'));
    };
    const tryInit = () => {
      if (cancelled) return;
      if (typeof window.initAQHomeFX === 'function') {
        window.initAQHomeFX();
      }
      if (typeof window.initAQGirlHomeFX === 'function' && !cleanupGirlFx) {
        const res = window.initAQGirlHomeFX();
        if (typeof res === 'function') cleanupGirlFx = res;
      }
      if ((typeof window.initAQHomeFX !== 'function' || !cleanupGirlFx) && attempts < 20) {
        attempts += 1;
        timerId = setTimeout(tryInit, 200);
      }
    };
    requestAnimationFrame(() => {
      if (!cancelled) tryInit();
    });

    const onRestore = (ev?: Event) => {
      if (ev && ev.type === 'pageshow' && !(ev as PageTransitionEvent).persisted) return;
      if (cancelled || document.hidden) return;
      document.body.classList.add('aq-home-light');
      setTimeout(() => {
        if (cancelled || document.hidden) return;
        document.body.classList.add('aq-home-light');
        if (typeof window.initAQHomeFX === 'function') {
          window.initAQHomeFX();
        }
        revealVisible(0);
      }, 40);
    };
    window.addEventListener('popstate', onRestore);
    window.addEventListener('pageshow', onRestore);
    document.addEventListener('visibilitychange', onRestore);

    // Pause marquees on hover, touch, or click; resume when clicking/touching outside or on explicit desktop mouse leave
    let lastMarqueeTouchAt = 0;
    const onMarqueeTouchOrClick = (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      const mq = target?.closest?.('.aq-marquee, .hx-mq, .mqs') as HTMLElement | null;
      document.querySelectorAll('.aq-marquee.is-paused, .hx-mq.is-paused, .mqs.is-paused').forEach((el) => {
        if (el !== mq) el.classList.remove('is-paused');
      });
      if (!mq) return;
      if (ev.type === 'pointerdown' || ev.type === 'touchstart') {
        lastMarqueeTouchAt = Date.now();
        mq.classList.add('is-paused');
        return;
      }
      if (ev.type === 'click') {
        const insideLink = Boolean(target?.closest?.('a[href], button'));
        if (insideLink || Date.now() - lastMarqueeTouchAt < 500) {
          mq.classList.add('is-paused');
        } else {
          mq.classList.toggle('is-paused');
        }
      }
    };
    const onMarqueePointerOver = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return;
      const mq = (ev.target as HTMLElement | null)?.closest?.('.aq-marquee, .hx-mq, .mqs') as HTMLElement | null;
      if (mq) mq.classList.add('is-paused');
    };
    const onMarqueePointerOut = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return;
      const mq = (ev.target as HTMLElement | null)?.closest?.('.aq-marquee, .hx-mq, .mqs') as HTMLElement | null;
      const rel = ev.relatedTarget as HTMLElement | null;
      if (mq && (!rel || !mq.contains(rel))) {
        mq.classList.remove('is-paused');
      }
    };
    document.addEventListener('pointerdown', onMarqueeTouchOrClick, { passive: true });
    document.addEventListener('touchstart', onMarqueeTouchOrClick, { passive: true });
    document.addEventListener('click', onMarqueeTouchOrClick, true);
    document.addEventListener('pointerover', onMarqueePointerOver, true);
    document.addEventListener('pointerout', onMarqueePointerOut, true);

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
      if (cleanupGirlFx) cleanupGirlFx();
      document.removeEventListener('pointerdown', onMarqueeTouchOrClick);
      document.removeEventListener('touchstart', onMarqueeTouchOrClick);
      document.removeEventListener('click', onMarqueeTouchOrClick, true);
      document.removeEventListener('pointerover', onMarqueePointerOver, true);
      document.removeEventListener('pointerout', onMarqueePointerOut, true);
      window.removeEventListener('popstate', onRestore);
      window.removeEventListener('pageshow', onRestore);
      document.removeEventListener('visibilitychange', onRestore);
    };
  }, []);

  const content = homepage?.content || {};
  const siteConfig = content.site_config || {};
  const secHeadings = siteConfig.section_headings || {};
  const secHead = (key: string, defEb: string, defTitle: string, defSub = '') => {
    const h = secHeadings[key] || {};
    return {
      eb: (h.eyebrow || '').trim() || defEb,
      title: (h.title || '').trim() || defTitle,
      sub: (h.subtitle || '').trim() || defSub,
    };
  };
  const brandLogoUrl = siteConfig.logo_url || '/logo.webp';
  const brandName = siteConfig.logo_name || 'AdmissionQuest';
  const counsellingImg =
    siteConfig.counselling_image_url ||
    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80';
  const counsellingBullets: string[] =
    Array.isArray(siteConfig.counselling_bullets) && siteConfig.counselling_bullets.length
      ? siteConfig.counselling_bullets
      : [
          '1-on-1 Shortlisting for Engineering, MBA & Boarding Schools',
          'Verified Fee Structures, Cutoffs & Scholarship Guidance',
          '100% Free — Zero Spam Calls Guarantee',
        ];
  const stats = homepage?.stats || {
    total_listed: colleges.length + schools.length,
    cities_count: 0,
    states_count: 0,
    categories_count: 3,
    management_count: 0,
    engineering_count: 0,
    boarding_school_count: 0,
  };

  const featuredItems = useMemo(() => {
    const raw = (homepage?.featured || []) as any[];
    const fromSection = raw.filter((item) => item.section === featTab);
    if (fromSection.length > 0) return fromSection.slice(0, 12);
    // Fallback strictly to real database records flagged is_featured=True (never dummy data)
    if (featTab === 'boarding_school') {
      return schools
        .filter((s: any) => Boolean(s?.is_featured))
        .slice(0, 12)
        .map((s: any) => ({ id: `bs-${s.id}`, section: 'boarding_school', kind: 'boarding_school', boarding_school_data: s }));
    }
    return colleges
      .filter((c: any) => Boolean(c?.is_featured) && (c.sections || []).includes(featTab))
      .slice(0, 12)
      .map((c: any) => ({ id: `col-${c.id}`, section: featTab, kind: 'college', college_data: c }));
  }, [homepage, featTab, schools, colleges]);
  const featTrackRef = React.useRef<HTMLDivElement | null>(null);
  const featPausedRef = React.useRef<boolean>(false);
  const featResumeTimerRef = React.useRef<number | null>(null);
  const [featCenterIdx, setFeatCenterIdx] = useState(0);
  const [featHoverPaused, setFeatHoverPaused] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1280);
  const featTouchStartX = React.useRef<number | null>(null);

  useEffect(() => {
    const updateVw = () => setViewportWidth(window.innerWidth || 1280);
    updateVw();
    window.addEventListener('resize', updateVw, { passive: true });
    return () => window.removeEventListener('resize', updateVw);
  }, []);

  useEffect(() => {
    setFeatCenterIdx(0);
  }, [featTab]);

  useEffect(() => {
    const el = featTrackRef.current;
    if (!el || featuredItems.length < 2) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastTick = 0;
    let inView = true;
    let half = el.scrollWidth / 2;
    let canScroll = half > el.clientWidth;
    const speedPxPerSec = 34;

    const recalc = () => {
      half = el.scrollWidth / 2;
      canScroll = half > el.clientWidth;
    };

    const tick = (now: number) => {
      if (!inView) return;
      if (now - lastTick >= 32) {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        lastTick = now;
        if (!featPausedRef.current && !document.hidden && canScroll) {
          el.scrollLeft += speedPxPerSec * dt;
          if (el.scrollLeft >= half) {
            el.scrollLeft -= half;
          }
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
              lastTs = performance.now();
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
      if (featResumeTimerRef.current) window.clearTimeout(featResumeTimerRef.current);
    };
  }, [featuredItems.length, featTab]);

  const pauseFeatAuto = (resumeAfterMs?: number) => {
    featPausedRef.current = true;
    if (featResumeTimerRef.current) {
      window.clearTimeout(featResumeTimerRef.current);
      featResumeTimerRef.current = null;
    }
    if (resumeAfterMs) {
      featResumeTimerRef.current = window.setTimeout(() => {
        featPausedRef.current = false;
      }, resumeAfterMs);
    }
  };

  const [smartHits, setSmartHits] = useState<any[]>([]);
  const [smartSeoPages, setSmartSeoPages] = useState<any[]>([]);
  const [smartLoading, setSmartLoading] = useState(false);
  const [smartNotFound, setSmartNotFound] = useState(false);
  const [smartOpen, setSmartOpen] = useState(false);
  const [personalizedRecs, setPersonalizedRecs] = useState<any[]>([]);
  const [openFaqId, setOpenFaqId] = useState<number | string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSubNav, setActiveSubNav] = useState<string>('top');
  const jtRef = React.useRef<HTMLDivElement | null>(null);
  const subNavLockUntil = React.useRef<number>(0);

  const handleJourneyStepSelect = (idx: number) => {
    setActiveJourneyStep(idx);
    const journeyEl = document.getElementById('journey');
    if (!journeyEl) return;
    const cards = journeyEl.querySelectorAll<HTMLElement>('.st');
    const dots = journeyEl.querySelectorAll<HTMLElement>('.dots li');
    const railf = document.getElementById('railf');
    const jrn = document.getElementById('jrn');
    cards.forEach((c, k) => {
      c.classList.toggle('on', k === idx);
      c.classList.toggle('p', k < idx);
    });
    dots.forEach((d, k) => d.classList.toggle('on', k <= idx));
    if (railf) {
      const pct = cards.length > 1 ? idx / (cards.length - 1) : 1;
      railf.style.transform = `scaleX(${Math.max(0.15, pct)})`;
    }
    if (jrn) jrn.textContent = `0${idx + 1}`;
  };

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.rv, .rl, .rr, .rz'));
    if (!els.length) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const revealVisible = () => {
      els.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 120) {
          el.classList.add('in');
        }
      });
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
    );
    els.forEach((el) => io.observe(el));
    revealVisible();
    return () => {
      io.disconnect();
    };
  }, [homepage]);

  useEffect(() => {
    const sections = [
      'top',
      'paths',
      'boards',
      'browse',
      'journey',
      'eligibility',
      'featured',
      'recommended',
      'rankings',
      'packages',
      'places',
      'courses',
      'exams',
      'scholarships',
      'why',
      'budget',
      'blogs',
      'help',
      'faq',
    ];
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (Date.now() < subNavLockUntil.current) return;
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        const topEntry = visible[0];
        const rawId = topEntry?.target?.id;
        if (!rawId) return;
        const mapped = rawId === 'p-b' ? 'paths' : rawId === 'about' ? 'faq' : rawId;
        setActiveSubNav((prev) => {
          if (prev !== mapped && jtRef.current) {
            const btn = jtRef.current.querySelector<HTMLButtonElement>(`button[data-sec="${mapped}"]`);
            if (btn) {
              jtRef.current.scrollTo({
                left: Math.max(0, btn.offsetLeft - (jtRef.current.clientWidth - btn.offsetWidth) / 2),
                behavior: 'auto',
              });
            }
          }
          return mapped;
        });
      },
      { rootMargin: '-22% 0px -65% 0px', threshold: 0 }
    );
    sections.forEach((id) => {
      const el =
        id === 'paths'
          ? document.getElementById('p-b') || document.getElementById('paths')
          : id === 'faq'
            ? document.getElementById('faq') || document.getElementById('about')
            : document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const q = searchQ.trim();
    if (!q) {
      setSmartHits([]);
      setSmartSeoPages([]);
      setSmartNotFound(false);
      setSmartOpen(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSmartLoading(true);
      setSmartOpen(true);
      try {
        const res = await api.get(`/search/?q=${encodeURIComponent(q)}&section=all&limit=8`);
        setSmartHits(res.data?.results || []);
        setSmartSeoPages(res.data?.seo_pages || []);
        setSmartNotFound(!res.data?.found);
      } catch {
        setSmartHits([]);
        setSmartSeoPages([]);
        setSmartNotFound(true);
      } finally {
        setSmartLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQ]);

  useEffect(() => {
    let active = true;
    const loadRecs = async () => {
      try {
        const vc = typeof window !== 'undefined' ? localStorage.getItem('aq_viewed_colleges') || '' : '';
        const vs = typeof window !== 'undefined' ? localStorage.getItem('aq_viewed_schools') || '' : '';
        const res = await api.get(
          `/recommendations/?section=${encodeURIComponent(recTab)}&viewed_colleges=${encodeURIComponent(vc)}&viewed_schools=${encodeURIComponent(vs)}&limit=3`
        );
        if (active && Array.isArray(res.data?.results)) {
          setPersonalizedRecs(res.data.results);
        }
      } catch {
        if (active) setPersonalizedRecs([]);
      }
    };
    loadRecs();
    const onBackRecs = (ev?: Event) => {
      if (ev && ev.type === 'pageshow' && !(ev as PageTransitionEvent).persisted) return;
      if (!document.hidden) loadRecs();
    };
    window.addEventListener('pageshow', onBackRecs);
    window.addEventListener('popstate', onBackRecs);
    return () => {
      active = false;
      window.removeEventListener('pageshow', onBackRecs);
      window.removeEventListener('popstate', onBackRecs);
    };
  }, [recTab]);

  const recommendedItems = useMemo(() => {
    if (personalizedRecs.length > 0) return personalizedRecs.slice(0, 3);
    const raw = (homepage?.recommended || []) as any[];
    return raw.filter((item) => item.section === recTab).slice(0, 3);
  }, [personalizedRecs, homepage, recTab]);

  const rankingItems = useMemo(() => {
    const raw = (homepage?.rankings || []) as any[];
    return raw.filter((item) => item.section === rankTab).slice(0, 3);
  }, [homepage, rankTab]);

  const budgetItems = useMemo(() => {
    if (budgetTab === 'boarding_school') {
      return schools
        .filter((s) => {
          const fee = s.annual_fee_min_inr || 0;
          if (budgetFilter === 'under_1l' && !(fee > 0 && fee < 100000)) return false;
          if (budgetFilter === '1_3l' && !(fee >= 100000 && fee <= 300000)) return false;
          if (budgetFilter === '3l_plus' && !(fee > 300000)) return false;
          if (budgetBoardFilter) {
            const boards = (s.boards || []).map((b: any) => String(b).toLowerCase());
            if (!boards.some((b: string) => b.includes(budgetBoardFilter.toLowerCase()))) return false;
          }
          if (budgetGenderFilter) {
            const g = String(s.gender_type || s.boarding_type || '').toLowerCase();
            if (!g.includes(budgetGenderFilter.toLowerCase())) return false;
          }
          if (budgetCategoryFilter) {
            const cat = String(s.boarding_type || s.ownership || '').toLowerCase();
            if (!cat.includes(budgetCategoryFilter.toLowerCase())) return false;
          }
          return true;
        })
        .slice(0, 3);
    }
    return colleges
      .filter((c) => (c.sections || []).includes(budgetTab))
      .filter((c) => {
        const fee = c.min_fee_inr || 0;
        if (budgetFilter === 'under_1l' && !(fee > 0 && fee < 100000)) return false;
        if (budgetFilter === '1_3l' && !(fee >= 100000 && fee <= 300000)) return false;
        if (budgetFilter === '3l_plus' && !(fee > 300000)) return false;
        if (budgetBoardFilter) {
          const courses = (c.top_courses || []).map((x: any) => String(x).toLowerCase());
          if (!courses.some((x: string) => x.includes(budgetBoardFilter.toLowerCase()))) return false;
        }
        if (budgetGenderFilter) {
          const g = String((c as any).gender_type || '').toLowerCase();
          if (g && !g.includes(budgetGenderFilter.toLowerCase())) return false;
        }
        if (budgetCategoryFilter) {
          const cat = String(c.ownership || '').toLowerCase();
          if (!cat.includes(budgetCategoryFilter.toLowerCase())) return false;
        }
        return true;
      })
      .slice(0, 3);
  }, [budgetTab, budgetFilter, budgetBoardFilter, budgetGenderFilter, budgetCategoryFilter, colleges, schools]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQ.trim();
    if (searchSec === 'boarding_school') {
      router.push(q ? `/boarding-schools?search=${encodeURIComponent(q)}` : '/boarding-schools');
    } else {
      const base =
        searchSec === 'engineering'
          ? '/engineering-colleges'
          : searchSec === 'management'
            ? '/management-colleges'
            : '/colleges';
      if (!q) {
        router.push(base);
      } else {
        router.push(`${base}${base.includes('?') ? '&' : '?'}search=${encodeURIComponent(q)}`);
      }
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.name.trim() || !leadForm.phone.trim()) {
      setLeadStatus('Please enter your name and phone number.');
      return;
    }
    try {
      await api.post('/leads/', leadForm);
      setLeadStatus('Thank you! A free counsellor will reach out shortly.');
      setLeadForm({ name: '', phone: '', email: '', stream_interest: 'Management Colleges' });
    } catch {
      setLeadStatus('Could not submit right now. Please try again.');
    }
  };

  const renderSteppedTitle = (rawTitle: string, id?: string) => {
    const words = String(rawTitle || '').trim().split(/\s+/).filter(Boolean);
    if (words.length <= 1) {
      return (
        <h2 id={id} className="aq-sec-title">
          <span className="aq-script-accent">{rawTitle}</span>
        </h2>
      );
    }
    const splitEnd = Math.max(1, words.length - (words.length >= 4 ? 2 : 1));
    const headWords = words.slice(0, splitEnd);
    const accent = words.slice(splitEnd).join(' ');
    const line1 = headWords.length >= 2 ? headWords.slice(0, Math.ceil(headWords.length / 2)).join(' ') : headWords[0];
    const line2 = headWords.length >= 2 ? headWords.slice(Math.ceil(headWords.length / 2)).join(' ') : '';
    return (
      <h2 id={id} className="aq-sec-title">
        {line1}
        {line2 && <span className="aq-sec-title-line2">{line2}</span>}
        <span className="aq-script-accent">{accent}</span>
      </h2>
    );
  };

  const renderSectionEntryCard = (entry: any, rankFallback?: string) => {
    const col = entry.college_data || entry.college_detail;
    const bs = entry.boarding_school_data || entry.boarding_school_detail;
    if (bs) {
      return (
        <TicketCard
          key={`bs-${entry.id}`}
          id={bs.id}
          slug={bs.slug}
          name={bs.name}
          city={bs.city}
          state={bs.state}
          badge={entry.badge || 'Boarding'}
          isFeatured={Boolean(bs.is_featured ?? true)}
          rankLabel={entry.rank_display || rankFallback}
          rating={bs.rating}
          viewCount={typeof bs.view_count === 'number' ? bs.view_count : typeof bs.views === 'number' ? bs.views : 0}
          establishedYear={bs.established_year}
          coursesCount={bs.courses_count}
          shortDescription={bs.short_description || `${bs.name} in ${[bs.city, bs.state].filter(Boolean).join(', ') || 'India'} — verified residential school with transparent fees and admissions.`}
          chips={bs.boards?.length ? bs.boards : [bs.boarding_type || 'Full Boarding']}
          feeText={bs.annual_fee_min_inr ? `₹${(bs.annual_fee_min_inr / 100000).toFixed(1)}L / yr` : undefined}
          href={`/boarding-school/${bs.slug}`}
          imageUrl={normalizeMediaUrl(bs.cover_image_url || bs.cover_image)}
        />
      );
    }
    if (col) {
      return (
        <TicketCard
          key={`col-${entry.id}`}
          id={col.id}
          slug={col.slug}
          name={col.name}
          city={col.city}
          state={col.state}
          badge={entry.badge || 'Featured'}
          isFeatured={Boolean(col.is_featured ?? true)}
          rankLabel={entry.rank_display || rankFallback}
          rating={col.rating}
          viewCount={typeof col.view_count === 'number' ? col.view_count : typeof col.views === 'number' ? col.views : 0}
          establishedYear={col.established_year}
          coursesCount={col.courses_count}
          highestPackageLpa={col.highest_package_lpa}
          averagePackageLpa={col.average_package_lpa}
          shortDescription={col.short_description || `${col.name} in ${col.city || 'India'} — verified courses, fees, cutoffs & placements.`}
          chips={col.top_courses?.length ? col.top_courses : col.sections || ['College']}
          feeText={col.min_fee_inr ? `₹${(col.min_fee_inr / 100000).toFixed(1)}L / yr` : undefined}
          href={getInstitutionProfilePath({ kind: 'college', sections: col.sections, slug: col.slug })}
          imageUrl={normalizeMediaUrl(col.cover_image_url || col.cover_image)}
        />
      );
    }
    if (entry.kind === 'boarding_school' || entry.kind === 'college') {
      const isBs = entry.kind === 'boarding_school';
      return (
        <TicketCard
          key={`rec-${entry.kind}-${entry.id}`}
          id={entry.id}
          slug={entry.slug}
          name={entry.name}
          city={entry.city}
          state={entry.state}
          badge={entry.manual_rank ? `Rank #${entry.manual_rank}` : entry.is_featured ? 'Featured' : 'Recommended'}
          isFeatured={Boolean(entry.is_featured)}
          rankLabel={entry.manual_rank ? `#${entry.manual_rank}` : rankFallback}
          rating={entry.rating}
          viewCount={typeof entry.view_count === 'number' ? entry.view_count : typeof entry.views === 'number' ? entry.views : 0}
          establishedYear={entry.established_year}
          coursesCount={entry.courses_count}
          highestPackageLpa={entry.highest_package_lpa}
          averagePackageLpa={entry.average_package_lpa}
          shortDescription={entry.short_description || `${entry.name} in ${entry.city || 'India'} — verified fees, admissions, and campus overview.`}
          chips={entry.streams?.length ? entry.streams : entry.sections || [isBs ? 'Boarding' : 'College']}
          feeText={entry.annual_fee_inr ? `₹${(entry.annual_fee_inr / 100000).toFixed(1)}L / yr` : undefined}
          href={entry.href || getInstitutionProfilePath({ kind: isBs ? 'boarding_school' : 'college', sections: entry.sections || entry.section, slug: entry.slug, id: entry.id })}
          imageUrl={normalizeMediaUrl(entry.cover_image_url || entry.cover_image)}
        />
      );
    }
    return null;
  };

  const renderTabBar = (active: SectionTab, onChange: (t: SectionTab) => void) => (
    <div className="tb" data-t>
      {TAB_LABELS.map((t) => (
        <button key={t.id} type="button" className={active === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );

  const elig = ELIGIBILITY_RESULTS[eligChoice] || ELIGIBILITY_RESULTS['12'];

  return (
    <>
      <canvas id="zc3" aria-hidden="true"></canvas>
      <div className="vg"></div>
      <div id="sp"></div>

      <SiteHeader
        brandLogoUrl={brandLogoUrl}
        brandName={brandName}
        brandNameColor={siteConfig.logo_name_color || undefined}
        headerBg={siteConfig.theme?.headerBg && siteConfig.theme.headerBg !== '#081734' ? siteConfig.theme.headerBg : undefined}
        headerText={siteConfig.theme?.headerText && siteConfig.theme.headerText !== '#e8f0fb' ? siteConfig.theme.headerText : undefined}
      />

      <div className="jt" ref={jtRef} role="navigation" aria-label="Homepage section navigation">
        <div className="w">
          {[
            ['top', 'Home'],
            ['paths', 'Choose a path'],
            ['boards', 'Boarding Boards'],
            ['journey', 'Journey'],
            ['eligibility', 'Find your path'],
            ['featured', 'Featured'],
            ['recommended', 'Recommended'],
            ['rankings', 'Rankings'],
            ['packages', 'Packages'],
            ['places', 'Locations'],
            ['courses', 'Courses'],
            ['exams', 'Exams'],
            ['scholarships', 'Scholarships'],
            ['why', 'Why us'],
            ['budget', 'Budget'],
            ['blogs', 'Blogs'],
            ['help', 'Counselling'],
            ['faq', 'FAQ'],
          ].map(([secId, label]) => (
            <button
              key={secId}
              type="button"
              data-sec={secId}
              className={`jt-btn ${activeSubNav === secId ? 'active' : ''}`}
              onClick={() => {
                setActiveSubNav(secId);
                subNavLockUntil.current = Date.now() + 850;
                const jt = jtRef.current;
                if (jt) {
                  const btn = jt.querySelector<HTMLButtonElement>(`button[data-sec="${secId}"]`);
                  if (btn) {
                    jt.scrollTo({
                      left: Math.max(0, btn.offsetLeft - (jt.clientWidth - btn.offsetWidth) / 2),
                      behavior: 'smooth',
                    });
                  }
                }
                const root = document.documentElement;
                root.classList.add('aq-go', 'no-snap');
                window.setTimeout(() => root.classList.remove('aq-go', 'no-snap'), 900);
                if (secId === 'top') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  return;
                }
                const nv = document.getElementById('nv');
                const bars = Math.round((nv ? nv.getBoundingClientRect().height : 60) + (jt ? jt.getBoundingClientRect().height : 46));
                const el =
                  secId === 'paths'
                    ? document.getElementById('p-b') || document.getElementById('paths')
                    : secId === 'faq'
                      ? document.getElementById('about') || document.getElementById('faq')
                      : document.getElementById(secId);
                if (el) {
                  el.querySelectorAll('.rv:not(.in), .rl:not(.in), .rr:not(.in), .rz:not(.in)').forEach((node) => {
                    node.classList.add('in');
                  });
                  const rectTop = el.getBoundingClientRect().top + window.scrollY;
                  let y = rectTop - bars;
                  if (secId === 'why') {
                    y = rectTop + Math.max(0, Math.round((el.offsetHeight - window.innerHeight) * 0.78));
                    const zcEl = document.getElementById('zc');
                    const zbgEl = document.getElementById('zbg');
                    if (zcEl) zcEl.style.opacity = '1';
                    if (zbgEl) zbgEl.style.clipPath = 'inset(0% 0% round 0px)';
                  } else if (secId === 'journey') {
                    y = rectTop + 2;
                  }
                  window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
                }
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <main id="main-content">
      <div
        className="hero14 aq-exact-hero"
        id="top"
        style={
          siteConfig.hero_banner_url
            ? {
                backgroundImage: `linear-gradient(180deg, rgba(6,16,38,0.68) 0%, rgba(6,16,38,0.82) 100%), url(${siteConfig.hero_banner_url})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : undefined
        }
      >
        {!siteConfig.hero_banner_url && <ExactHeroBackdrop />}
        <div className="w hw14 aq-exact-hw">
          <div className="hc14">
            <span className="tag14" style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {(content.hero_tag || 'Admissions open 2027–28').slice(0, 45)}
            </span>
            <h1>
              {(content.hero_title || 'Choose the campus that shapes your').slice(0, 55)}{' '}
              <em className="hero-em-arc">
                {(content.hero_title_em || 'future.').slice(0, 22)}
                <svg className="hero-arc-svg" viewBox="0 0 220 14" fill="none" aria-hidden="true">
                  <path d="M3 10.5C58 3.5 152 2.5 217 8.5" stroke="#f97316" strokeWidth="4.5" strokeLinecap="round" />
                </svg>
              </em>
            </h1>
            <p style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {(
                content.hero_subtitle ||
                `Compare verified fees, admission dates and rankings across ${(stats.total_listed || ((stats.management_count || 0) + (stats.engineering_count || 0) + (stats.boarding_school_count || 0))) > 0 ? `${Number(stats.total_listed || ((stats.management_count || 0) + (stats.engineering_count || 0) + (stats.boarding_school_count || 0))).toLocaleString('en-IN')}+` : 'verified'} colleges and boarding schools${stats.cities_count ? ` in ${stats.cities_count} cities` : ' across India'} — then talk to a free counsellor.`
              ).slice(0, 180)}
            </p>
            <form className="hs14" id="hs" role="search" onSubmit={handleHeroSearch}>
              <svg className="sb-ic" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                id="hq"
                type="search"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search college, course, exam or city"
                aria-label="Search"
                autoComplete="off"
              />
              <span className="sb-sep"></span>
              <div className="sb-chips">
                <select
                  aria-label="Category"
                  value={searchSec}
                  onChange={(e) => setSearchSec(e.target.value as SectionTab)}
                  className="sb-b"
                  style={{ cursor: 'pointer', outline: 'none' }}
                >
                  <option value="management">Management</option>
                  <option value="engineering">Engineering</option>
                  <option value="boarding_school">Boarding Schools</option>
                </select>
              </div>
              <button className="sb-go" id="hgo" type="submit">
                <span>Search</span>
              </button>
            </form>
            {smartOpen && searchQ.trim().length > 0 && (
              <div
                style={{
                  marginTop: '10px',
                  background: '#0b1b3a',
                  border: '1px solid rgba(125,211,252,0.28)',
                  borderRadius: '16px',
                  padding: '10px',
                  maxHeight: '340px',
                  overflowY: 'auto',
                  boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
                  position: 'relative',
                  zIndex: 30,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', padding: '0 6px' }}>
                  <span style={{ fontSize: '11px', color: '#7dd3fc', fontWeight: 700, textTransform: 'uppercase' }}>
                    {smartLoading ? 'Searching database...' : `Smart Search (${smartHits.length} results)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSmartOpen(false)}
                    style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '12px', cursor: 'pointer' }}
                  >
                    Close ✕
                  </button>
                </div>
                {!smartLoading && smartNotFound && (
                  <div style={{ padding: '14px 10px', textAlign: 'center', color: '#cbd5e1', fontSize: '13px' }}>
                    No results found in database for &ldquo;{searchQ}&rdquo;.
                  </div>
                )}
                {smartSeoPages.length > 0 && (
                  <div style={{ marginBottom: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {smartSeoPages.map((p) => (
                      <Link
                        key={`seo-${p.id}`}
                        href={p.url_path || '/colleges'}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '999px',
                          background: 'rgba(56,189,248,0.16)',
                          border: '1px solid rgba(56,189,248,0.35)',
                          color: '#bae6fd',
                          fontSize: '11px',
                          fontWeight: 600,
                          textDecoration: 'none',
                        }}
                      >
                        SEO Guide: {p.h1 || p.url_path}
                      </Link>
                    ))}
                  </div>
                )}
                {smartHits.map((h) => (
                  <Link
                    key={`${h.kind}-${h.id}`}
                    href={h.href}
                    onClick={() => setSmartOpen(false)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      color: '#f1f5f9',
                      textDecoration: 'none',
                      borderBottom: '1px solid rgba(255,255,255,0.06)',
                      fontSize: '13px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{h.name}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                        {[h.city, h.state].filter(Boolean).join(', ')} · {h.kind === 'boarding_school' ? 'Boarding School' : (h.sections || []).join(', ') || 'College'}
                      </div>
                    </div>
                    <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                      {h.manual_rank ? `#${h.manual_rank}` : Number(h.rating) > 0 ? `Score ${Number(h.rating).toFixed(1)}` : 'Verified'}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="aq-mobile-girl-wrap" aria-hidden="true">
            <img
              src="/hero/girl-mobile.webp"
              alt=""
              width={540}
              height={507}
              className="aq-mobile-girl-img"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
            <MobileGalaxyOverlay />
          </div>
        </div>
      </div>

      <section id="paths" style={{ padding: 0, minHeight: 0 }}></section>

      <article className="pn" id="p-b">
        <div className="w pn-in">
          <div className="pn-n" data-px="-.12">
            01
          </div>
          <div className="rv pn-hd" style={{ gridColumn: '1/-1', alignSelf: 'end' }}>
            <span className="eb">{content.paths_eyebrow || 'Choose your path'}</span>
            <h2>{content.paths_heading || 'Three routes. One clear way to compare.'}</h2>
          </div>
          <div className="pn-t rl">
            <span className="eb">{content.mgmt_eyebrow || 'Management Colleges'}</span>
            <h3>{content.mgmt_title || 'Programmes built around your career plan.'}</h3>
            <p>
              {content.mgmt_desc ||
                'BBA, MBA and PGDM programmes — compare accreditation, specialisations, fees and the entrance exams each college accepts.'}
            </p>
            <ul className="chk">
              {(content.mgmt_bullets?.length
                ? content.mgmt_bullets
                : [
                    'Course and specialisation filters',
                    'Entrance exams accepted: CAT, CMAT, XAT, MAT',
                    'Placement information, where shared by the institute',
                  ]
              ).map((b: string, i: number) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            <div className="pn-a">
              <Link className="btn" href="/management-colleges">
                Browse management <i>→</i>
              </Link>
              <small>
                {stats.management_count > 0 ? `${stats.management_count} colleges listed` : 'Colleges coming soon'}
              </small>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {['MBA', 'PGDM', 'BBA'].map((deg) => (
                <Link
                  key={deg}
                  href={`/${deg.toLowerCase()}-colleges`}
                  className="px-3 py-1 rounded-full text-xs font-semibold border border-[#1d4ed8]/25 bg-white/80 text-[#0e2140] hover:bg-[#1d4ed8] hover:text-white transition no-underline"
                >
                  {deg} Colleges →
                </Link>
              ))}
            </div>
          </div>
          <div className="pn-v rr">
            <div className="win" role="img" aria-label="Chess queen with connected strategy icons">
              <div className="im im-chess" data-px=".12"></div>
              <svg className="nw" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" style={{ inset: 0, height: '100%' }} data-px=".05">
                <g>
                  <path className="l" d="M200 150L96 205M200 150L132 96M200 150L270 92M200 150L318 168M200 150L312 252M96 205L132 96M270 92L318 168M318 168L312 252" />
                  <circle className="pulse" cx="200" cy="150" r="30" />
                  <circle className="spin" cx="200" cy="150" r="44" />
                  <circle className="spin b" cx="200" cy="150" r="54" />
                  <circle className="c" cx="200" cy="150" r="30" />
                  <path className="e" d="M184 162h32M188 162v-14M200 162v-14M212 162v-14M182 148h36l-18-12z" />
                  <circle className="c" cx="96" cy="205" r="17" />
                  <path className="e" d="M88 213v-8M96 213v-14M104 213v-5" />
                  <circle className="c" cx="132" cy="96" r="17" />
                  <circle className="e" cx="132" cy="96" r="7" />
                  <circle className="e" cx="132" cy="96" r="2" />
                  <circle className="c" cx="270" cy="92" r="17" />
                  <path className="e" d="M262 100l6-8 5 4 6-9" />
                  <circle className="c" cx="318" cy="168" r="17" />
                  <circle className="e" cx="313" cy="166" r="4" />
                  <circle className="e" cx="324" cy="166" r="3" />
                  <path className="e" d="M306 176q7-9 14 0M321 175q4-5 8 0" />
                  <circle className="c" cx="312" cy="252" r="17" />
                  <path className="e" d="M303 256l9-14 9 14zM307 262h10" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </article>

      <article className="pn" id="p-e">
        <div className="w pn-in">
          <div className="pn-n" data-px="-.12">
            02
          </div>
          <div className="pn-t rl">
            <span className="eb">{content.eng_eyebrow || 'Engineering Colleges'}</span>
            <h3>{content.eng_title || 'From entrance exam to the right branch.'}</h3>
            <p>
              {content.eng_desc ||
                'B.Tech, B.E. and diploma programmes with entrance-exam requirements, branch options and approvals in one place.'}
            </p>
            <ul className="chk">
              {(content.eng_bullets?.length
                ? content.eng_bullets
                : [
                    'JEE Main and state CET requirements',
                    'Branch-wise course information',
                    'Fees, location and campus facilities side by side',
                  ]
              ).map((b: string, i: number) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            <div className="pn-a">
              <Link className="btn" href="/engineering-colleges">
                Browse engineering <i>→</i>
              </Link>
              <small>
                {stats.engineering_count > 0 ? `${stats.engineering_count} colleges listed` : 'Colleges coming soon'}
              </small>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {['B.Tech', 'B.E.', 'M.Tech', 'Diploma'].map((deg) => {
                const slugMap: Record<string, string> = {
                  'B.Tech': '/btech-colleges',
                  'B.E.': '/be-colleges',
                  'M.Tech': '/mtech-colleges',
                  Diploma: '/diploma-in-engineering-colleges',
                };
                return (
                  <Link
                    key={deg}
                    href={slugMap[deg] || '/engineering-colleges'}
                    className="px-3 py-1 rounded-full text-xs font-semibold border border-[#1d4ed8]/25 bg-white/80 text-[#0e2140] hover:bg-[#1d4ed8] hover:text-white transition no-underline"
                  >
                    {deg} Colleges →
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="pn-v rr">
            <div className="win eng" role="img" aria-label="Engineering illustration">
              <div className="ly eg-st" data-px=".05">
                <img className="eg-img" src="/images/eng-panel.webp" alt="" width={640} height={800} loading="lazy" decoding="async" draggable={false} />
                <div className="eg-glow"></div>
                <div className="eg-ringw">
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <circle className="r1" cx="50" cy="50" r="48" />
                    <circle className="r2" cx="50" cy="50" r="41" />
                  </svg>
                </div>
                <div className="eg-scan"></div>
                <i className="eg-p" style={{ '--x': '14%', '--s': '3px', '--d': '0s', '--t': '6.5s' } as React.CSSProperties}></i>
                <i className="eg-p" style={{ '--x': '26%', '--s': '2px', '--d': '1.8s', '--t': '7.5s' } as React.CSSProperties}></i>
                <i className="eg-p" style={{ '--x': '38%', '--s': '3px', '--d': '3.1s', '--t': '6s' } as React.CSSProperties}></i>
                <i className="eg-p" style={{ '--x': '52%', '--s': '2px', '--d': '0.8s', '--t': '8s' } as React.CSSProperties}></i>
                <i className="eg-p" style={{ '--x': '63%', '--s': '3px', '--d': '2.4s', '--t': '6.8s' } as React.CSSProperties}></i>
                <i className="eg-p" style={{ '--x': '75%', '--s': '2px', '--d': '4.2s', '--t': '7.2s' } as React.CSSProperties}></i>
                <i className="eg-p" style={{ '--x': '86%', '--s': '3px', '--d': '1.2s', '--t': '6.4s' } as React.CSSProperties}></i>
                <i className="eg-p" style={{ '--x': '45%', '--s': '2px', '--d': '5s', '--t': '7.8s' } as React.CSSProperties}></i>
              </div>
            </div>
          </div>
        </div>
      </article>

      <article className="pn" id="p-bs">
        <div className="w pn-in">
          <div className="pn-n" data-px="-.12">
            03
          </div>
          <div className="pn-t rl">
            <span className="eb">{content.bs_eyebrow || 'Boarding Schools'}</span>
            <h3>{content.bs_title || 'A safe, structured campus away from home.'}</h3>
            <p>
              {content.bs_desc ||
                'CBSE, ICSE and IB residential schools — compare boarding types, grades offered, annual fees and campus facilities.'}
            </p>
            <ul className="chk">
              {(content.bs_bullets?.length
                ? content.bs_bullets
                : [
                    'CBSE, ICSE, IB & IGCSE board filters',
                    'Full, weekly and day boarding options',
                    'Annual fees, campus area and student-teacher ratio',
                  ]
              ).map((b: string, i: number) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            <div className="pn-a">
              <Link className="btn" href="/boarding-schools">
                Browse boarding schools <i>→</i>
              </Link>
              <small>
                {stats.boarding_school_count > 0 ? `${stats.boarding_school_count} schools listed` : 'Schools coming soon'}
              </small>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {['CBSE', 'ICSE', 'IB', 'IGCSE', 'State'].map((brd) => (
                <Link
                  key={brd}
                  href={`/${brd.toLowerCase()}-boarding-schools`}
                  className="px-3 py-1 rounded-full text-xs font-semibold border border-[#0d9488]/30 bg-white/80 text-[#0e2140] hover:bg-[#0d9488] hover:text-white transition no-underline"
                >
                  {brd} Boarding →
                </Link>
              ))}
            </div>
          </div>
          <div className="pn-v rr">
            <div className="win bsc" role="img" aria-label="Boarding school campus">
              <div className="ly" data-px=".05">
                <img className="bs-img" src="/images/bs-panel.webp" alt="" width={540} height={304} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} draggable={false} />
                <div className="bs-tint" style={{ position: 'absolute', inset: 0 }}></div>
                <div className="bs-glow"></div>
              </div>
            </div>
          </div>
        </div>
      </article>

      <section id="boards" className="py-10 sm:py-14 bg-gradient-to-b from-[#f4f8ff] via-white to-[#eef5ff] border-y border-[#dbeafe]">
        <div className="w mb-6 sm:mb-7 flex flex-col items-center text-center sm:items-end sm:text-left sm:flex-row justify-between gap-3 sm:gap-4">
          <div className="w-full sm:w-auto min-w-0">
            <span className="inline-block px-3 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8] mb-2">
              Boarding School Boards
            </span>
            <h2
              className="text-xl sm:text-3xl font-extrabold text-[#0b1e4d] m-0 leading-tight"
              style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
            >
              Explore Boarding Schools by Affiliation Board
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1.5 mb-0 px-2 sm:px-0">
              Select any curriculum board to explore State Wise &amp; City Wise verified residential schools across India.
            </p>
          </div>
          <Link
            href="/affiliated/cbse/state"
            className="inline-flex items-center gap-2 px-4 py-1.5 sm:py-2 rounded-full bg-[#0b1e4d] hover:bg-[#1d4ed8] text-white text-[11px] sm:text-xs font-bold transition no-underline shrink-0 self-center sm:self-end"
          >
            View All Boards &rarr;
          </Link>
        </div>

        <div className="aq-marquee px-2 sm:px-0" id="hx-boards">
          <div className="aq-marquee-track-left">
            {(() => {
              const base = (boardingBoards.length > 0 ? boardingBoards : []).slice(0, 12);
              const loopBoards = base.length > 0 && base.length < 6 ? [...base, ...base, ...base] : [...base, ...base];
              return loopBoards.map((b, idx) => {
                const isClone = idx >= base.length;
                return (
                <div
                  key={`${b.slug}-${idx}`}
                  aria-hidden={isClone || undefined}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).closest('.aq-marquee')?.classList.add('is-paused');
                  }}
                  onTouchStart={(e) => {
                    (e.currentTarget as HTMLElement).closest('.aq-marquee')?.classList.add('is-paused');
                  }}
                  onClick={(e) => {
                    (e.currentTarget as HTMLElement).closest('.aq-marquee')?.classList.add('is-paused');
                  }}
                  className="shrink-0 w-[224px] sm:w-[285px] rounded-2xl bg-gradient-to-br from-white via-[#f8fbff] to-[#ebf3ff] border border-[#bfdbfe] hover:border-[#1d4ed8] p-4 sm:p-5 shadow-sm hover:shadow-xl hover:shadow-[#1d4ed8]/10 transition-all duration-300 flex flex-col justify-between gap-3 sm:gap-4 cursor-pointer text-center sm:text-left"
                >
                  <div className="block">
                    <div className="flex flex-wrap items-center justify-center sm:justify-between gap-1.5 sm:gap-2">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#1d4ed8]">
                        Affiliated Board
                      </span>
                      <span className="text-[11px] sm:text-xs font-extrabold text-[#1d4ed8]">
                        {b.count > 0 ? `${b.count} Schools` : 'Explore'}
                      </span>
                    </div>
                    <h3
                      className="text-[15px] sm:text-xl font-extrabold text-[#0b1e4d] hover:text-[#1d4ed8] transition-colors mt-2.5 sm:mt-3 mb-1 leading-snug break-words"
                      style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                    >
                      <Link href={`/affiliated/${b.slug}/state`} tabIndex={isClone ? -1 : undefined} className="no-underline text-inherit hover:text-[#1d4ed8]">
                        {b.name} Boarding Schools
                      </Link>
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#4d6288] m-0 leading-relaxed">
                      State-wise &amp; city-wise {b.name} residential campuses
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#dbeafe]">
                    <Link
                      href={`/affiliated/${b.slug}/state`}
                      tabIndex={isClone ? -1 : undefined}
                      aria-label={`State Wise ${b.name} Boarding Schools`}
                      className="flex-1 text-center px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0b1e4d] hover:bg-[#1d4ed8] text-white text-[10.5px] sm:text-[11px] font-bold transition no-underline whitespace-nowrap"
                    >
                      State Wise &rarr;
                    </Link>
                    <Link
                      href={`/affiliated/${b.slug}/city`}
                      tabIndex={isClone ? -1 : undefined}
                      aria-label={`City Wise ${b.name} Boarding Schools`}
                      className="flex-1 text-center px-2.5 sm:px-3 py-1.5 rounded-lg bg-white hover:bg-[#eff6ff] text-[#0b1e4d] border border-[#bfdbfe] text-[10.5px] sm:text-[11px] font-bold transition no-underline whitespace-nowrap"
                    >
                      City Wise &rarr;
                    </Link>
                  </div>
                </div>
                );
              });
            })()}
          </div>
        </div>
      </section>

      <section id="journey" className="pin alt" data-pin>
        <div className="stick">
          <div className="w jr">
            {(() => {
              const defaultSteps = [
                { step: 'Step 1', title: 'Discover', desc: 'Choose a category, then a state and city. Read verified overviews, facilities and photos.' },
                { step: 'Step 2', title: 'Compare', desc: 'Place institutions side by side on fees, location, accreditation and entrance exams.' },
                { step: 'Step 3', title: 'Shortlist', desc: 'Narrow down to a few that suit your budget and goals. Save favourites with a click.' },
                { step: 'Step 4', title: 'Apply', desc: 'Send enquiries from one place. Keep documents ready for counselling and admission rounds.' },
                { step: 'Step 5', title: 'Join', desc: 'Confirm the fee structure and key dates directly with the institution and begin term.' },
              ];
              const customSteps = Array.isArray(siteConfig.journey_steps) ? siteConfig.journey_steps : [];
              const steps = defaultSteps.map((def, idx) => ({
                step: (customSteps[idx]?.step || '').trim() || def.step,
                title: (customSteps[idx]?.title || '').trim() || def.title,
                desc: (customSteps[idx]?.desc || '').trim() || def.desc,
              }));
              const jHead = secHead('journey', 'Your admission journey', 'From first search to first day.', 'Five clear steps from exploring options to joining your chosen campus.');
              return (
                <>
                  <div>
                    <span className="eb">{siteConfig.journey_eyebrow || jHead.eb}</span>
                    <h2>{siteConfig.journey_heading || jHead.title}</h2>
                    <p className="sub">{siteConfig.journey_desc || jHead.sub}</p>
                    <div className="rail"><i id="railf"></i></div>
                    <ol className="dots">
                      {steps.map((s, idx) => (
                        <li
                          key={`${idx}-${s.title}`}
                          className={idx <= activeJourneyStep ? 'on' : ''}
                        >
                          <button
                            type="button"
                            onClick={() => handleJourneyStepSelect(idx)}
                          >
                            {s.title}
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="jr-r">
                    <div className="bn" id="jrn">
                      0{activeJourneyStep + 1}
                    </div>
                    {steps.map((s, idx) => (
                      <article
                        key={`${idx}-${s.title}`}
                        className={`st ${activeJourneyStep === idx ? 'on' : activeJourneyStep > idx ? 'p' : ''}`}
                      >
                        <small>{s.step}</small>
                        <h3>{s.title}</h3>
                        <p>{s.desc}</p>
                      </article>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </section>

      <section id="eligibility" className="hxs aq-leaf-sec">
        <div className="aq-leaf-blob aq-leaf-blob-l" aria-hidden="true" />
        <div className="aq-leaf-blob aq-leaf-blob-r" aria-hidden="true" />
        <canvas className="hx-net" data-m="net" aria-hidden="true"></canvas>
        <div className="w">
          <div className="aq-leaf-head rv">
            <span className="eb">{siteConfig.eligibility_eyebrow || 'Find your path'}</span>
            <h2>{siteConfig.eligibility_heading || 'Where are you starting from?'}</h2>
            <p className="sub">
              {siteConfig.eligibility_desc ||
                'Choose your current academic stage to unlock curated institutions, entrance exams, and fee filters.'}
            </p>
          </div>
          <div className="aq-leaf-grid" role="radiogroup" aria-label="Academic stage">
            {[
              {
                id: '10',
                tone: 'navy',
                badge: 'Foundation',
                title: 'Class 10 & Foundation',
                desc: 'Compare senior secondary & residential boarding campuses across CBSE, ICSE and IB.',
                cta: 'Explore Foundation',
                img: '/images/bs-panel.webp',
                to: '/boarding-schools',
              },
              {
                id: '12',
                tone: 'sapphire',
                badge: 'Undergraduate',
                title: 'Class 12 & Diploma',
                desc: 'Filter B.Tech, B.E. and BBA colleges by JEE Main, CET cutoffs, branches and fees.',
                cta: 'Explore UG Colleges',
                img: '/images/eng-panel.webp',
                to: '/engineering-colleges',
              },
              {
                id: 'grad',
                tone: 'teal',
                badge: 'Postgraduate',
                title: 'MBA & PGDM',
                desc: 'Compare CAT, XAT, CMAT and MAT business schools by ROI, packages and cities.',
                cta: 'Explore B-Schools',
                img: '/cities/mumbai.jpg',
                to: '/management-colleges',
              },
              {
                id: 'bs',
                tone: 'indigo',
                badge: 'Residential',
                title: 'Boarding Schools',
                desc: 'Verified hill-station and metro residential schools with 24×7 hostel care & sports.',
                cta: 'Explore Boarding',
                img: '/cities/bengaluru.jpg',
                to: '/boarding-schools',
              },
            ].map((opt, idx) => {
              const customCard = (siteConfig.eligibility_cards || {})[opt.id] || {};
              const cardTitle = customCard.title || opt.title;
              const cardBadge = customCard.badge || opt.badge;
              const cardDesc = customCard.desc || opt.desc;
              const cardCta = customCard.cta || opt.cta;
              const active = eligChoice === opt.id;
              return (
                <div
                  key={opt.id}
                  role="radio"
                  aria-checked={active}
                  tabIndex={0}
                  onClick={() => setEligChoice(opt.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setEligChoice(opt.id);
                    }
                  }}
                  className={`aq-leaf-card aq-tone-${opt.tone} ${active ? 'is-active' : ''}`}
                  style={{ ['--li' as any]: idx }}
                >
                  <div className="aq-leaf-media">
                    <img src={opt.img} alt={cardTitle} width={320} height={180} loading="lazy" decoding="async" />
                    <span className="aq-leaf-pill">{cardBadge}</span>
                  </div>
                  <div className="aq-leaf-body">
                    <h3>{cardTitle}</h3>
                    <p>{cardDesc}</p>
                    <Link
                      href={opt.to}
                      className="aq-leaf-cta"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {cardCta}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          {(() => {
            const customRes = (siteConfig.eligibility_results || {})[eligChoice] || {};
            const resBadge = customRes.badge || elig.badge;
            const resTitle = customRes.title || elig.title;
            const resDesc = customRes.desc || elig.desc;
            return (
              <div className="aq-elig-summary rv">
                <div className="aq-elig-sum-copy">
                  <span className="eb">{resBadge}</span>
                  <h3>{resTitle}</h3>
                  <p>{resDesc}</p>
                  <div className="pl elig-pills">
                    {elig.pills.map((p) => (
                      <span key={p}>{p}</span>
                    ))}
                  </div>
                </div>
                <Link className="btn aq-elig-sum-btn" href={elig.to}>
                  {siteConfig.eligibility_cta_label || 'Explore matching options'} <i>→</i>
                </Link>
              </div>
            );
          })()}
        </div>
      </section>

      <section id="featured" data-hx="featured">
        <div className="feat-ambient-layer" aria-hidden="true">
          <span className="feat-cloud-orb feat-cloud-orb-1" />
          <span className="feat-cloud-orb feat-cloud-orb-2" />
          <span className="feat-cloud-orb feat-cloud-orb-3" />
        </div>
        <div className="w">
          {(() => {
            const head = secHead(
              'featured',
              'Curated Spotlight',
              'Featured Campuses',
              'Explore handpicked institutions verified for academics, campus life, transparent fees, and strong placement outcomes.'
            );
            const total = featuredItems.length;
            const activeIdx = total > 0 ? ((featCenterIdx % total) + total) % total : 0;
            const activeEntry = total > 0 ? featuredItems[activeIdx] : null;
            const activeObj = activeEntry
              ? activeEntry.boarding_school_detail || activeEntry.boarding_school_data || activeEntry.college_detail || activeEntry.college_data || activeEntry
              : null;
            const activeCity = [activeObj?.city, activeObj?.state].filter(Boolean).join(', ');
            const activeFeeVal =
              activeObj?.annual_fee_min_inr || activeObj?.min_fee_inr || activeEntry?.annual_fee_inr;
            const activeFeeStr = activeFeeVal ? `₹${(Number(activeFeeVal) / 100000).toFixed(1)}L/yr` : '';

            const visibleOffsets = total >= 5 ? [-2, -1, 0, 1, 2] : total === 4 ? [-1, 0, 1, 2] : total === 3 ? [-1, 0, 1] : total === 2 ? [0, 1] : [0];

            return (
              <>
                <div className="aq-artfy-head rv">
                  <div>
                    <span className="eb feat-eyebrow">{head.eb}</span>
                    <h2 className="aq-artfy-title">
                      Explore into
                      <span className="aq-artfy-title-line2">excellence with our</span>
                      <span className="aq-script-accent">featured campuses</span>
                    </h2>
                  </div>
                  <div className="aq-artfy-subwrap">
                    <p className="aq-artfy-sub">{head.sub}</p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 w-full min-w-0">
                      <div className="feat-tab-row" role="tablist" aria-label="Featured categories" style={{ margin: 0 }}>
                        {TAB_LABELS.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            role="tab"
                            aria-selected={featTab === t.id}
                            className={`feat-tab-btn ${featTab === t.id ? 'on' : ''}`}
                            onClick={() => setFeatTab(t.id)}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                      <Link
                        className="feat-glass-cta"
                        href={
                          featTab === 'boarding_school'
                            ? '/featured-boarding-schools'
                            : featTab === 'management'
                              ? '/featured-management-colleges'
                              : '/featured-engineering-colleges'
                        }
                      >
                        <span>{featTab === 'boarding_school' ? 'View Featured Schools' : 'View Featured Colleges'}</span>
                        <i aria-hidden="true">→</i>
                      </Link>
                    </div>
                  </div>
                </div>

                {total > 0 ? (
                  <>
                    <div
                      className="aq-artfy-stage"
                      onMouseEnter={() => setFeatHoverPaused(true)}
                      onMouseLeave={() => setFeatHoverPaused(false)}
                      onTouchStart={(e) => {
                        featTouchStartX.current = e.touches[0]?.clientX ?? null;
                        setFeatHoverPaused(true);
                      }}
                      onTouchEnd={(e) => {
                        const startX = featTouchStartX.current;
                        const endX = e.changedTouches[0]?.clientX ?? null;
                        if (startX !== null && endX !== null && Math.abs(endX - startX) > 32) {
                          setFeatCenterIdx((prev) =>
                            endX < startX ? (prev + 1) % total : (prev - 1 + total) % total
                          );
                        }
                        featTouchStartX.current = null;
                        window.setTimeout(() => setFeatHoverPaused(false), 1600);
                      }}
                    >
                      {featuredItems.map((entry, idx) => {
                        let offset = idx - activeIdx;
                        if (total > 2) {
                          if (offset > total / 2) offset -= total;
                          if (offset < -total / 2) offset += total;
                        }
                        const absOff = Math.abs(offset);
                        const isVisible = absOff <= 2;
                        const bs = entry.boarding_school_detail || entry.boarding_school_data;
                        const col = entry.college_detail || entry.college_data;
                        const isBs = Boolean(bs || entry.kind === 'boarding_school' || entry.section === 'boarding_school');
                        const baseObj = bs || col || entry;
                        const matchedFull = isBs
                          ? schools.find((s: any) => s.id === baseObj?.id || s.slug === baseObj?.slug)
                          : colleges.find((c: any) => c.id === baseObj?.id || c.slug === baseObj?.slug);
                        const obj = matchedFull ? { ...baseObj, ...matchedFull } : baseObj;
                        const name = obj?.name || 'Featured Campus';
                        const cityState = [obj?.city, obj?.state].filter(Boolean).join(', ');
                        const imgUrl = normalizeMediaUrl(obj?.cover_image_url || obj?.cover_image);
                        const href = bs
                          ? `/boarding-school/${bs.slug}`
                          : col
                            ? getInstitutionProfilePath({ kind: 'college', sections: col.sections, slug: col.slug })
                            : entry.href || getInstitutionProfilePath({ kind: isBs ? 'boarding_school' : 'college', sections: entry.sections || entry.section, slug: entry.slug, id: entry.id });
                        const feeVal = bs?.annual_fee_min_inr || col?.min_fee_inr || obj?.min_fee_inr || obj?.annual_fee_min_inr || entry.annual_fee_inr;
                        const feeStr = feeVal ? `₹${(Number(feeVal) / 100000).toFixed(1)}L/yr` : '';
                        const ratingVal = Number(obj?.rating ?? obj?.avg_rating ?? entry?.rating ?? 0);
                        const ratingStr = ratingVal > 0 ? ratingVal.toFixed(1) : '';
                        const highPkg = obj?.highest_package_lpa || obj?.highest_package;
                        const avgPkg = obj?.average_package_lpa || obj?.average_package;
                        const rawDesc = String(obj?.short_description || obj?.tagline || obj?.description || '')
                          .replace(/<[^>]+>/g, ' ')
                          .replace(/\s+/g, ' ')
                          .trim();
                        const desc = rawDesc || `Verified ${isBs ? 'residential school' : 'institution'} in ${[obj?.city, obj?.state].filter(Boolean).join(', ') || 'India'} with transparent fees and admissions.`;
                        const step1 = viewportWidth < 640 ? 84 : viewportWidth < 1024 ? 170 : 268;
                        const step2 = viewportWidth < 640 ? 72 : viewportWidth < 1024 ? 152 : 255;
                        const tx = offset * (absOff >= 2 ? step2 : step1);
                        const scale = offset === 0 ? 1 : absOff === 1 ? 0.84 : isVisible ? 0.7 : 0.58;
                        const rotY = offset === 0 ? 0 : offset < 0 ? (absOff === 1 ? 14 : 22) : (absOff === 1 ? -14 : -22);
                        const zIdx = isVisible ? 30 - absOff * 8 : 0;
                        const opacity = !isVisible ? 0 : offset === 0 ? 1 : absOff === 1 ? 0.92 : 0.78;

                        return (
                          <Link
                            key={`artfy-${featTab}-${idx}`}
                            href={href}
                            tabIndex={offset === 0 ? undefined : -1}
                            aria-hidden={offset !== 0 ? true : undefined}
                            onClick={(e) => {
                              if (offset !== 0) {
                                e.preventDefault();
                                setFeatCenterIdx(idx);
                              }
                            }}
                            className={`aq-artfy-card ${offset === 0 ? 'is-center' : ''}`}
                            style={{
                              transform: `translate3d(${tx}px, ${absOff * 6}px, ${-absOff * 45}px) scale(${scale}) rotateY(${rotY}deg)`,
                              transition: isVisible
                                ? 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 650ms ease'
                                : 'none',
                              zIndex: zIdx,
                              opacity,
                              visibility: isVisible ? 'visible' : 'hidden',
                              pointerEvents: isVisible ? 'auto' : 'none',
                            }}
                          >
                            <div className="w-full h-full flex flex-col bg-white rounded-[inherit] overflow-hidden">
                              {/* Top Unobstructed Campus Photo */}
                              <div className="relative w-full h-[42%] sm:h-[52%] bg-[#dbeafe] overflow-hidden shrink-0">
                                <img
                                  src={imgUrl || (isBs ? '/images/bs-panel.webp' : '/images/eng-panel.webp')}
                                  alt={`${name} campus`}
                                  width={355}
                                  height={240}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover block"
                                  onError={(e) => {
                                    const img = e.currentTarget;
                                    if (img.dataset.fallbackApplied) return;
                                    img.dataset.fallbackApplied = '1';
                                    img.src = isBs ? '/images/bs-panel.webp' : '/images/eng-panel.webp';
                                  }}
                                />
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: 12,
                                    left: 12,
                                    padding: '4px 12px',
                                    borderRadius: 999,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    background: 'rgba(11,30,77,0.85)',
                                    color: '#ffffff',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {entry.badge || 'Featured'} · Explore
                                </span>
                                {ratingStr && (
                                  <span
                                    style={{
                                      position: 'absolute',
                                      top: 12,
                                      right: 12,
                                      padding: '4px 10px',
                                      borderRadius: 999,
                                      fontSize: 11,
                                      fontWeight: 800,
                                      background: 'rgba(254, 249, 195, 0.96)',
                                      color: '#854d0e',
                                      border: '1px solid #facc15',
                                      boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    ★ {ratingStr}
                                  </span>
                                )}
                              </div>

                              {/* Bottom Crisp White Details Area (shown on all cards) */}
                              <div className="flex-1 p-3 sm:p-4 flex flex-col justify-between bg-white text-center sm:text-left min-w-0 overflow-hidden">
                                <div className="min-w-0">
                                  <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-1 sm:gap-2">
                                    <h3 className="text-[13px] sm:text-base font-bold leading-snug line-clamp-1 m-0 w-full text-center sm:text-left" style={{ color: '#0b1e4d' }}>
                                      {name}
                                    </h3>
                                    {ratingStr && (
                                      <span
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold shrink-0"
                                        style={{ background: '#fef9c3', color: '#854d0e', border: '1px solid #facc15' }}
                                      >
                                        ★ {ratingStr}
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-1 text-[9.5px] sm:text-[10px] font-bold">
                                    <span className="px-2 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8]">
                                      {isBs ? (obj?.boards?.[0] || 'Boarding') : (obj?.top_courses?.[0] || obj?.sections?.[0] || 'Campus')}
                                    </span>
                                    {highPkg ? (
                                      <span className="px-2 py-0.5 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[#047857]">
                                        Highest: {String(highPkg).includes('LPA') || String(highPkg).includes('₹') ? highPkg : `₹${highPkg} LPA`}
                                      </span>
                                    ) : avgPkg ? (
                                      <span className="px-2 py-0.5 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[#047857]">
                                        Avg: {String(avgPkg).includes('LPA') || String(avgPkg).includes('₹') ? avgPkg : `₹${avgPkg} LPA`}
                                      </span>
                                    ) : obj?.established_year ? (
                                      <span className="px-2 py-0.5 rounded-full bg-[#f0fdfa] border border-[#99f6e4] text-[#0f766e]">
                                        Est. {obj.established_year}
                                      </span>
                                    ) : null}
                                    {obj?.ownership && (
                                      <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700">
                                        {obj.ownership}
                                      </span>
                                    )}
                                    <span
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full"
                                      style={{ background: 'linear-gradient(135deg, #0b1e4d 0%, #1d4ed8 100%)', color: '#ffffff' }}
                                    >
                                      {(obj?.view_count ?? obj?.views ?? 0).toLocaleString('en-IN')} views
                                    </span>
                                  </div>
                                  <p className="mt-1.5 text-[10.5px] sm:text-[11.5px] leading-snug line-clamp-2 m-0 px-1 sm:px-0" style={{ color: '#334e7b' }}>
                                    {desc}
                                  </p>
                                </div>
                                <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center sm:justify-between gap-1.5 sm:gap-2">
                                  <div className="min-w-0 max-w-full">
                                    <div className="text-[10.5px] sm:text-[11px] font-semibold truncate" style={{ color: '#1e3a8a' }}>{cityState || 'India'}</div>
                                    {feeStr && <div className="text-[11px] sm:text-xs font-bold" style={{ color: '#0d5c56' }}>{feeStr}</div>}
                                  </div>
                                  <div className="flex items-center justify-center gap-2 shrink-0">
                                    {offset === 0 ? (
                                      <span
                                        role="button"
                                        tabIndex={0}
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          window.location.href = `${href}?enquire=1`;
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            window.location.href = `${href}?enquire=1`;
                                          }
                                        }}
                                        className="inline-flex items-center min-h-[28px] px-3 py-1.5 rounded-full border border-[#bfdbfe] bg-[#eff6ff] text-[10.5px] font-bold text-[#1d4ed8] hover:bg-[#dbeafe] transition cursor-pointer"
                                      >
                                        Enquire
                                      </span>
                                    ) : (
                                      <span
                                        aria-hidden="true"
                                        className="inline-flex items-center px-2.5 py-1 rounded-full border border-[#bfdbfe] bg-[#eff6ff] text-[10.5px] font-bold text-[#1d4ed8]"
                                      >
                                        Enquire
                                      </span>
                                    )}
                                    <span
                                      className="inline-flex items-center min-h-[28px] px-3 py-1.5 rounded-full text-[10.5px] font-bold"
                                      style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }}
                                    >
                                      View Profile →
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    {total > 1 && (
                      <div className="flex flex-col items-center">
                        <div className="aq-artfy-pill-bar">
                          <button
                            type="button"
                            className="aq-artfy-pill-arrow"
                            aria-label="Previous featured campus"
                            onClick={() => setFeatCenterIdx((prev) => (prev - 1 + total) % total)}
                          >
                            ←
                          </button>
                          <div className="flex items-center gap-3 min-w-0 px-1">
                            <img
                              src={normalizeMediaUrl(activeObj?.cover_image_url || activeObj?.cover_image) || '/images/eng-panel.webp'}
                              alt=""
                              width={40}
                              height={40}
                              loading="lazy"
                              decoding="async"
                              className="w-10 h-10 rounded-full object-cover border border-white/30 shrink-0"
                            />
                            <div className="min-w-0 max-w-[200px]">
                              <div className="text-xs font-bold text-white truncate">{activeObj?.name || 'Featured Campus'}</div>
                              <div className="text-[11px] text-white/75 truncate">{[activeCity, activeFeeStr].filter(Boolean).join(' · ') || 'Verified Campus'}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="aq-artfy-pill-arrow"
                            aria-label="Next featured campus"
                            onClick={() => setFeatCenterIdx((prev) => (prev + 1) % total)}
                          >
                            →
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center justify-center gap-1.5">
                          {featuredItems.slice(0, 8).map((_, dotIdx) => (
                            <button
                              key={dotIdx}
                              type="button"
                              aria-label={`Select featured ${dotIdx + 1}`}
                              onClick={() => setFeatCenterIdx(dotIdx)}
                              className="h-8 min-w-[32px] px-1.5 inline-flex items-center justify-center cursor-pointer"
                            >
                              <span
                                className={`h-1.5 rounded-full transition-all block ${
                                  activeIdx === dotIdx ? 'w-5 bg-[#1d4ed8]' : 'w-1.5 bg-[#93c5fd]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="empty">No featured institutions in this tab yet.</div>
                )}
              </>
            );
          })()}
        </div>
      </section>

      <section id="recommended" className="alt">
        <div className="w">
          <div className="hd rv">
            <div>
              <span className="eb">{secHead('recommended', 'Recommended', 'Recommended for you', 'Top-rated institutions taking admissions right now.').eb}</span>
              {renderSteppedTitle(secHead('recommended', 'Recommended', 'Recommended for you', 'Top-rated institutions taking admissions right now.').title)}
              <p className="sub">{secHead('recommended', 'Recommended', 'Recommended for you', 'Top-rated institutions taking admissions right now.').sub}</p>
            </div>
            <Link className="btn o" href={recTab === 'boarding_school' ? '/boarding-schools' : recTab === 'management' ? '/management-colleges' : '/engineering-colleges'}>
              View all {recTab === 'boarding_school' ? 'Boarding Schools' : recTab === 'engineering' ? 'Engineering' : 'Management'} →
            </Link>
          </div>
          {renderTabBar(recTab, setRecTab)}
          <div className="gr">
            {recommendedItems.length > 0 ? (
              recommendedItems.map((item) => renderSectionEntryCard(item))
            ) : (
              <div className="empty" style={{ gridColumn: '1 / -1' }}>
                No recommended listings in this category yet.
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="rankings" className="alt" data-hx="rankings">
        <div className="w">
          <div className="hd rv">
            <div>
              <span className="eb">{secHead('rankings', 'Best in India', 'Best Boarding Schools & Colleges in India', 'Ranked by profile completeness, verified rating, results and popularity across India.').eb}</span>
              {renderSteppedTitle(secHead('rankings', 'Best in India', 'Best Boarding Schools & Colleges in India', 'Ranked by profile completeness, verified rating, results and popularity across India.').title)}
              <p className="sub">{secHead('rankings', 'Best in India', 'Best Boarding Schools & Colleges in India', 'Ranked by profile completeness, verified rating, results and popularity across India.').sub}</p>
            </div>
            <Link className="btn o" href={rankTab === 'boarding_school' ? '/top-schools' : rankTab === 'management' ? '/management-colleges' : '/engineering-colleges'}>
              Best {rankTab === 'boarding_school' ? 'Boarding Schools' : rankTab === 'engineering' ? 'Engineering Colleges' : 'Management Colleges'} in India →
            </Link>
          </div>
          {renderTabBar(rankTab, setRankTab)}
          <div className="gr">
            {rankingItems.length > 0 ? (
              rankingItems.map((item, idx) => renderSectionEntryCard(item, `#${idx + 1}`))
            ) : (
              <div className="empty" style={{ gridColumn: '1 / -1' }}>
                No ranked listings published for this category yet.
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="packages" data-hx="packages" className="hxs alt">
        <canvas className="hx-net" data-m="rise" aria-hidden="true"></canvas>
        <div className="w">
          <div className="hd" style={{ marginBottom: '26px', alignItems: 'center' }}>
            <div>
              <span className="eb">Placements</span>
              {renderSteppedTitle('Highest packages', 'hx-pk')}
              <p className="sub">Top institutions by highest placement package reported.</p>
            </div>
            <Link className="btn o" href="/colleges?ordering=-highest_package_lpa" style={{ position: 'static', alignSelf: 'center', margin: 0 }}>
              View all packages →
            </Link>
          </div>
          <div className="gr">
            {(homepage?.top_packages || []).length > 0 ? (
              (homepage.top_packages as any[]).slice(0, 3).map((p: any, idx: number) => (
                <TicketCard
                  key={p.id}
                  id={p.id}
                  slug={p.slug}
                  name={p.name}
                  city={p.city}
                  state={p.state}
                  badge={p.ownership || 'College'}
                  rankLabel={`#${idx + 1}`}
                  rating={p.rating}
                  viewCount={typeof p.view_count === 'number' ? p.view_count : typeof p.views === 'number' ? p.views : 0}
                  establishedYear={p.established_year}
                  coursesCount={p.courses_count}
                  highestPackageLpa={p.highest_package_lpa}
                  averagePackageLpa={p.average_package_lpa}
                  shortDescription={p.short_description || `${p.name} in ${p.city || 'India'} — top placement outcomes and verified programmes.`}
                  chips={p.top_courses?.length ? p.top_courses : p.streams || ['Placements']}
                  feeText={`₹${p.highest_package_lpa} LPA`}
                  href={getInstitutionProfilePath({ kind: 'college', sections: p.sections, slug: p.slug })}
                  imageUrl={normalizeMediaUrl(p.cover_image_url || p.cover_image)}
                />
              ))
            ) : (
              <div className="empty" style={{ gridColumn: '1 / -1' }}>
                Placement package data will appear here once institutions are added.
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="places" data-hx="places" className="hxs">
        <canvas className="hx-net" data-m="orbs" aria-hidden="true"></canvas>
        <div className="w">
          <div className="hd">
            <div>
              <span className="eb">{secHead('locations', 'Explore', 'Colleges by location', 'Pick a city or state. Each group reflects live database counts.').eb}</span>
              {renderSteppedTitle(secHead('locations', 'Explore', 'Colleges by location', 'Pick a city or state. Each group reflects live database counts.').title, 'hx-pt')}
              <p className="sub">{secHead('locations', 'Explore', 'Colleges by location', 'Pick a city or state. Each group reflects live database counts.').sub}</p>
            </div>
            <Link
              className="btn o"
              href={
                locTab === 'boarding_school'
                  ? '/boarding-schools'
                  : locTab === 'management'
                    ? '/management-colleges'
                    : '/engineering-colleges'
              }
            >
              Explore {locTab === 'boarding_school' ? 'Boarding Schools' : locTab === 'management' ? 'Management' : 'Engineering'} →
            </Link>
          </div>
          {renderTabBar(locTab, setLocTab)}
          <div className="hx-grp" data-g="city">
            <h3>Popular cities</h3>
            {(() => {
              const customCityImages: Record<string, string> = homepage?.content?.city_images || {};
              const cityPhotos: Record<string, string> = {
                mumbai: '/cities/mumbai.jpg',
                bengaluru: '/cities/bengaluru.jpg',
                bangalore: '/cities/bengaluru.jpg',
                hyderabad: '/cities/hyderabad.jpg',
                'ranga reddy': '/cities/hyderabad.jpg',
                delhi: '/cities/delhi.jpg',
                'new delhi': '/cities/delhi.jpg',
                pune: '/cities/pune.jpg',
                chennai: '/cities/chennai.jpg',
                lucknow: '/cities/lucknow.jpg',
                indore: '/cities/indore.jpg',
                bhopal: '/cities/bhopal.jpg',
                jaipur: '/cities/jaipur.jpg',
                kolkata: '/cities/kolkata.jpg',
                noida: '/cities/noida.jpg',
                'greater noida': '/cities/greater-noida.jpg',
                ghaziabad: '/cities/ghaziabad.jpg',
                meerut: '/cities/meerut.jpg',
                visakhapatnam: '/states/andhra-pradesh.jpg',
                guntur: '/cities/guntur.jpg',
                mangaluru: '/cities/mangaluru.jpg',
                prayagraj: '/cities/prayagraj.jpg',
                gwalior: '/cities/gwalior.jpg',
                kanpur: '/cities/kanpur.jpg',
              };
              const fallbackPool = [
                '/cities/mumbai.jpg',
                '/cities/bengaluru.jpg',
                '/cities/delhi.jpg',
                '/cities/jaipur.jpg',
                '/cities/kolkata.jpg',
                '/cities/hyderabad.jpg',
                '/cities/pune.jpg',
              ];
              const cities: any[] = (
                (homepage?.places?.cities_by_section?.[locTab]?.length
                  ? homepage.places.cities_by_section[locTab]
                  : homepage?.places?.cities) || []
              ).slice(0, 14);
              const loopCities = cities.length > 0 ? [...cities, ...cities] : [];
              return (
                <div className="aq-marquee" id="hx-city">
                  <div className="aq-marquee-track-left">
                    {loopCities.map((c: any, idx: number) => {
                      const isClone = idx >= cities.length;
                      const cName = String(c.city || '');
                      const img =
                        customCityImages[cName] ||
                        customCityImages[cName.toLowerCase()] ||
                        cityPhotos[cName.toLowerCase()] ||
                        fallbackPool[idx % fallbackPool.length];
                      const cityHref = getLocationHref({
                        mode: locTab === 'boarding_school' ? 'boarding_school' : 'colleges',
                        section: locTab === 'boarding_school' ? undefined : locTab,
                        city: cName,
                      });
                      const locTypeLabel = locTab === 'boarding_school' ? 'boarding schools' : `${locTab} colleges`;
                      return (
                        <Link
                          key={`${c.city}-${locTab}-${idx}`}
                          aria-hidden={isClone || undefined}
                          tabIndex={isClone ? -1 : undefined}
                          className="aq-city-card"
                          href={cityHref}
                        >
                          <img src={img} alt={`${c.city} ${locTypeLabel}`} width={220} height={144} loading="lazy" decoding="async" />
                          <div className="aq-city-meta">
                            <strong>{c.city}</strong>
                            <span>
                              {c.total} {locTab === 'boarding_school' ? 'schools' : 'colleges'}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
          <div className="hx-grp" data-g="state" style={{ marginTop: '24px' }}>
            <h3>States</h3>
            {(homepage?.places?.states || []).length > 0 && (() => {
              const statePhotos: Record<string, string> = {
                'uttar pradesh': '/states/uttar-pradesh.jpg',
                karnataka: '/states/karnataka.jpg',
                telangana: '/cities/hyderabad.jpg',
                'andhra pradesh': '/states/andhra-pradesh.jpg',
                'madhya pradesh': '/states/madhya-pradesh.jpg',
                maharashtra: '/cities/mumbai.jpg',
                'tamil nadu': '/cities/chennai.jpg',
                rajasthan: '/cities/jaipur.jpg',
                'west bengal': '/cities/kolkata.jpg',
                delhi: '/cities/delhi.jpg',
              };
              const fallbackStates = [
                '/states/uttar-pradesh.jpg',
                '/states/karnataka.jpg',
                '/cities/hyderabad.jpg',
                '/states/andhra-pradesh.jpg',
                '/states/madhya-pradesh.jpg',
              ];
              const statesList: any[] = (
                (homepage?.places?.states_by_section?.[locTab]?.length
                  ? homepage.places.states_by_section[locTab]
                  : homepage?.places?.states) || []
              ).slice(0, 14);
              const loopStates = [...statesList, ...statesList];
              return (
                <div className="aq-marquee" id="hx-state">
                  <div className="aq-marquee-track-right">
                    {loopStates.map((s: any, idx: number) => {
                      const isClone = idx >= statesList.length;
                      const img = statePhotos[String(s.state || '').toLowerCase()] || fallbackStates[idx % fallbackStates.length];
                      const stateName = String(s.state || '');
                      const stateHref = getLocationHref({
                        mode: locTab === 'boarding_school' ? 'boarding_school' : 'colleges',
                        section: locTab === 'boarding_school' ? undefined : locTab,
                        state: stateName,
                      });
                      const locTypeLabel = locTab === 'boarding_school' ? 'boarding schools' : `${locTab} colleges`;
                      return (
                        <Link
                          key={`${s.state}-${locTab}-${idx}`}
                          aria-hidden={isClone || undefined}
                          tabIndex={isClone ? -1 : undefined}
                          className="aq-city-card aq-state-photo-card"
                          href={stateHref}
                        >
                          <img src={img} alt={`${s.state} ${locTypeLabel}`} width={240} height={148} loading="lazy" decoding="async" />
                          <div className="aq-city-meta">
                            <strong>{s.state}</strong>
                            <span>
                              {s.total} {locTab === 'boarding_school' ? 'schools' : 'colleges'}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      <section id="courses" data-hx="courses" className="hxs alt aq-leaf-sec aq-courses-leaf-sec">
        <div className="aq-leaf-blob aq-leaf-blob-l" aria-hidden="true" />
        <div className="aq-leaf-blob aq-leaf-blob-r" aria-hidden="true" />
        <canvas className="hx-net" data-m="orbs" aria-hidden="true"></canvas>
        <div className="w">
          <div className="aq-artfy-head" style={{ marginBottom: '22px' }}>
            <div>
              <span className="eb">{secHead('courses', 'Popular', 'Explore our most in-demand popular courses', 'Ordered by the number of verified institutions offering each programme.').eb}</span>
              {secHeadings.courses?.title ? (
                <h2 id="hx-ct" className="aq-artfy-title">{secHeadings.courses.title}</h2>
              ) : (
                <h2 id="hx-ct" className="aq-artfy-title">
                  Explore our
                  <span className="aq-artfy-title-line2">most in-demand</span>
                  <span className="aq-script-accent">popular courses</span>
                </h2>
              )}
            </div>
            <div className="aq-artfy-subwrap">
              <p className="aq-artfy-sub">{secHead('courses', 'Popular', 'Explore our most in-demand popular courses', 'Ordered by the number of verified institutions offering each programme.').sub}</p>
              <div>
                <Link className="feat-glass-cta" href="/colleges">
                  <span>{siteConfig.courses_cta_label || 'View all courses'}</span>
                  <i aria-hidden="true">→</i>
                </Link>
              </div>
            </div>
          </div>
          {(homepage?.popular_courses || []).length > 0 ? (
            <div className="aq-marquee" id="hx-courses">
              <div className="aq-marquee-track-right">
                {[...(homepage.popular_courses as any[]), ...(homepage.popular_courses as any[])].map((c: any, idx: number) => {
                  const isClone = idx >= (homepage.popular_courses as any[]).length;
                  const deg = String(c.degree || '');
                  const upper = deg.toUpperCase();
                  const isDip = upper.includes('DIPLOMA');
                  const isPG =
                    upper.includes('MBA') ||
                    upper.includes('PGDM') ||
                    upper.includes('M.TECH') ||
                    upper.includes('MTECH') ||
                    upper.includes('M.E') ||
                    upper.includes('M.ENG') ||
                    upper.includes('MHRM') ||
                    upper.includes('MIB') ||
                    upper.includes('M.M.M') ||
                    upper.includes('MMM') ||
                    upper.includes('MMS') ||
                    upper.includes('MCA') ||
                    upper.includes('MPM') ||
                    upper.includes('MBE') ||
                    upper.includes('MBM') ||
                    upper.includes('MFM') ||
                    upper.includes('MIM') ||
                    upper.includes('M.SC') ||
                    upper.includes('MSC') ||
                    upper.includes('M.COM') ||
                    upper.includes('M.A.') ||
                    upper.includes('MASTER') ||
                    upper.includes('EXECUTIVE') ||
                    upper.includes('EMBA') ||
                    upper.includes('PGP') ||
                    /\bPG\b/.test(upper);
                  const level = isDip ? 'Diploma' : isPG ? 'Postgraduate' : 'Undergraduate';
                  const duration = isPG ? '2 Years' : upper.includes('B.TECH') || upper.includes('B.E') ? '4 Years' : '3 Years';
                  const cat =
                    c.stream ||
                    (isPG && !upper.includes('M.TECH') && !upper.includes('M.E') && !upper.includes('M.ENG') && !upper.includes('MCA')
                      ? 'Management'
                      : upper.includes('MBA') || upper.includes('BBA') || upper.includes('BMS') || upper.includes('MMS') || upper.includes('MHRM') || upper.includes('MIB') || upper.includes('MMM')
                        ? 'Management'
                        : 'Engineering');
                  const courseSlugMap: Record<string, string> = {
                    mba: '/mba-colleges',
                    pgdm: '/pgdm-colleges',
                    bba: '/bba-colleges',
                    bbm: '/bbm-colleges',
                    'executive mba': '/executive-mba-colleges',
                    'b.tech': '/btech-colleges',
                    btech: '/btech-colleges',
                    'b.e.': '/be-colleges',
                    be: '/be-colleges',
                    'm.tech': '/mtech-colleges',
                    mtech: '/mtech-colleges',
                    'm.e.': '/me-colleges',
                    me: '/me-colleges',
                    'm.eng': '/meng-colleges',
                    meng: '/meng-colleges',
                    'diploma in engineering': '/diploma-in-engineering-colleges',
                    bca: '/bca-colleges',
                    mca: '/mca-colleges',
                  };
                  const courseHref = courseSlugMap[String(c.degree || '').trim().toLowerCase()] || (cat.toLowerCase().includes('manage') ? '/management-colleges' : '/engineering-colleges');
                  return (
                    <Link
                      key={`${c.degree}-${idx}`}
                      aria-hidden={isClone || undefined}
                      tabIndex={isClone ? -1 : undefined}
                      className="aq-course-fold-card aq-course-fold-marquee-card"
                      href={courseHref}
                    >
                      <div className="aq-course-fold-cat">
                        <span className="aq-course-fold-dot" aria-hidden="true" />
                        <span>{cat}</span>
                      </div>
                      <h3>{c.degree}</h3>
                      <p>{c.total} verified institutions offering {c.degree} with transparent fees &amp; cutoffs.</p>
                      <div className="aq-course-fold-meta">
                        <span>Duration: {duration}</span>
                        <span>Level: {level}</span>
                      </div>
                      <div className="aq-course-fold-foot">
                        <span>Explore course →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="empty">Popular courses will appear automatically when courses are imported.</div>
          )}
        </div>
      </section>

      <section id="exams" className="alt" data-hx="exams" style={{ scrollMarginTop: '112px' }}>
        <div className="w">
          <div className="hd rv" style={{ marginBottom: '26px', alignItems: 'center' }}>
            <div>
              <span className="eb">{siteConfig.exams_eyebrow || 'Popular entrance exams'}</span>
              {renderSteppedTitle(siteConfig.exams_heading || 'Know what you are preparing for.')}
            </div>
            <Link
              href="/exams"
              style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold shadow-sm hover:brightness-110 transition no-underline shrink-0"
            >
              <span>View All Upcoming Exams</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="aq-exam-grid">
            {(() => {
              const rawExams = (homepage?.exams && homepage.exams.length > 0)
                ? homepage.exams
                : [
                    { id: 'ex-jee', title: 'JEE Main', stream: 'Engineering', description: 'National-level engineering entrance exam for B.Tech / B.E. admissions across NITs, IIITs and private universities.', footer_note: 'Explore JEE Main Colleges' },
                    { id: 'ex-cat', title: 'CAT', stream: 'Management', description: 'Common Admission Test accepted by IIMs and leading MBA/PGDM business schools across India.', footer_note: 'Explore CAT Colleges' },
                    { id: 'ex-mhtcet', title: 'MHT-CET', stream: 'Engineering', description: 'Maharashtra State Common Entrance Test for B.E. / B.Tech and allied engineering programmes.', footer_note: 'Explore MHT-CET Colleges' },
                  ];
              const primaryThree = rawExams.filter((item: any) => !item.is_highlight).slice(0, 3);
              const moreCard = {
                id: 'ex-more',
                title: 'More Entrance Exams',
                stream: 'All Streams',
                description: 'Explore GATE, CMAT, XAT, MAT, SNAP & more entrance exams — view schedules and filtered college listings.',
                footer_note: 'View All Exams & Filtered Colleges',
                is_highlight: true,
              };
              return [...primaryThree, moreCard];
            })().map((ex: any) => {
              const tLower = String(ex.title || '').trim().toLowerCase();
              const isMgmtExam = /^(cat|mat|cmat|xat|snap|nmat|gmat|atma|iift|micat|tissnet|mah[- ]?mba[- ]?cet)$/.test(tLower);
              const isEngExam = /^(jee main|jee advanced|gate|mht-cet|mht cet|bitsat|viteee|comedk|kcet|wbjee|srmjeee|keam)$/.test(tLower);
              const resolvedStream = ex.is_highlight
                ? 'All Streams'
                : isMgmtExam
                  ? 'Management'
                  : isEngExam
                    ? 'Engineering'
                    : (ex.stream || 'Entrance Exam');
              const streamLower = resolvedStream.toLowerCase();
              const examPathMap: Record<string, string> = {
                'jee main': '/jee-main-colleges',
                'mht-cet': '/mht-cet-colleges',
                cat: '/cat-colleges',
                cmat: '/cmat-colleges',
                xat: '/xat-colleges',
                mat: '/mat-colleges',
                gate: '/gate-colleges',
                bitsat: '/bitsat-colleges',
                viteee: '/viteee-colleges',
                comedk: '/comedk-colleges',
                snap: '/snap-colleges',
                nmat: '/nmat-colleges',
                gmat: '/gmat-colleges',
              };
              const examHref = ex.is_highlight
                ? '/exams'
                : examPathMap[tLower]
                  ? examPathMap[tLower]
                  : streamLower.includes('manage') || streamLower.includes('mba')
                    ? '/management-colleges'
                    : streamLower.includes('eng')
                      ? '/engineering-colleges'
                      : '/exams';
              const rawDesc = String(ex.description || '');
              const updateIdx = rawDesc.indexOf('Latest update:');
              const mainDesc = updateIdx > 0 ? rawDesc.slice(0, updateIdx).trim() : rawDesc;
              const updateNote = updateIdx >= 0 ? rawDesc.slice(updateIdx + 'Latest update:'.length).trim() : '';
              return (
                <Link
                  key={ex.id}
                  href={examHref}
                  className={`aq-exam-card rv${ex.is_highlight ? ' aq-exam-card--highlight' : ''}`}
                >
                  <div className="aq-exam-card-pin" aria-hidden="true">
                    <span className="aq-exam-card-clip" />
                  </div>
                  <div className="aq-exam-card-body">
                    <span
                      className={`aq-exam-badge${
                        ex.is_highlight
                          ? ' aq-exam-badge--gold'
                          : streamLower.includes('manage')
                            ? ' aq-exam-badge--mgmt'
                            : ' aq-exam-badge--eng'
                      }`}
                    >
                      {resolvedStream}
                    </span>
                    <h3 className="aq-exam-title">{ex.title}</h3>
                    <p className="aq-exam-desc">{mainDesc}</p>
                    {updateNote && (
                      <div className="aq-exam-update">
                        <span className="aq-exam-update-label">Latest update</span>
                        <span className="aq-exam-update-val">{updateNote}</span>
                      </div>
                    )}
                  </div>
                  <div className="aq-exam-foot">
                    <span>{ex.footer_note || `Explore ${ex.title} colleges`}</span>
                    <span className="aq-exam-arrow" aria-hidden="true">→</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section id="scholarships" data-hx="scholarships" className="hxs">
        <div className="w">
          <div className="hd">
            <div>
              <span className="eb">{siteConfig.scholarships_eyebrow || 'Scholarships'}</span>
              {renderSteppedTitle(siteConfig.scholarships_heading || 'Colleges offering scholarships', 'hx-sc')}
              <p className="sub">{siteConfig.scholarships_desc || 'Eligibility and details as published by each institution.'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/scholarships"
                style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #0b1e4d 100%)', color: '#ffffff' }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shadow-sm hover:brightness-110 transition no-underline"
              >
                <span>All Scholarships Directory</span>
                <span>→</span>
              </Link>
              {(() => {
                const allSch = (homepage?.scholarships || []) as any[];
                const filterQ = String(siteConfig.scholarships_filter_college || '').trim().toLowerCase();
                const filteredSch = filterQ
                  ? allSch.filter((s: any) =>
                      String(s.college__name || s.college_name || s.institution_name || s.name || s.title || '').toLowerCase().includes(filterQ)
                    )
                  : allSch;
                return filteredSch.length > 3 ? (
                  <button
                    type="button"
                    className="btn o"
                    onClick={() => setShowAllScholarships((v) => !v)}
                  >
                    {showAllScholarships
                      ? 'Show less ▴'
                      : `Show more (${filteredSch.length}) →`}
                  </button>
                ) : null;
              })()}
            </div>
          </div>
          <div id="hx-scholarships">
            {(() => {
              const allSch = (homepage?.scholarships || []) as any[];
              const filterQ = String(siteConfig.scholarships_filter_college || '').trim().toLowerCase();
              const filteredSch = filterQ
                ? allSch.filter((s: any) =>
                    String(s.college__name || s.college_name || s.name || '').toLowerCase().includes(filterQ)
                  )
                : allSch;
              const visibleSch = filteredSch.slice(0, showAllScholarships ? undefined : 10);
              return visibleSch.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {visibleSch.map((s: any, idx: number) => (
                    <Link
                      key={s.id || idx}
                      href={getInstitutionProfilePath({ kind: 'college', sections: s.college__sections || s.sections, slug: s.college__slug }, undefined, 'scholarships')}
                      className={`group relative rounded-2xl bg-white p-4 border-[1.5px] border-[#93c5fd]/75 shadow-[0_6px_18px_-10px_rgba(11,30,77,0.18)] hover:border-[#1d4ed8] hover:shadow-md transition no-underline flex flex-col justify-between gap-2.5 ${
                        idx % 2 === 1 ? 'lg:translate-y-2' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <strong className="text-sm font-bold text-[#0b2249] line-clamp-2 group-hover:text-[#1d4ed8] transition">
                          {s.name}
                        </strong>
                        <span className="text-[#1d4ed8] font-bold text-sm shrink-0">→</span>
                      </div>
                      <p className="text-xs text-[#334e7b] line-clamp-1 m-0">
                        {s.college__name}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#eff6ff] text-[#1d4ed8] text-[10.5px] font-bold truncate max-w-[65%]">
                          {s.amount_raw || 'View Scholarship'}
                        </span>
                        <span className="text-[11px] font-medium text-[#64748b] truncate">
                          {s.college__city || 'India'}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="empty">Scholarship details will appear once college data is added.</div>
              );
            })()}
          </div>
        </div>
      </section>

      <section id="why" className="zm" data-zoom>
        <div className="stick">
          <div
            className="zbg"
            id="zbg"
            style={
              siteConfig.why_us_bg_image
                ? {
                    backgroundImage: `linear-gradient(rgba(4,13,26,.6),rgba(4,13,26,.82)), url("${String(siteConfig.why_us_bg_image).replace(/"/g, '\\"')}")`,
                    backgroundPosition: 'center',
                    backgroundSize: 'cover',
                    backgroundRepeat: 'no-repeat',
                  }
                : undefined
            }
          ></div>
          <div className="w zc" id="zc">
            <span className="eb">{secHead('why_us', 'Why parents & students trust us', 'Clarity you can check.', 'Figures are counted live from verified listings.').eb}</span>
            {renderSteppedTitle(secHead('why_us', 'Why parents & students trust us', 'Clarity you can check.', 'Figures are counted live from verified listings.').title)}
            <p className="sub">{secHead('why_us', 'Why parents & students trust us', 'Clarity you can check.', 'Figures are counted live from verified listings.').sub}</p>
            <div className="sg">
              <div>
                <b data-n={stats.total_listed}>{stats.total_listed}</b>{siteConfig.stat_label_listed || 'Listed'}
              </div>
              <div>
                <b data-n={stats.cities_count}>{stats.cities_count}</b>{siteConfig.stat_label_cities || 'Cities'}
              </div>
              <div>
                <b data-n={stats.states_count}>{stats.states_count}</b>{siteConfig.stat_label_states || 'States'}
              </div>
              <div>
                <b data-n={stats.engineering_count ?? 0}>{stats.engineering_count ?? 0}</b>{siteConfig.stat_label_engineering || 'Engineering'}
              </div>
              <div>
                <b data-n={stats.management_count ?? 0}>{stats.management_count ?? 0}</b>{siteConfig.stat_label_management || 'Management'}
              </div>
              <div>
                <b data-n={stats.boarding_school_count ?? 0}>{stats.boarding_school_count ?? 0}</b>{siteConfig.stat_label_boarding || 'Boarding Schools'}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="budget">
        <div className="aq-budget-bg" aria-hidden="true">
          <div className="aq-budget-grid" />
          <div className="aq-budget-beam aq-budget-beam-1" />
          <div className="aq-budget-beam aq-budget-beam-2" />
          <svg className="aq-budget-waves" viewBox="0 0 1440 420" preserveAspectRatio="none" fill="none">
            <path
              className="aq-bw-line aq-bw-1"
              d="M-80 280 C240 160, 520 360, 840 240 C1120 135, 1320 260, 1520 190"
            />
            <path
              className="aq-bw-line aq-bw-2"
              d="M-80 330 C280 230, 560 390, 900 285 C1180 198, 1340 310, 1520 245"
            />
            <path
              className="aq-bw-line aq-bw-3"
              d="M-80 140 C260 220, 620 70, 960 165 C1200 232, 1360 120, 1520 165"
            />
          </svg>
          <span className="aq-budget-ring aq-budget-ring-1" />
          <span className="aq-budget-ring aq-budget-ring-2" />
          <span className="aq-budget-diamond aq-budget-diamond-1" />
          <span className="aq-budget-diamond aq-budget-diamond-2" />
        </div>
        <div className="w">
          <div className="rv">
            <span className="eb">{secHead('budget', 'Refine by attributes', 'Search by budget and type').eb}</span>
            {renderSteppedTitle(secHead('budget', 'Refine by attributes', 'Search by budget and type').title)}
            {secHead('budget', 'Refine by attributes', 'Search by budget and type').sub && <p className="sub">{secHead('budget', 'Refine by attributes', 'Search by budget and type').sub}</p>}
          </div>
          {renderTabBar(budgetTab, setBudgetTab)}
          <div className="rv" style={{ marginTop: '14px', marginBottom: '20px' }}>
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm px-4 sm:px-6 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                <label className="flex flex-col gap-1 border-b border-slate-200 pb-2 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <span className="text-orange-500 font-bold">₹</span> Yearly fees
                  </span>
                  <select
                    value={budgetFilter}
                    onChange={(e) => setBudgetFilter(e.target.value)}
                    className="w-full bg-transparent text-[13.5px] font-bold text-[#0e2140] focus:outline-none cursor-pointer"
                  >
                    <option value="">All yearly budgets</option>
                    <option value="under_1l">Under ₹1 lakh</option>
                    <option value="1_3l">₹1–3 lakh</option>
                    <option value="3l_plus">₹3 lakh+</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 border-b border-slate-200 pb-2 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <span className="text-sky-600">📖</span> {budgetTab === 'boarding_school' ? 'Board' : 'Stream / Degree'}
                  </span>
                  <select
                    value={budgetBoardFilter}
                    onChange={(e) => setBudgetBoardFilter(e.target.value)}
                    className="w-full bg-transparent text-[13.5px] font-bold text-[#0e2140] focus:outline-none cursor-pointer"
                  >
                    {budgetTab === 'boarding_school' ? (
                      <>
                        <option value="">All boards</option>
                        <option value="CBSE">CBSE</option>
                        <option value="ICSE">ICSE</option>
                        <option value="IB">IB</option>
                        <option value="IGCSE">IGCSE</option>
                        <option value="State">State Board</option>
                      </>
                    ) : (
                      <>
                        <option value="">All streams</option>
                        <option value="MBA">MBA</option>
                        <option value="PGDM">PGDM</option>
                        <option value="B.Tech">B.Tech</option>
                        <option value="B.E.">B.E.</option>
                        <option value="BBA">BBA</option>
                        <option value="M.Tech">M.Tech</option>
                      </>
                    )}
                  </select>
                </label>

                <label className="flex flex-col gap-1 border-b border-slate-200 pb-2 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <span className="text-indigo-700">👥</span> Gender
                  </span>
                  <select
                    value={budgetGenderFilter}
                    onChange={(e) => setBudgetGenderFilter(e.target.value)}
                    className="w-full bg-transparent text-[13.5px] font-bold text-[#0e2140] focus:outline-none cursor-pointer"
                  >
                    <option value="">All genders</option>
                    <option value="Co-ed">Co-ed</option>
                    <option value="Boys">Boys</option>
                    <option value="Girls">Girls</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 border-b border-slate-200 pb-2 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <span className="text-amber-500">🏷</span> Category
                  </span>
                  <select
                    value={budgetCategoryFilter}
                    onChange={(e) => setBudgetCategoryFilter(e.target.value)}
                    className="w-full bg-transparent text-[13.5px] font-bold text-[#0e2140] focus:outline-none cursor-pointer"
                  >
                    <option value="">All categories</option>
                    <option value="Private">Private</option>
                    <option value="Government">Government</option>
                    <option value="Deemed">Deemed</option>
                    <option value="Autonomous">Autonomous</option>
                  </select>
                </label>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500 m-0">
                * Day and play school fees are converted to yearly (monthly × 12).
              </p>
              <Link
                className="btn o"
                href={
                  budgetTab === 'boarding_school'
                    ? '/boarding-schools'
                    : budgetTab === 'management'
                      ? '/management-colleges'
                      : '/engineering-colleges'
                }
              >
                Open full filter view →
              </Link>
            </div>
          </div>
          <div className="gr">
            {budgetItems.length > 0 ? (
              budgetItems.map((item: any) =>
                budgetTab === 'boarding_school' ? (
                  <TicketCard
                    key={item.id}
                    id={item.id}
                    slug={item.slug}
                    name={item.name}
                    city={item.city}
                    state={item.state}
                    badge={item.boarding_type || 'Boarding'}
                    rating={item.rating}
                    viewCount={typeof item.view_count === 'number' ? item.view_count : typeof item.views === 'number' ? item.views : 0}
                    establishedYear={item.established_year}
                    coursesCount={item.courses_count}
                    shortDescription={item.short_description || `${item.name} in ${[item.city, item.state].filter(Boolean).join(', ') || 'India'} — verified residential campus and fee details.`}
                    chips={item.boards || ['CBSE']}
                    feeText={item.annual_fee_min_inr ? `₹${(item.annual_fee_min_inr / 100000).toFixed(1)}L / yr` : undefined}
                    href={`/boarding-school/${item.slug}`}
                    imageUrl={normalizeMediaUrl(item.cover_image_url || item.cover_image)}
                  />
                ) : (
                  <TicketCard
                    key={item.id}
                    id={item.id}
                    slug={item.slug}
                    name={item.name}
                    city={item.city}
                    state={item.state}
                    badge={item.ownership || 'College'}
                    rating={item.rating}
                    viewCount={typeof item.view_count === 'number' ? item.view_count : typeof item.views === 'number' ? item.views : 0}
                    establishedYear={item.established_year}
                    coursesCount={item.courses_count}
                    highestPackageLpa={item.highest_package_lpa}
                    averagePackageLpa={item.average_package_lpa}
                    shortDescription={item.short_description || `${item.name} in ${item.city || 'India'} — verified courses, fees & placements.`}
                    chips={item.top_courses?.length ? item.top_courses : ['Degree']}
                    feeText={item.min_fee_inr ? `₹${(item.min_fee_inr / 100000).toFixed(1)}L / yr` : undefined}
                    href={getInstitutionProfilePath({ kind: 'college', sections: item.sections, slug: item.slug })}
                    imageUrl={normalizeMediaUrl(item.cover_image_url || item.cover_image)}
                  />
                )
              )
            ) : (
              <div className="empty" style={{ gridColumn: '1 / -1' }}>
                No matching listings for the selected budget yet.
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="blogs" className="hxs alt" data-hx="blogs">
        <canvas id="aq-blogs-hex" className="aq-blogs-hex" aria-hidden="true"></canvas>
        <div className="w">
          <div className="hd rv">
            <div>
              <span className="eb">{secHead('blogs', 'Latest blogs', 'Guides for students & parents').eb}</span>
              {renderSteppedTitle(secHead('blogs', 'Latest blogs', 'Guides for students & parents').title)}
              {secHead('blogs', 'Latest blogs', 'Guides for students & parents').sub && <p className="sub">{secHead('blogs', 'Latest blogs', 'Guides for students & parents').sub}</p>}
            </div>
          </div>
          <br />
          <div className="aq-blog-pin-grid">
            {(() => {
              const allBlogs = homepage?.blogs?.length
                ? homepage.blogs
                : [
                    {
                      id: 1,
                      category: 'Engineering',
                      title: 'JEE Main vs state CET at a glance',
                      snippet: 'Which exams open which doors, and how to plan your preparation.',
                      image_url: '/images/eng-panel.jpg',
                      published_at: '2026-12-10',
                    },
                    {
                      id: 2,
                      category: 'Management',
                      title: 'MBA vs PGDM: which to choose',
                      snippet: 'A plain comparison of recognition, fees and placements.',
                      image_url: '/images/bs-panel.jpg',
                      published_at: '2026-12-12',
                    },
                  ];
              return allBlogs.slice(0, 3).map((b: any, i: number) => {
                const blogImg = normalizeMediaUrl(b.cover_image || b.image || b.image_url) || (i % 2 === 0 ? '/images/eng-panel.jpg' : '/images/bs-panel.jpg');
                return (
                  <Link key={b.id} className="aq-blog-pin-card rv" href={b.slug ? `/blogs/${b.slug}` : '/blogs'} style={{ ['--d' as any]: `${(i + 1) * 0.1}s` }}>
                    <svg className="aq-blog-paperclip" viewBox="0 0 48 38" fill="none" aria-hidden="true">
                      <path d="M18 14 C18 6, 30 6, 30 14" stroke="#1e3a8a" strokeWidth="2.2" strokeLinecap="round" />
                      <path d="M14 14 C14 2, 34 2, 34 14" stroke="#3b82f6" strokeWidth="2.2" strokeLinecap="round" />
                      <rect x="10" y="13" width="28" height="15" rx="3" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="1.5" />
                      <path d="M12 28 L8 35 H40 L36 28 Z" fill="#173a96" />
                      <line x1="14" y1="18" x2="34" y2="18" stroke="#bfdbfe" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                    <svg className="aq-blog-corner-bloom" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                      <path d="M24 6C28 14 34 20 42 24C34 28 28 34 24 42C20 34 14 28 6 24C14 20 20 14 24 6Z" fill="#60a5fa" />
                      <circle cx="24" cy="24" r="4" fill="#1d4ed8" />
                    </svg>
                    <div className="aq-blog-pin-img-wrap">
                      <img
                        src={blogImg === '/images/eng-panel.jpg' ? '/images/eng-panel.webp' : blogImg === '/images/bs-panel.jpg' ? '/images/bs-panel.webp' : blogImg}
                        alt={b.title}
                        width={220}
                        height={150}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.fallbackApplied) return;
                          img.dataset.fallbackApplied = '1';
                          img.src = '/images/eng-panel.webp';
                        }}
                      />
                    </div>
                    <div className="aq-blog-pin-body">
                      <span className="aq-blog-pin-meta">{b.category || 'Guide'}</span>
                      <h3>{b.title}</h3>
                      <p>{b.snippet}</p>
                      <span className="aq-blog-pin-btn">
                        Read more <i>→</i>
                      </span>
                    </div>
                  </Link>
                );
              });
            })()}
          </div>
          {(() => {
            const totalBlogs = (homepage?.blogs || []).length;
            return (
              <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'center' }}>
                <Link href="/blogs" className="btn">
                  {totalBlogs > 3 ? `View All Blogs (${totalBlogs}) →` : 'View All Blogs →'}
                </Link>
              </div>
            );
          })()}
        </div>
      </section>

      <section id="help">
        <div className="w">
          <div className="cf rv">
            <div className="l">
              <img
                src={counsellingImg}
                alt={content.counselling_title || 'Free Admission Counselling'}
                width={390}
                height={429}
                loading="lazy"
                decoding="async"
                className="cf-arch-img"
              />
            </div>
            <form className="r" id="cform" onSubmit={handleLeadSubmit} noValidate>
              <div>
                <span className="eb">{content.counselling_eyebrow || 'Free counselling'}</span>
              {renderSteppedTitle(content.counselling_title || 'Your next campus is one conversation away.')}
                <p style={{ marginBottom: '10px' }}>{content.counselling_desc || 'Share a few details and a counsellor will reach out to guide your shortlist.'}</p>
                <ul className="cf-perks" style={{ marginBottom: '14px' }}>
                  {counsellingBullets.map((b, i) => (
                    <li key={i}>✓ {b}</li>
                  ))}
                </ul>
              </div>
              <div className="cf-row2">
                <input
                  name="n"
                  placeholder="Your full name"
                  value={leadForm.name}
                  onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                  autoComplete="name"
                />
                <input
                  name="p"
                  placeholder="Phone number"
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                  inputMode="tel"
                  autoComplete="tel"
                />
              </div>
              <input
                name="e"
                placeholder="Email address"
                type="email"
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                autoComplete="email"
              />
              <select
                name="c"
                aria-label="Preferred admission category"
                value={leadForm.stream_interest}
                onChange={(e) => setLeadForm({ ...leadForm, stream_interest: e.target.value })}
              >
                <option value="Management Colleges">Management Colleges (MBA / PGDM)</option>
                <option value="Engineering Colleges">Engineering Colleges (B.Tech / M.Tech)</option>
                <option value="Boarding Schools">Residential Boarding Schools</option>
              </select>
              <button className="btn cf-submit" type="submit">
                {siteConfig.counselling_cta_label || 'Get Free Counselling'} &rarr;
              </button>
              <p className="fm" id="fm" role="status">
                {leadStatus}
              </p>
            </form>
          </div>
        </div>
      </section>

      <section id="about">
        <canvas className="net" id="net" aria-hidden="true"></canvas>
        <div className="w ab">
          <div className="abl">
            <div className="rl">
              <span className="eb">{content.about_eyebrow || 'About'}</span>
                {renderSteppedTitle(content.about_title || 'Simplifying admissions in India')}
              <p className="sub">
                {content.about_desc ||
                  'AdmissionQuest brings school and college discovery, comparison and admissions guidance together. Explore by category, state and city, compare options side by side and send enquiries from one place.'}
              </p>
              <Link className="btn o" href="/counselling">
                {siteConfig.about_cta_label || 'Talk to our team'} <i>→</i>
              </Link>
            </div>
          </div>
          <div id="faq" style={{ scrollMarginTop: '110px' }}>
            <span className="eb">{siteConfig.faq_eyebrow || 'FAQ'}</span>
            <h2 className="rv" style={{ marginTop: '6px' }}>
              {siteConfig.faq_heading || 'Frequently asked questions'}
            </h2>
            {(homepage?.faqs?.length
              ? homepage.faqs.slice(0, Number(siteConfig.faq_limit) > 0 ? Number(siteConfig.faq_limit) : homepage.faqs.length)
              : [
                  {
                    id: 1,
                    question: 'Why can’t I see every institution at once?',
                    answer: 'To keep search fast and relevant, you choose a state and city first, then browse 20 results per page.',
                  },
                  {
                    id: 2,
                    question: 'Are details verified?',
                    answer: 'Profiles are checked before going live. Always confirm fees and dates with the institution.',
                  },
                  {
                    id: 3,
                    question: 'Does the platform help with shortlisting?',
                    answer: 'Yes. Filter, compare and talk to a free counsellor for a personalised shortlist.',
                  },
                  {
                    id: 4,
                    question: 'Are entrance-exam dates listed here?',
                    answer: 'Dates and eligibility change every year, so please confirm on the official exam or institution website.',
                  },
                ]
            ).map((f: any) => (
              <details
                key={f.id}
                className="rv"
                open={openFaqId === f.id}
              >
                <summary
                  onClick={(e) => {
                    e.preventDefault();
                    setOpenFaqId((prev) => (prev === f.id ? null : f.id));
                  }}
                >
                  {f.question}
                </summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* EDITORIAL GUIDE SECTION AFTER FAQS */}
      {(() => {
        const ed = siteConfig.editorial || {};
        const trustCards = Array.isArray(ed.trust_cards) && ed.trust_cards.length === 4 ? ed.trust_cards : [
          {
            num: '01',
            title: 'Always Free. No Catch.',
            body: 'You won’t hit a surprise login wall. You won’t get nudged into paid “premium” upgrades. AdmissionQuest stays open and accessible because informed decisions shouldn’t depend on budgets.',
          },
          {
            num: '02',
            title: 'Real Comparisons, Not Marketing Spin',
            body: 'No school or college should be judged on one number or one promise. AdmissionQuest.com puts institutions side by side — looking at rankings, fees, facilities, and what you actually get in the long run, so decisions feel sensible, not rushed.',
          },
          {
            num: '03',
            title: 'Built for Parents. Useful for Students.',
            body: 'Parents want structure. Students want clarity. AdmissionQuest speaks to both without talking down to either.',
          },
          {
            num: '04',
            title: 'Updated, Verified, Relevant',
            body: 'Outdated rankings waste time. AdmissionQuest.com focuses on current data that reflects how institutions perform today, not five years ago.',
          },
        ];
        const deepDives = Array.isArray(ed.deep_dives) && ed.deep_dives.length === 3 ? ed.deep_dives : [
          {
            heading: 'Find the Right Boarding School Without Guesswork',
            intro: 'Boarding school decisions shape habits, discipline, confidence, and independence. That’s not a casual choice. AdmissionQuest.com helps parents evaluate boarding schools with depth, not assumptions.',
            subhead: 'What You See on AdmissionQuest',
            points: [
              'Academic approach and curriculum style',
              'Campus infrastructure and student life',
              'Sports, arts, leadership, and co-curricular focus',
              'Fee structure with clear annual cost visibility',
              'Rankings that reflect outcomes, not popularity',
            ],
            footer: 'With AdmissionQuest, you don’t rely on word-of-mouth. You rely on facts.',
            href: '/boarding-schools',
            cta: 'Explore Boarding Schools →',
          },
          {
            heading: 'Engineering College Search That Goes Beyond Rankings',
            intro: 'Engineering education decides career direction early. A good college opens doors. A rushed decision closes them. AdmissionQuest.com breaks down engineering colleges in a way students actually need.',
            subhead: 'What Makes AdmissionQuest Different Here',
            points: [
              'Program-wise clarity, not generic listings',
              'Faculty strength and academic depth',
              'Campus environment and learning resources',
              'Fee comparisons across similar institutions',
              'Value alignment between cost and outcomes',
            ],
            footer: 'AdmissionQuest helps students think beyond brand names and focus on fit.',
            href: '/engineering-colleges',
            cta: 'Explore Engineering Colleges →',
          },
          {
            heading: 'Choose Management Colleges with ROI in Mind',
            intro: 'Management education costs real money. It also promises real opportunity, when chosen wisely. AdmissionQuest.com supports future managers, entrepreneurs, and leaders by keeping the evaluation grounded.',
            subhead: 'Management College Insights on AdmissionQuest',
            points: [
              'Program specializations and academic structure',
              'Faculty background and teaching philosophy',
              'Industry exposure and institutional credibility',
              'Transparent cost breakdowns',
              'Practical value assessment, not hype',
            ],
            footer: 'With AdmissionQuest, you judge colleges by substance, not slogans.',
            href: '/management-colleges',
            cta: 'Explore Management Colleges →',
          },
        ];
        const steps = Array.isArray(ed.steps) && ed.steps.length === 4 ? ed.steps : [
          {
            step: 'Step 1',
            title: 'Begin with focus',
            body: 'Choose the category that matters right now — school, engineering, or management. Clear inputs lead to clear outcomes.',
          },
          {
            step: 'Step 2',
            title: 'Compare without the chaos',
            body: 'No jumping tabs. No mental clutter. AdmissionQuest.com keeps comparisons simple and readable.',
          },
          {
            step: 'Step 3',
            title: 'Dig past the headlines',
            body: 'Rankings tell one story. Details tell the rest. Explore deeper before forming opinions.',
          },
          {
            step: 'Step 4',
            title: 'Make a grounded choice',
            body: 'Confidence comes from clarity. Decide knowing the data supports you.',
          },
        ];
        const gains = Array.isArray(ed.gains) && ed.gains.length ? ed.gains : [
          'You stop chasing scattered information',
          'You avoid costly enrollment mistakes',
          'You align education with long-term goals',
          'You stay in control of decisions',
        ];
        return (
          <section
            aria-label={ed.welcome_heading || 'Where Education Choices Get Clear'}
            className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-[#dbeafe]"
            style={{ background: 'linear-gradient(180deg, #f8fbff 0%, #ffffff 55%, #f1f6ff 100%)' }}
          >
            <div className="max-w-7xl mx-auto space-y-8">
              {/* 1. Welcome Intro */}
              <div className="rounded-3xl bg-white border border-[#bfdbfe] shadow-[0_14px_34px_-18px_rgba(11,30,77,0.16)] p-6 sm:p-10 space-y-4">
                <span className="inline-block px-3.5 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">
                  {ed.badge || `${brandName}.com`}
                </span>
                <h2
                  className="text-2xl sm:text-3xl lg:text-[2.15rem] font-bold text-[#0b1e4d] leading-tight m-0"
                  style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                >
                  {ed.welcome_heading || 'Welcome to AdmissionQuest.com — Where Education Choices Get Clear'}
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-1 text-[15px] sm:text-base leading-relaxed text-[#334e7b]">
                  <div className="space-y-3">
                    <p className="m-0">
                      {ed.welcome_p1 ||
                        'This decision carries weight. Yet instead of clarity, families often face mixed messages — brochures that highlight only the best angles and calls that carefully sidestep what really matters. The result is more doubt, not confidence.'}
                    </p>
                    <p className="m-0 font-semibold text-[#0b1e4d]">
                      {ed.welcome_highlight || 'AdmissionQuest.com cuts through that noise.'}
                    </p>
                  </div>
                  <div className="space-y-3">
                    <p className="m-0">
                      {ed.welcome_p2 ||
                        'This platform exists for one reason — clarity. Real data. Clean comparisons. No paywalls. No pressure. Just information that helps you choose confidently, whether you\u2019re planning early schooling or mapping a professional degree.'}
                    </p>
                    <p className="m-0">
                      {ed.welcome_p3 ||
                        'From boarding schools to engineering colleges to management institutes, AdmissionQuest puts everything side by side so you can see what actually matters.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. Why Parents and Students Trust AdmissionQuest */}
              <div className="rounded-3xl bg-white border border-[#bfdbfe] shadow-sm p-6 sm:p-8 space-y-5">
                <div className="max-w-3xl">
                  <h3
                    className="text-xl sm:text-2xl font-bold text-[#0b1e4d] m-0"
                    style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                  >
                    {ed.trust_heading || 'Why Parents and Students Trust AdmissionQuest'}
                  </h3>
                  <p className="mt-1.5 text-sm sm:text-[15px] text-[#334e7b] m-0">
                    {ed.trust_sub || 'Every feature on AdmissionQuest.com serves a practical purpose. Nothing sits here just to look impressive.'}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {trustCards.map((card: any) => (
                    <div
                      key={card.num}
                      className="rounded-2xl bg-[#f8fbff] border border-[#dbeafe] p-5 space-y-2 flex flex-col"
                    >
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#0b1e4d] text-white text-xs font-bold">
                        {card.num}
                      </span>
                      <h4 className="text-sm sm:text-[15px] font-bold text-[#0b1e4d] m-0">{card.title}</h4>
                      <p className="text-xs sm:text-[13.5px] leading-relaxed text-[#475569] m-0">{card.body}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Three Category Deep-Dives (Boarding, Engineering, Management) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                {deepDives.map((col: any) => (
                  <div
                    key={col.heading}
                    className="rounded-3xl bg-white border border-[#bfdbfe] shadow-sm p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <h3
                        className="text-lg sm:text-xl font-bold text-[#0b1e4d] leading-snug m-0"
                        style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                      >
                        {col.heading}
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-[#334e7b] m-0">{col.intro}</p>
                      <div className="pt-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8] mb-2">
                          {col.subhead}
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-[13.5px] text-[#0b1e4d] m-0 pl-0 list-none">
                          {(col.points || []).map((pt: string) => (
                            <li key={pt} className="flex items-start gap-2">
                              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#1d4ed8] shrink-0" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <p className="text-xs font-semibold text-[#475569] m-0">{col.footer}</p>
                      <Link
                        href={col.href || '/colleges'}
                        className="inline-flex items-center text-xs font-bold text-[#1d4ed8] hover:text-[#0b1e4d] no-underline"
                      >
                        {col.cta}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* 4. How AdmissionQuest.com Actually Works */}
              <div className="rounded-3xl bg-white border border-[#bfdbfe] shadow-sm p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h3
                      className="text-xl sm:text-2xl font-bold text-[#0b1e4d] m-0"
                      style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                    >
                      {ed.how_heading || 'How AdmissionQuest.com Actually Works'}
                    </h3>
                    <p className="mt-1 text-sm text-[#334e7b] m-0">{ed.how_sub || 'No learning curve. No clutter.'}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#1d4ed8]">
                    {ed.how_tagline || 'That\u2019s how AdmissionQuest keeps the process honest.'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {steps.map((s: any) => (
                    <div key={s.step} className="rounded-2xl bg-[#f8fbff] border border-[#dbeafe] p-5 space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#1d4ed8]">{s.step}</span>
                      <h4 className="text-sm sm:text-[15px] font-bold text-[#0b1e4d] m-0">{s.title}</h4>
                      <p className="text-xs sm:text-[13.5px] leading-relaxed text-[#475569] m-0">{s.body}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5. What You Gain & Empowering Closing */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 rounded-3xl bg-white border border-[#bfdbfe] shadow-sm p-6 sm:p-8 space-y-4">
                  <h3
                    className="text-xl sm:text-2xl font-bold text-[#0b1e4d] m-0"
                    style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                  >
                    {ed.gain_heading || 'What You Gain by Using AdmissionQuest'}
                  </h3>
                  <p className="text-sm text-[#334e7b] m-0">
                    {ed.gain_sub || 'Time matters. Money matters. Peace of mind matters more.'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {gains.map((gain: string) => (
                      <div
                        key={gain}
                        className="rounded-xl bg-[#f8fbff] border border-[#dbeafe] px-4 py-3 text-xs sm:text-sm font-semibold text-[#0b1e4d] flex items-center gap-2.5"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#1d4ed8] shrink-0" />
                        <span>{gain}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-[#475569] m-0 pt-1">
                    {ed.gain_footer || 'AdmissionQuest.com doesn\u2019t tell you what to choose. It helps you understand why one option fits better than another.'}
                  </p>
                </div>

                <div
                  className="lg:col-span-5 rounded-3xl border border-[#1e3a8a]/30 p-6 sm:p-8 text-white flex flex-col justify-between gap-5 shadow-md"
                  style={{ background: 'linear-gradient(145deg, #0b1e4d 0%, #16337a 60%, #1e40af 100%)' }}
                >
                  <div className="space-y-3">
                    <h3
                      className="text-xl sm:text-2xl font-bold text-white m-0"
                      style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                    >
                      {ed.closing_heading || 'Education Decisions Should Feel Empowering'}
                    </h3>
                    <p className="text-sm text-[#dbeafe] leading-relaxed m-0">
                      {ed.closing_p1 ||
                        'Parents want reassurance. Students want direction. Both deserve transparency. That\u2019s why AdmissionQuest exists to bring structure, clarity, and fairness into education search across India.'}
                    </p>
                    <p className="text-sm font-semibold text-white m-0">
                      {ed.closing_p2 || 'If you\u2019re serious about choosing right, AdmissionQuest.com belongs in your decision process.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <Link
                      href="/compare"
                      className="px-4 py-2.5 rounded-xl bg-white text-[#0b1e4d] text-xs font-bold hover:bg-[#eff6ff] transition no-underline"
                    >
                      {ed.closing_cta1 || 'Compare Institutions →'}
                    </Link>
                    <a
                      href="#help"
                      aria-label="Open Homepage Free Counselling Form"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById('help')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#c2410c] text-white text-xs font-bold hover:brightness-110 transition no-underline"
                    >
                      {ed.closing_cta2 || 'Free Counselling'}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}
      </main>

      <SiteFooter
        siteConfig={siteConfig}
        places={homepage?.places}
        popularCourses={homepage?.popular_courses}
      />
      <EntryPromoModal
        floatingCtaLabel={siteConfig.floating_cta_label}
        floatingCtaShortLabel={siteConfig.floating_cta_short_label}
      />
      <Script src="/home-fx.js" strategy="afterInteractive" />
      <Script src="/aq-home-girl-fx.js" strategy="afterInteractive" />
    </>
  );
};

