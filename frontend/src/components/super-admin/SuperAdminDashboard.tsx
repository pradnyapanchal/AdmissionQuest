'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import '@/styles/super-admin.css';
import {
  LayoutDashboard,
  Home,
  Building2,
  PlusCircle,
  AlertTriangle,
  SearchCheck,
  MessageSquare,
  LogOut,
  ExternalLink,
  Trash2,
  ArrowLeft,
  GraduationCap,
  IndianRupee,
  Award,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  Shield,
  Users,
  Bell,
  Ticket,
  Sparkles,
  Image as ImageIcon,
  ListOrdered,
  Mail,
  Eye,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Send,
} from 'lucide-react';
import { api, clearAuthSession, getAccessToken } from '@/lib/api';
import { InstitutionRepeaterEditor } from './InstitutionRepeaterEditor';
import { AddInstitutionWizard } from './AddInstitutionWizard';
import { BoardingSchoolWizard } from './BoardingSchoolWizard';
import { PlansBillingAdmin } from './PlansBillingAdmin';
import { ChangeHistoryRevertPanel } from '../shared/ChangeHistoryRevertPanel';
import { ApprovalsCrmAdmin } from './ApprovalsCrmAdmin';
import { ViewsAndReviewsPanel } from './ViewsAndReviewsPanel';
import { ViewTrackingSettingsCard } from './ViewTrackingSettingsCard';
import { SeoSuiteAdmin } from './SeoSuiteAdmin';
import { LandingPagesSeoAdmin } from './LandingPagesSeoAdmin';
import { RichTextEditor } from '../RichTextEditor';
import { InstitutionRankerAdmin } from './InstitutionRankerAdmin';
import { BlogCmsAdmin } from './BlogCmsAdmin';
import { StaffManagementAdmin, BdmCounsellorCrmAdmin } from './StaffRbacAdmin';
import { SchoolSeoTitlesAdmin } from './SchoolSeoTitlesAdmin';
import { EmailTemplatesAdmin } from './EmailTemplatesAdmin';
import { SiteThemeSectionsStudio } from './SiteThemeSectionsStudio';
import { WebsiteStudio } from './website-studio/WebsiteStudio';
import { CategoryContactsAdmin } from './CategoryContactsAdmin';
import { FeeTiersAdmin } from './FeeTiersAdmin';
import { NotificationSettingsAdmin } from './NotificationSettingsAdmin';
import { CommandCenterOverview } from './CommandCenterOverview';
import { pushPanelNotification } from '@/components/NotificationBell';
import {
  WatermarkStudioAdmin,
  PhotoQueueAdmin,
  OwnersUsersAdmin,
  LeadsSegregationAdmin,
  SupportTicketsAdmin,
  BroadcastMessagesAdmin,
  SecurityAccountAdmin,
  TopListsCuratedAdmin,
  EditorialPagesCrudAdmin,
  PerInstitutionSeoTableAdmin,
  LegalPagesManagerAdmin,
  FaqsManagerAdmin,
  NotificationHistoryAdmin,
  AllInstitutionsFullDataAdmin,
} from './AdminCrmModules';
import { NotificationBell } from '../NotificationBell';
import { PortalLoadingLogo } from '../PortalLoadingLogo';
import { DataActionsBar } from '../DataActionsBar';
import { ImageUploadField } from '../ImageUploadField';
import { ColorPaletteButton } from '../ColorPaletteButton';

const LiveClock: React.FC = React.memo(() => {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) {
    return <span className="text-[10px] text-slate-400">Syncing time...</span>;
  }
  const dateStr = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return (
    <div className="flex items-center gap-2.5 tabular-nums">
      <Clock className="w-3.5 h-3.5 text-blue-300 shrink-0" />
      <div className="leading-tight">
        <div className="text-[11px] font-semibold text-white tracking-wide">{timeStr}</div>
        <div className="text-[10px] text-slate-300">{dateStr}</div>
      </div>
    </div>
  );
});
LiveClock.displayName = 'LiveClock';

type TabId =
  | 'overview'
  | 'history-revert'
  | 'cms'
  | 'appearance'
  | 'colleges'
  | 'edit-institution'
  | 'review-queue'
  | 'seo'
  | 'add-new'
  | 'leads'
  | 'boarding-schools'
  | 'boarding-fees'
  | 'boarding-media'
  | 'plans-billing'
  | 'approvals'
  | 'featured-schools'
  | 'featured-views'
  | 'featured-history'
  | 'manage-reviews'
  | 'views-reviews'
  | 'seo-suite'
  | 'landing-seo'
  | 'rank-institutions'
  | 'blogs-cms'
  | 'photo-queue'
  | 'watermark'
  | 'owners'
  | 'users'
  | 'support-tickets'
  | 'broadcasts'
  | 'security'
  | 'top-lists'
  | 'editorial-crud'
  | 'legal-pages'
  | 'faqs-manager'
  | 'notifications-history'
  | 'all-institutions-full'
  | 'bdm-leads'
  | 'counsellor-leads'
  | 'profile-counselling'
  | 'staff-management'
  | 'school-seo'
  | 'email-templates'
  | 'category-contacts'
  | 'fee-tiers'
  | 'notification-settings'
  | 'showcase';
type ImportMode = 'form' | 'excel' | 'csv' | 'json';

export const SuperAdminDashboard: React.FC = () => {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [sessionWarningSecs, setSessionWarningSecs] = useState<number | null>(null);
  const [allowedSections, setAllowedSections] = useState<string[]>(['*']);
  const canViewSection = (secId: string) =>
    allowedSections.includes('*') ||
    allowedSections.includes(secId) ||
    (secId.startsWith('cms-') && allowedSections.includes('cms'));
  const [tab, setTab] = useState<TabId>('overview');
  const [tabHistory, setTabHistory] = useState<TabId[]>([]);
  const [editorInitialTab, setEditorInitialTab] = useState<string>('basic');

  const navigateTab = (nextTab: TabId) => {
    if (nextTab === tab) return;
    setTabHistory((prev) => [...prev.slice(-20), tab]);
    setTab(nextTab);
    if (typeof window !== 'undefined') {
      window.history.pushState({ aqAdminTab: nextTab }, '');
    }
  };

  const handleAdminBack = () => {
    if (tab === 'edit-institution') {
      setEditingCollege(null);
      setEditingSchool(null);
    }
    if (tabHistory.length > 0) {
      const prevTab = tabHistory[tabHistory.length - 1];
      setTabHistory((h) => h.slice(0, -1));
      setTab(prevTab);
    } else if (tab !== 'overview') {
      setTab('overview');
    } else {
      router.back();
    }
  };

  useEffect(() => {
    const onPopState = () => {
      setTabHistory((prev) => {
        if (prev.length === 0) return prev;
        const prevTab = prev[prev.length - 1];
        if (prevTab !== 'edit-institution') {
          setEditingCollege(null);
          setEditingSchool(null);
        }
        setTab(prevTab);
        return prev.slice(0, -1);
      });
    };
    window.addEventListener('popstate', onPopState);
    const applyLinkTab = (link?: string) => {
      if (!link) return;
      try {
        const u = new URL(link, window.location.origin);
        const t = u.searchParams.get('tab') as TabId | null;
        if (t) setTab(t);
      } catch {}
    };
    applyLinkTab(window.location.href);
    const onNavEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ link?: string }>).detail;
      applyLinkTab(detail?.link);
    };
    window.addEventListener('aq-admin-navigate', onNavEvent);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('aq-admin-navigate', onNavEvent);
    };
  }, []);

  // Super Admin Session Expiration: 10-min inactivity / away-from-page timeout + 8-hour max session
  useEffect(() => {
    if (!authorized || typeof window === 'undefined') return;
    const IDLE_TIMEOUT_MS = 12 * 60 * 60 * 1000;
    const MAX_SESSION_MS = 7 * 24 * 60 * 60 * 1000;
    const WARN_BEFORE_MS = 90 * 1000;

    if (!localStorage.getItem('aq_admin_login_ts')) {
      localStorage.setItem('aq_admin_login_ts', String(Date.now()));
    }
    localStorage.setItem('aq_admin_last_activity', String(Date.now()));

    const touchActivity = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      localStorage.setItem('aq_admin_last_activity', String(Date.now()));
      setSessionWarningSecs(null);
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'focus'];
    events.forEach((ev) => window.addEventListener(ev, touchActivity, { passive: true }));

    const checkInterval = setInterval(() => {
      const now = Date.now();
      const loginTs = Number(localStorage.getItem('aq_admin_login_ts') || now);
      const lastAct = Number(localStorage.getItem('aq_admin_last_activity') || now);
      const idleElapsed = now - lastAct;
      const totalElapsed = now - loginTs;

      if (idleElapsed >= IDLE_TIMEOUT_MS || totalElapsed >= MAX_SESSION_MS) {
        clearAuthSession();
        localStorage.removeItem('aq_admin_login_ts');
        localStorage.removeItem('aq_admin_last_activity');
        router.replace('/super-admin/login?expired=1');
        return;
      }
      const idleRem = IDLE_TIMEOUT_MS - idleElapsed;
      if (idleRem <= WARN_BEFORE_MS) {
        setSessionWarningSecs(Math.ceil(idleRem / 1000));
      } else {
        setSessionWarningSecs(null);
      }
    }, 10000);

    return () => {
      clearInterval(checkInterval);
      events.forEach((ev) => window.removeEventListener(ev, touchActivity));
    };
  }, [authorized, router]);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ overview: true, approvals: true, seo_group: true });
  const toggleGroup = (id: string) => setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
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
  const [bgTask, setBgTask] = useState<{ active: boolean; progress: number; stage: string } | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [brokenReport, setBrokenReport] = useState<any>(null);
  const [checkingLinks, setCheckingLinks] = useState(false);

  // Full-width Institutions Manager & Dedicated Editor
  const [instSearch, setInstSearch] = useState('');
  const [instSectionFilter, setInstSectionFilter] = useState('');
  const [instStatusFilter, setInstStatusFilter] = useState('');
  const [instFeaturedFilter, setInstFeaturedFilter] = useState('');
  const [instPage, setInstPage] = useState(1);
  const [instTotal, setInstTotal] = useState(0);
  const [schoolsPage, setSchoolsPage] = useState(1);
  const [schoolsTotal, setSchoolsTotal] = useState(0);
  const [instLoading, setInstLoading] = useState(false);
  const [editingCollege, setEditingCollege] = useState<any>(null);
  const [editingSchool, setEditingSchool] = useState<any>(null);
  const [selectedCollegeIds, setSelectedCollegeIds] = useState<number[]>([]);
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<number[]>([]);
  const [lastCreatedLink, setLastCreatedLink] = useState<string>('');
  const [editTab, setEditTab] = useState<'basic' | 'packages' | 'seo' | 'warnings'>('basic');
  const [cmsSection, setCmsSection] = useState<'brand' | 'theme' | 'order' | 'headings' | 'social' | 'hero' | 'sections'>('brand');
  const [cmsPreviewOpen, setCmsPreviewOpen] = useState(false);
  const [cmsPreviewRoute, setCmsPreviewRoute] = useState('/');
  const [cmsPreviewRefresh, setCmsPreviewRefresh] = useState(0);

  useEffect(() => {
    try {
      const savedTab = sessionStorage.getItem('aq_sa_tab');
      if (savedTab && savedTab !== 'edit-institution') setTab(savedTab as TabId);
      const savedCms = sessionStorage.getItem('aq_sa_cms_sec');
      if (savedCms === 'brand' || savedCms === 'theme' || savedCms === 'order' || savedCms === 'headings' || savedCms === 'social' || savedCms === 'hero' || savedCms === 'sections') {
        setCmsSection(savedCms);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (tab !== 'edit-institution') sessionStorage.setItem('aq_sa_tab', tab);
    } catch {}
  }, [tab]);

  useEffect(() => {
    try {
      sessionStorage.setItem('aq_sa_cms_sec', cmsSection);
    } catch {}
  }, [cmsSection]);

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
    rating: '',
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
  const [showcaseSelectedIds, setShowcaseSelectedIds] = useState<Set<number>>(new Set());
  const [showcaseBulkAddIds, setShowcaseBulkAddIds] = useState<Set<number>>(new Set());
  const [showcaseBulkSearch, setShowcaseBulkSearch] = useState('');
  const [showcaseBulkBusy, setShowcaseBulkBusy] = useState(false);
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
    image_alt_text: '',
  });

  const loadCollegesPage = async (pageNum: number) => {
    setInstLoading(true);
    try {
      const p = new URLSearchParams({ page: String(pageNum), page_size: '50', _t: String(Date.now()) });
      if (instSearch.trim()) p.set('search', instSearch.trim());
      if (instSectionFilter && instSectionFilter !== 'boarding_school') p.set('section', instSectionFilter);
      if (instStatusFilter) p.set('status', instStatusFilter);
      if (instFeaturedFilter) p.set('is_featured', instFeaturedFilter);
      const cRes = await api.get(`/colleges/?${p.toString()}`);
      setColleges(cRes.data?.results || cRes.data || []);
      setInstTotal(cRes.data?.count ?? (cRes.data?.results || cRes.data || []).length);
      setInstPage(pageNum);
    } finally {
      setInstLoading(false);
    }
  };

  const loadBoardingSchoolsPage = async (pageNum: number) => {
    setInstLoading(true);
    try {
      const p = new URLSearchParams({ page: String(pageNum), page_size: '50', _t: String(Date.now()) });
      if (instSearch.trim()) p.set('search', instSearch.trim());
      if (instStatusFilter) p.set('status', instStatusFilter);
      if (instFeaturedFilter) p.set('is_featured', instFeaturedFilter);
      const bRes = await api.get(`/boarding-schools/?${p.toString()}`);
      setSchools(bRes.data?.results || bRes.data || []);
      setSchoolsTotal(bRes.data?.count ?? (bRes.data?.results || bRes.data || []).length);
      setSchoolsPage(pageNum);
    } finally {
      setInstLoading(false);
    }
  };

  const loadAll = async (pageNum = instPage, schoolPageNum = schoolsPage) => {
    try {
      const ts = String(Date.now());
      const cParams = new URLSearchParams({ page: String(pageNum), page_size: '50', _t: ts });
      if (instSearch.trim()) cParams.set('search', instSearch.trim());
      if (instSectionFilter && instSectionFilter !== 'boarding_school') cParams.set('section', instSectionFilter);
      if (instStatusFilter) cParams.set('status', instStatusFilter);
      if (instFeaturedFilter) cParams.set('is_featured', instFeaturedFilter);

      const bParams = new URLSearchParams({ page: String(schoolPageNum), page_size: '50', _t: ts });
      if (instSearch.trim()) bParams.set('search', instSearch.trim());
      if (instStatusFilter) bParams.set('status', instStatusFilter);
      if (instFeaturedFilter) bParams.set('is_featured', instFeaturedFilter);

      const safeGet = (url: string) =>
        api.get(url).catch((e: any) => {
          if (e?.response?.status === 401 || e?.response?.status === 403) throw e;
          return { data: null };
        });
      const [sRes, hpRes, cRes, fRes, bRes, lRes, seoRes] = await Promise.all([
        safeGet(`/auth/dashboard-stats/?_t=${ts}`),
        safeGet(`/sections/homepage/?_t=${ts}`),
        safeGet(`/colleges/?${cParams.toString()}`),
        safeGet('/colleges/?has_warnings=true&page_size=50'),
        safeGet(`/boarding-schools/?${bParams.toString()}`),
        safeGet('/leads/?page_size=100'),
        safeGet('/sections/seo-pages/'),
      ]);
      if (sRes.data) setStats(sRes.data);
      if (hpRes.data) {
        setCms(hpRes.data?.content || { site_config: {} });
        setFeatured(hpRes.data?.featured || []);
        setRecommended(hpRes.data?.recommended || []);
        setRankings(hpRes.data?.rankings || []);
      }
      if (cRes.data) {
        setColleges(cRes.data?.results || cRes.data || []);
        setInstTotal(cRes.data?.count ?? (cRes.data?.results || cRes.data || []).length);
      }
      if (fRes.data) setFlaggedColleges(fRes.data?.results || fRes.data || []);
      if (bRes.data) {
        setSchools(bRes.data?.results || bRes.data || []);
        setSchoolsTotal(bRes.data?.count ?? (bRes.data?.results || bRes.data || []).length);
      }
      if (lRes.data) setLeads(lRes.data?.results || lRes.data || []);
      if (seoRes.data) setSeoPages(seoRes.data?.results || seoRes.data || []);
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
    void triggerInstantRevalidate(['/', '/colleges', '/engineering-colleges', '/management-colleges']);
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
      image_alt_text: editingCollege.image_alt_text,
      custom_tabs: editingCollege.custom_tabs || [],
      section_headings: editingCollege.section_headings || {},
      fee_breakdown_override: editingCollege.fee_breakdown_override || {},
    });
    setMsg(`Saved changes for ${editingCollege.name}!`);
    const savedSlug = editingCollege.slug;
    setEditingCollege(null);
    void triggerInstantRevalidate(['/', '/colleges', '/engineering-colleges', '/management-colleges', ...(savedSlug ? [`/college/${savedSlug}`] : [])]);
    loadAll();
  };

  useEffect(() => {
    if (!getAccessToken()) return;
    const t = setTimeout(async () => {
      try {
        const ts = String(Date.now());
        const cParams = new URLSearchParams({ page: '1', page_size: '50', _t: ts });
        if (instSearch.trim()) cParams.set('search', instSearch.trim());
        if (instSectionFilter && instSectionFilter !== 'boarding_school') cParams.set('section', instSectionFilter);
        if (instStatusFilter) cParams.set('status', instStatusFilter);
        if (instFeaturedFilter) cParams.set('is_featured', instFeaturedFilter);

        const bParams = new URLSearchParams({ page: '1', page_size: '50', _t: ts });
        if (instSearch.trim()) bParams.set('search', instSearch.trim());
        if (instStatusFilter) bParams.set('status', instStatusFilter);
        if (instFeaturedFilter) bParams.set('is_featured', instFeaturedFilter);

        const [cRes, bRes] = await Promise.all([
          api.get(`/colleges/?${cParams.toString()}`),
          api.get(`/boarding-schools/?${bParams.toString()}`),
        ]);
        setColleges(cRes.data?.results || cRes.data || []);
        setInstTotal(cRes.data?.count ?? (cRes.data?.results || cRes.data || []).length);
        setInstPage(1);
        setSchools(bRes.data?.results || bRes.data || []);
        setSchoolsTotal(bRes.data?.count ?? (bRes.data?.results || bRes.data || []).length);
        setSchoolsPage(1);
      } catch {}
    }, 250);
    return () => clearTimeout(t);
  }, [instSearch, instSectionFilter, instStatusFilter, instFeaturedFilter]);

  useEffect(() => {
    if (!authorized) return;
    const fetchPending = async () => {
      try {
        const [regRes, chgRes] = await Promise.all([
          api.get('/auth/registrations/').catch(() => ({ data: [] })),
          api.get('/auth/owner-changes/').catch(() => ({ data: [] })),
        ]);
        const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);
        const pReg = pick(regRes.data).filter((x: any) => x.status === 'pending').length;
        const pChg = pick(chgRes.data).filter((x: any) => x.status === 'pending').length;
        setPendingApprovalsCount(pReg + pChg);
      } catch {}
    };
    fetchPending();
    const id = setInterval(fetchPending, 15000);
    window.addEventListener('focus', fetchPending);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', fetchPending);
    };
  }, [authorized]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setAuthChecked(true);
      setAuthorized(false);
      router.replace('/super-admin/login');
      return;
    }
    api
      .get('/auth/me/')
      .then((res) => {
        const u = res.data;
        const ok = Boolean(u?.is_superuser || u?.is_staff || u?.role === 'admin');
        if (!ok) {
          setAuthorized(false);
          setAuthChecked(true);
          router.replace('/super-admin/login');
          return;
        }
        const secs: string[] = u?.is_superuser ? ['*'] : (Array.isArray(u?.allowed_sections) ? u.allowed_sections : ['*']);
        setAllowedSections(secs);
        if (!secs.includes('*') && !secs.includes('overview') && secs.length > 0) {
          setTab(secs[0] as TabId);
        }
        setAuthorized(true);
        setAuthChecked(true);
        if (secs.includes('*') || secs.includes('overview')) {
          loadAll();
        }
      })
      .catch(() => {
        setAuthorized(false);
        setAuthChecked(true);
        router.replace('/super-admin/login');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      overview_text: page.overview_text ?? '',
      why_popular_text: page.why_popular_text ?? '',
      admission_process_text: page.admission_process_text ?? '',
      how_to_choose_text: page.how_to_choose_text ?? '',
      methodology_text: page.methodology_text ?? '',
      bottom_text: page.bottom_text ?? '',
    });
    setMsg(`Saved SEO metadata for "${page.page_key}"!`);
    void triggerInstantRevalidate(['/', '/colleges', '/boarding-schools', ...(page.url_path ? [`/${String(page.url_path).replace(/^\/+/, '')}`] : [])]);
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
    void triggerInstantRevalidate(['/', '/colleges', '/boarding-schools']);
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

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: number; title: string; type: 'success' | 'error' | 'info' }>>([]);

  const addToast = (title: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, title, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  useEffect(() => {
    if (!msg) return;
    pushPanelNotification('Super Admin Update', msg);
    addToast(msg, 'success');
    setMsg('');
  }, [msg]);

  const triggerInstantRevalidate = async (paths: string[] = ['/']) => {
    try {
      const tok = getAccessToken();
      await fetch('/api/revalidate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
        },
        body: JSON.stringify({ paths }),
      });
    } catch {
      /* non-blocking */
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cms?.id) return;
    await api.patch(`/sections/content/${cms.id}/`, cms);
    await triggerInstantRevalidate(['/', '/colleges', '/engineering-colleges', '/management-colleges', '/boarding-schools', '/blogs']);
    addToast('Homepage settings saved & synced live!');
    setMsg('Homepage content saved to PostgreSQL!');
    loadAll();
  };

  const handleResetCmsDefaults = async () => {
    if (!cms?.id) return;
    if (!confirm('Reset Homepage Hero, Banners, Theme & Section Order to default and save immediately?')) return;
    const resetPayload = {
      ...cms,
      hero_tag: 'Admissions open 2027–28',
      hero_title: 'Choose the campus that shapes your',
      hero_title_em: 'future.',
      hero_subtitle: 'Compare verified fees, admission dates and rankings across 6,000+ management and engineering colleges in 620 cities — then talk to a free counsellor.',
      paths_eyebrow: 'Choose your path',
      paths_heading: 'Three routes. One clear way to compare.',
      site_config: {
        ...(cms.site_config || {}),
        section_flags: {},
      },
    };
    setCms(resetPayload);
    await api.patch(`/sections/content/${cms.id}/`, resetPayload);
    await triggerInstantRevalidate(['/']);
    addToast('Homepage reset to defaults & synced live!');
    setMsg('Homepage reset to defaults and saved to PostgreSQL!');
    loadAll();
  };

  const logout = () => {
    clearAuthSession();
    router.push('/super-admin/login');
  };

  const [adminTheme, setAdminTheme] = useState({
    bg: 'sky',
    gradient: true,
    fontSize: 'normal',
    fontFamily: 'Plus Jakarta Sans',
    darkMode: false,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem('aq_admin_theme_cfg');
      if (raw) setAdminTheme((prev) => ({ ...prev, ...JSON.parse(raw) }));
    } catch {}
    api
      .get('/auth/security-account/')
      .then((r) => {
        const remote = r.data?.appearance_prefs?.admin_theme_cfg;
        if (remote && typeof remote === 'object') {
          setAdminTheme((prev) => ({ ...prev, ...remote }));
          try {
            localStorage.setItem('aq_admin_theme_cfg', JSON.stringify(remote));
          } catch {}
        }
      })
      .catch(() => null);
  }, []);

  const updateAdminTheme = (patch: Partial<typeof adminTheme>) => {
    setAdminTheme((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('aq_admin_theme_cfg', JSON.stringify(next));
      } catch {}
      api.patch('/auth/security-account/', { appearance_prefs: { admin_theme_cfg: next } }).catch(() => null);
      return next;
    });
  };

  if (!authChecked || !authorized) {
    return <PortalLoadingLogo label="Verifying Super Admin Session..." />;
  }

  const ADMIN_BG_STYLES: Record<string, { grad: string; solid: string }> = {
    sky: { grad: 'linear-gradient(135deg, #dbeafe 0%, #eff6ff 50%, #f8fafc 100%)', solid: '#eff6ff' },
    purple: { grad: 'linear-gradient(135deg, #f3e8ff 0%, #faf5ff 50%, #fdf4ff 100%)', solid: '#faf5ff' },
    'navy-light': { grad: 'linear-gradient(135deg, #cbd5e1 0%, #e2e8f0 50%, #eff6ff 100%)', solid: '#e2e8f0' },
    mint: { grad: 'linear-gradient(135deg, #d1fae5 0%, #ecfdf5 50%, #f0fdfa 100%)', solid: '#ecfdf5' },
    lavender: { grad: 'linear-gradient(135deg, #e0e7ff 0%, #ede9fe 50%, #faf5ff 100%)', solid: '#f5f3ff' },
    ivory: { grad: 'linear-gradient(135deg, #fef3c7 0%, #fffbeb 50%, #fff7ed 100%)', solid: '#fffbeb' },
    rose: { grad: 'linear-gradient(135deg, #ffe4e6 0%, #fff1f2 50%, #fff5f5 100%)', solid: '#fff1f2' },
    white: { grad: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)', solid: '#ffffff' },
  };
  const chosenBg = ADMIN_BG_STYLES[adminTheme.bg] || ADMIN_BG_STYLES.sky;
  const adminBgValue = adminTheme.gradient ? chosenBg.grad : chosenBg.solid;
  const adminFontSize = adminTheme.fontSize === 'small' ? '13px' : adminTheme.fontSize === 'large' ? '16px' : '14px';

  const adminFontScale = adminTheme.fontSize === 'small' ? '0.92' : adminTheme.fontSize === 'large' ? '1.12' : '1';

  const QUICK_NAV_ITEMS: Array<{ id: TabId; label: string; group: string }> = [
    { id: 'overview', label: 'Overview & Dashboard', group: 'Dashboard & Activity History' },
    { id: 'approvals', label: 'Profile Ownership & Claim Approvals', group: 'College & School Profile Owners' },
    { id: 'colleges', label: 'Manage Colleges & Schools', group: 'Institutions Directory' },
    { id: 'add-new', label: 'Add / Import Institutions', group: 'Institutions Directory' },
    { id: 'blogs-cms', label: 'Blogs & Guides', group: 'SEO, Blogs & Site Content' },
    { id: 'cms', label: 'Website Studio (Brand & Theme)', group: 'Platform Appearance & Security' },
    { id: 'email-templates', label: 'Email Studio, Gmail SMTP & Campaigns', group: 'Email Studio & Domain SMTP' },
    { id: 'leads', label: 'All Student Enquiries & Leads', group: 'Students, Enquiries & Counselling' },
    { id: 'profile-counselling', label: 'Profile Counselling Leads (Paid / Unpaid)', group: 'Students, Enquiries & Counselling' },
    { id: 'owners', label: 'College & School Profile Owners & Plans', group: 'College & School Profile Owners' },
    { id: 'users', label: 'Students & Registered Users', group: 'Students, Enquiries & Counselling' },
    { id: 'manage-reviews', label: 'Manage Reviews', group: 'College & School Profile Owners' },
    { id: 'plans-billing', label: 'Subscription Plans, Sales & Invoices', group: 'Plans, Billing & Staff' },
    { id: 'staff-management', label: 'Staff Roles & Permissions', group: 'Plans, Billing & Staff' },
    { id: 'security', label: 'Super Admin Security & Account', group: 'Platform Appearance & Security' },
    { id: 'appearance', label: 'Admin Appearance & Themes', group: 'Platform Appearance & Security' },
  ];

  const matchingQuickNav = globalSearch.trim()
    ? QUICK_NAV_ITEMS.filter(
        (it) =>
          canViewSection(it.id) &&
          (it.label.toLowerCase().includes(globalSearch.toLowerCase()) ||
            it.group.toLowerCase().includes(globalSearch.toLowerCase()))
      ).slice(0, 7)
    : [];

  const activeNavMeta = QUICK_NAV_ITEMS.find((it) => it.id === tab) || {
    id: tab,
    label: tab.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    group: 'Super Admin',
  };

  return (
    <div
      className={`min-h-screen text-slate-900 aq-sa-root aq-sa-shell ${adminTheme.darkMode ? 'aq-sa-dark' : ''}`}
      style={{ background: adminTheme.darkMode ? undefined : adminBgValue, fontSize: adminFontSize, fontFamily: adminTheme.fontFamily }}
    >
      <style>{`
        .aq-sa-root, .aq-sa-root main, .aq-sa-root input, .aq-sa-root select, .aq-sa-root textarea, .aq-sa-root button {
          font-family: ${adminTheme.fontFamily}, 'Plus Jakarta Sans', system-ui, sans-serif !important;
        }
      `}</style>
      <header
        className="sticky top-0 z-40 h-[57px] flex items-center justify-between border-b border-slate-800/80 text-white px-3 md:px-5 py-2.5 gap-2"
        style={{
          background: 'linear-gradient(125deg, #0b162e 0%, #0f1e3d 55%, #162b54 100%)',
          boxShadow: '0 4px 18px rgba(8, 17, 34, 0.28)',
        }}
      >
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-blue-400/40 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            {mobileDrawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <img src="/logo.png" alt="AdmissionQuest" className="h-7 md:h-8 w-auto object-contain shrink-0" />
          <span className="font-semibold text-sm tracking-tight text-white truncate">
            Admission<b className="text-[#7db4ff]">Quest</b>
          </span>
          <span className="hidden sm:inline-flex text-[11px] px-2.5 py-0.5 rounded-full bg-blue-800 border border-blue-500 text-blue-100 font-semibold shrink-0">
            Super Admin
          </span>
        </div>

        {/* Global Top Bar Search */}
        <div className="relative hidden md:flex items-center flex-1 max-w-sm mx-2">
          <Search className="w-3.5 h-3.5 text-blue-200/80 absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Jump to module, blogs, emails, colleges..."
            aria-label="Search admin sections"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-blue-200/70 focus:outline-none focus:bg-white/15 focus:border-blue-400"
          />
          {matchingQuickNav.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl bg-white text-slate-800 shadow-xl border border-slate-200 overflow-hidden z-50">
              {matchingQuickNav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigateTab(item.id);
                    setGlobalSearch('');
                  }}
                  className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 flex items-center justify-between border-b border-slate-100 last:border-b-0 cursor-pointer"
                >
                  <span className="font-semibold text-slate-900">{item.label}</span>
                  <span className="text-[10px] text-slate-400">{item.group}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => updateAdminTheme({ darkMode: !adminTheme.darkMode })}
            title={adminTheme.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={adminTheme.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-blue-400/50 bg-blue-800/50 text-white transition hover:bg-blue-700 cursor-pointer"
          >
            {adminTheme.darkMode ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <NotificationBell dark />
          <button
            type="button"
            onClick={handleAdminBack}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-400/60 bg-blue-800/60 px-2 sm:px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-blue-400/60 bg-blue-800/60 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
          >
            Live Site ↗
          </a>

          {/* Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/50 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-blue-500 text-[10px] font-bold flex items-center justify-center">SA</span>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </button>
            {profileMenuOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-52 rounded-xl bg-white text-slate-800 shadow-xl border border-slate-200 overflow-hidden z-50 text-xs">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100">
                  <div className="font-bold text-slate-900">Super Admin Portal</div>
                  <div className="text-[10px] text-slate-500">Full Access · Live DB Sync</div>
                </div>
                <button
                  type="button"
                  onClick={() => { navigateTab('appearance'); setProfileMenuOpen(false); }}
                  className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Appearance &amp; Theme
                </button>
                <button
                  type="button"
                  onClick={() => { navigateTab('security'); setProfileMenuOpen(false); }}
                  className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 text-blue-600" /> Security &amp; Account
                </button>
                <a
                  href="/"
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setProfileMenuOpen(false)}
                  className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center gap-2"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" /> View Public Website
                </a>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full px-3.5 py-2 text-left text-rose-700 hover:bg-rose-50 border-t border-slate-100 flex items-center gap-2 font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-57px)] w-full relative">
        {mobileDrawerOpen && (
          <div
            className="fixed inset-0 bg-slate-950/50 z-40 lg:hidden"
            onClick={() => setMobileDrawerOpen(false)}
          />
        )}
        {/* RESPONSIVE ROLE-BASED SIDEBAR (Desktop collapsible + Mobile drawer) */}
        <aside
          className={`${
            mobileDrawerOpen ? 'fixed inset-y-0 left-0 top-[57px] z-50 flex' : 'hidden lg:flex sticky top-[57px]'
          } h-[calc(100vh-57px)] shrink-0 bg-[#0f1e3d] text-slate-100 flex-col justify-between transition-all duration-200 border-r border-slate-800/80 shadow-[4px_0_16px_rgba(8,17,34,0.14)] ${
            railCollapsed && !mobileDrawerOpen ? 'w-[60px]' : 'w-[272px]'
          }`}
        >
          <div className="flex-1 p-2.5 space-y-2 overflow-y-auto aq-sa-nav-scroll">
            <button
              type="button"
              onClick={() => setRailCollapsed(!railCollapsed)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-medium text-slate-300 hover:bg-white/10 border border-white/10"
            >
              {!railCollapsed && <span className="uppercase tracking-wider text-[10px] text-slate-400">Navigation</span>}
              <span>{railCollapsed ? '»' : '«'}</span>
            </button>

            {[
              {
                id: 'overview',
                title: 'Dashboard & Activity History',
                items: [
                  { id: 'overview', icon: <LayoutDashboard className="w-3.5 h-3.5" />, label: 'Overview & Dashboard' },
                  { id: 'notifications-history', icon: <Bell className="w-3.5 h-3.5" />, label: 'Notification History' },
                  { id: 'history-revert', icon: <Clock className="w-3.5 h-3.5" />, label: 'Change History & Revert' },
                ],
              },
              {
                id: 'leads_group',
                title: 'Students, Enquiries & Counselling',
                items: [
                  { id: 'leads', icon: <MessageSquare className="w-3.5 h-3.5" />, label: `All Student Enquiries (${leads.length})` },
                  { id: 'profile-counselling', icon: <GraduationCap className="w-3.5 h-3.5" />, label: 'Profile Counselling Leads (Paid / Unpaid)' },
                  { id: 'users', icon: <Users className="w-3.5 h-3.5" />, label: 'Registered Students & Users' },
                  { id: 'support-tickets', icon: <Ticket className="w-3.5 h-3.5" />, label: 'Support Tickets' },
                ],
              },
              {
                id: 'people',
                title: 'College & School Profile Owners',
                items: [
                  { id: 'owners', icon: <Building2 className="w-3.5 h-3.5" />, label: 'College & School Profile Owners & Plans' },
                  {
                    id: 'approvals',
                    icon: <LayoutDashboard className="w-3.5 h-3.5" />,
                    label: `Pending Ownership & Claim Approvals${pendingApprovalsCount > 0 ? ` (${pendingApprovalsCount})` : ''}`,
                  },
                  { id: 'review-queue', icon: <AlertTriangle className="w-3.5 h-3.5" />, label: `Profile Data Review Queue (${flaggedColleges.length})` },
                  { id: 'photo-queue', icon: <ImageIcon className="w-3.5 h-3.5" />, label: 'Photos & Media Approvals' },
                  { id: 'manage-reviews', icon: <BookOpen className="w-3.5 h-3.5" />, label: 'Manage Reviews' },
                ],
              },
              {
                id: 'colleges',
                title: 'Institutions Directory',
                items: [
                  {
                    id: 'colleges',
                    icon: <Building2 className="w-3.5 h-3.5" />,
                    label: `Manage Colleges & Schools (${(stats?.colleges_count ?? colleges.length) + (stats?.boarding_schools_count ?? schools.length)})`,
                  },
                  { id: 'all-institutions-full', icon: <Building2 className="w-3.5 h-3.5" />, label: 'All Institution Data (Incl. Hidden)' },
                  { id: 'add-new', icon: <PlusCircle className="w-3.5 h-3.5" />, label: 'Add College / Import' },
                  { id: 'add-boarding', icon: <PlusCircle className="w-3.5 h-3.5" />, label: 'Add Boarding School' },
                  { id: 'boarding-schools', icon: <GraduationCap className="w-3.5 h-3.5" />, label: 'Boarding Directory' },
                  { id: 'boarding-fees', icon: <IndianRupee className="w-3.5 h-3.5" />, label: 'Boarding Fees & Admissions' },
                  { id: 'boarding-media', icon: <ImageIcon className="w-3.5 h-3.5" />, label: 'Boarding Results & Media' },
                  { id: 'rank-institutions', icon: <Award className="w-3.5 h-3.5" />, label: 'Rank Institutions' },
                  { id: 'showcase', icon: <Award className="w-3.5 h-3.5" />, label: 'Homepage Showcase' },
                  { id: 'featured-schools', icon: <GraduationCap className="w-3.5 h-3.5" />, label: `Featured Lists (${stats?.featured_count ?? 0})` },
                  { id: 'top-lists', icon: <ListOrdered className="w-3.5 h-3.5" />, label: 'Top Schools & Curated Lists' },
                  { id: 'featured-views', icon: <Eye className="w-3.5 h-3.5" />, label: 'Featured Views & Counts' },
                  { id: 'featured-history', icon: <Clock className="w-3.5 h-3.5" />, label: 'Featured History & Revert' },
                ],
              },
              {
                id: 'email_group',
                title: 'Email Studio & Domain SMTP',
                items: [
                  { id: 'email-templates', icon: <Mail className="w-3.5 h-3.5" />, label: 'Email Templates, Gmail SMTP & DNS' },
                  { id: 'broadcasts', icon: <Bell className="w-3.5 h-3.5" />, label: 'Profile Owner Broadcasts' },
                ],
              },
              {
                id: 'billing',
                title: 'Plans, Billing & Staff',
                items: [
                  { id: 'plans-billing', icon: <IndianRupee className="w-3.5 h-3.5" />, label: 'Subscription Plans & Invoices' },
                  { id: 'staff-management', icon: <Users className="w-3.5 h-3.5" />, label: 'Staff Roles & Permissions' },
                ],
              },
              {
                id: 'seo_group',
                title: 'SEO, Blogs & Site Content',
                items: [
                  { id: 'landing-seo', icon: <SearchCheck className="w-3.5 h-3.5" />, label: 'Listing & Landing Page SEO Content' },
                  { id: 'school-seo', icon: <SearchCheck className="w-3.5 h-3.5" />, label: 'Institution Meta & URL SEO' },
                  { id: 'seo', icon: <SearchCheck className="w-3.5 h-3.5" />, label: 'SEO & Redirects Manager' },
                  { id: 'seo-suite', icon: <SearchCheck className="w-3.5 h-3.5" />, label: 'SEO Health & CWV Suite' },
                  { id: 'blogs-cms', icon: <SearchCheck className="w-3.5 h-3.5" />, label: 'Blogs & Guides' },
                  { id: 'editorial-crud', icon: <Home className="w-3.5 h-3.5" />, label: 'About Us & Guides' },
                  { id: 'faqs-manager', icon: <MessageSquare className="w-3.5 h-3.5" />, label: 'FAQs Manager' },
                  { id: 'legal-pages', icon: <Shield className="w-3.5 h-3.5" />, label: 'Privacy, Terms & Refund Pages' },
                ],
              },
              {
                id: 'site_settings',
                title: 'Platform Appearance & Security',
                items: [
                  { id: 'cms', icon: <Home className="w-3.5 h-3.5" />, label: 'Website Studio & Branding' },
                  { id: 'appearance', icon: <Sparkles className="w-3.5 h-3.5" />, label: 'Admin Appearance & Themes' },
                  { id: 'category-contacts', icon: <Bell className="w-3.5 h-3.5" />, label: 'Category Helpline Contacts' },
                  { id: 'fee-tiers', icon: <Sparkles className="w-3.5 h-3.5" />, label: 'Fee Tiers (Low / Average / Elite)' },
                  { id: 'notification-settings', icon: <Bell className="w-3.5 h-3.5" />, label: 'Notification & Bell Controls' },
                  { id: 'watermark', icon: <Sparkles className="w-3.5 h-3.5" />, label: 'Watermark Studio' },
                  { id: 'security', icon: <Shield className="w-3.5 h-3.5" />, label: 'Super Admin Security & Account' },
                ],
              },
            ]
              .map((g) => ({
                ...g,
                items: g.items.filter((it: any) => canViewSection(it.id)),
              }))
              .filter((g) => g.items.length > 0)
              .map((group) => {
              const isOpen = Boolean(openGroups[group.id]);
              return (
                <div key={group.id} className="space-y-0.5">
                  {!railCollapsed && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      className="sticky top-0 z-10 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#0f1e3d]/95 backdrop-blur-xs text-[10px] font-semibold uppercase tracking-wider text-slate-300 hover:text-white cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-1.5 min-w-0 leading-snug">
                        <span>{group.title}</span>
                        {group.id === 'people' && pendingApprovalsCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[9px] font-bold">
                            {pendingApprovalsCount}
                          </span>
                        )}
                      </span>
                      {isOpen ? <ChevronDown className="w-3 h-3 shrink-0" /> : <ChevronRight className="w-3 h-3 shrink-0" />}
                    </button>
                  )}
                  {(railCollapsed || isOpen) && (
                    <div className="space-y-0.5">
                      {group.items.map((t) => {
                        const isActive =
                          t.id === 'add-boarding'
                            ? tab === 'add-new' && targetSection === 'boarding_school'
                            : t.id === 'add-new'
                            ? tab === 'add-new' && targetSection !== 'boarding_school'
                            : t.id.startsWith('cms-')
                            ? tab === 'cms' && cmsSection === t.id.replace('cms-', '')
                            : tab === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              if (t.id === 'add-boarding') {
                                setTargetSection('boarding_school');
                                setImportMode('form');
                                navigateTab('add-new');
                              } else if (t.id === 'add-new') {
                                setTargetSection('management');
                                navigateTab('add-new');
                              } else if (t.id.startsWith('cms-')) {
                                setCmsSection(t.id.replace('cms-', '') as 'brand' | 'theme' | 'order' | 'social' | 'hero' | 'sections');
                                navigateTab('cms');
                              } else {
                                navigateTab(t.id as TabId);
                              }
                              setMobileDrawerOpen(false);
                            }}
                            title={t.label}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium transition text-left cursor-pointer ${
                              isActive
                                ? 'bg-blue-600 text-white shadow-xs font-semibold'
                                : 'text-slate-300 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span className="shrink-0 opacity-90">{t.icon}</span>
                            {!railCollapsed && <span className="leading-snug break-words">{t.label}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {!railCollapsed && (
            <div className="p-3 border-t border-white/10 bg-[#0b162e]">
              <LiveClock />
            </div>
          )}
        </aside>

        {/* FULL-WIDTH MAIN CONTENT AREA */}
        <main className="flex-1 min-w-0 p-4 md:p-6 space-y-4 bg-transparent text-xs">
        {initialLoading && (
          <PortalLoadingLogo inline light label="Loading Super Admin Workspace..." />
        )}
        {!initialLoading && (
        <>
        {/* Consistent Breadcrumb & Page Header with Action Button */}
        {tab !== 'overview' && (
          <div className="sa-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                <button type="button" onClick={() => navigateTab('overview')} className="hover:text-blue-700 cursor-pointer">
                  Super Admin
                </button>
                <ChevronRight className="w-3 h-3 opacity-60" />
                <span>{activeNavMeta.group}</span>
                <ChevronRight className="w-3 h-3 opacity-60" />
                <span className="text-blue-700 font-semibold truncate">{activeNavMeta.label}</span>
              </nav>
              <div className="flex items-center gap-2 mt-0.5">
                <h1 className="text-base md:text-lg font-bold tracking-tight text-slate-900 truncate">
                  {activeNavMeta.label}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live DB Sync
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {tab === 'colleges' && (
                <button type="button" onClick={() => { setTargetSection('management'); navigateTab('add-new'); }} className="btn">
                  <PlusCircle className="w-3.5 h-3.5" /> Add Institution
                </button>
              )}
              {tab === 'email-templates' && (
                <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('aq-open-broadcast-composer'))} className="btn">
                  <Send className="w-3.5 h-3.5" /> New Email Broadcast
                </button>
              )}
              <button type="button" onClick={() => { loadAll(); triggerInstantRevalidate(['/']); addToast('Workspace refreshed & synced!'); }} className="btn o">
                Refresh Data
              </button>
            </div>
          </div>
        )}
        {bgTask?.active && tab !== 'add-new' && (
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex-1 min-w-[220px] space-y-1.5">
              <div className="flex items-center justify-between font-semibold">
                <span>⏳ Background Save / Import Running: {bgTask.stage || 'Processing...'}</span>
                <span className="tabular-nums">{bgTask.progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${Math.max(4, bgTask.progress)}%` }} />
              </div>
            </div>
            <button type="button" onClick={() => setTab('add-new')} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs text-xs py-1.5 px-3 shrink-0">
              View Progress →
            </button>
          </div>
        )}
        {checkingLinks && tab !== 'seo' && (
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <span className="font-semibold">⏳ Background Broken Link Scan is running in SEO &amp; URLs Manager...</span>
            <button type="button" onClick={() => setTab('seo')} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs text-xs py-1.5 px-3 shrink-0">
              View Scan →
            </button>
          </div>
        )}
        {sessionWarningSecs !== null && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center justify-between gap-2">
            <span>
              <strong>Session Expiring Soon:</strong> Your Super Admin session will expire in {sessionWarningSecs}s due to inactivity.
            </span>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('aq_admin_last_activity', String(Date.now()));
                setSessionWarningSecs(null);
              }}
              className="px-3 py-1 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer"
            >
              Stay Signed In
            </button>
          </div>
        )}

        <div className={tab === 'overview' ? 'space-y-5' : 'hidden'}>
            {/* 6-Stat Study-Icon Overview Strip (No Trophy or Star Icons) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Institutions', val: stats?.total_institutions ?? ((stats?.colleges_count ?? colleges.length) + (stats?.boarding_schools_count ?? schools.length)), sub: `${stats?.colleges_count ?? colleges.length} Colleges · ${stats?.boarding_schools_count ?? schools.length} Schools`, icon: <Building2 className="w-4 h-4 text-blue-600" />, tabTarget: 'colleges' as TabId, bg: 'bg-blue-50 border-blue-200/70' },
                { label: 'Owners', val: stats?.owners_count ?? stats?.verified_owners ?? 'Live', sub: `${pendingApprovalsCount} pending approvals`, icon: <UserCheck className="w-4 h-4 text-teal-600" />, tabTarget: 'owners' as TabId, bg: 'bg-teal-50 border-teal-200/70' },
                { label: 'Students', val: stats?.students_count ?? stats?.users_count ?? 'Live', sub: 'Registered learners', icon: <GraduationCap className="w-4 h-4 text-indigo-600" />, tabTarget: 'users' as TabId, bg: 'bg-indigo-50 border-indigo-200/70' },
                { label: 'Enquiries', val: stats?.leads_count ?? leads.length, sub: 'Counselling & leads', icon: <MessageSquare className="w-4 h-4 text-amber-600" />, tabTarget: 'leads' as TabId, bg: 'bg-amber-50 border-amber-200/70' },
                { label: 'Blogs', val: stats?.blogs_count ?? 'Live', sub: 'Guides & articles', icon: <BookOpen className="w-4 h-4 text-sky-600" />, tabTarget: 'blogs-cms' as TabId, bg: 'bg-sky-50 border-sky-200/70' },
                { label: 'Reviews', val: stats?.reviews_count ?? 'Live', sub: 'Verified campus reviews', icon: <Award className="w-4 h-4 text-emerald-600" />, tabTarget: 'manage-reviews' as TabId, bg: 'bg-emerald-50 border-emerald-200/70' },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => navigateTab(card.tabTarget)}
                  className="sa-card p-3.5 text-left hover:border-blue-400 transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">{card.label}</span>
                    <span className={`w-7 h-7 rounded-lg border flex items-center justify-center ${card.bg} group-hover:scale-105 transition-transform`}>
                      {card.icon}
                    </span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">{card.val}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 truncate">{card.sub}</div>
                </button>
              ))}
            </div>
            <CommandCenterOverview
              onNavigate={navigateTab}
              totalColleges={stats?.colleges_count ?? colleges.length}
              totalSchools={stats?.boarding_schools_count ?? schools.length}
            />
            {/* Unified Stripe-style KPI Metric Grid (no floating boxes) */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Platform Telemetry</span>
                <span className="text-[11px] text-slate-400">Live PostgreSQL Counts</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y divide-slate-200">
                {[
                  [
                    'Total Database Institutions',
                    stats?.total_institutions ?? ((stats?.colleges_count ?? 0) + (stats?.boarding_schools_count ?? 0)),
                    `Active: ${(stats?.published_colleges ?? 0) + (stats?.published_schools ?? 0)} · Inactive: ${(stats?.inactive_colleges ?? 0) + (stats?.inactive_schools ?? 0)}`,
                  ],
                  [
                    'Unique Colleges (Eng / Mgmt)',
                    stats?.colleges_count ?? '…',
                    `Published: ${stats?.published_colleges ?? 0} · Draft/Arch: ${stats?.inactive_colleges ?? 0}`,
                  ],
                  [
                    'Boarding Schools (DB Total)',
                    stats?.boarding_schools_count ?? '…',
                    `Published: ${stats?.published_schools ?? 0} · Draft/Arch: ${stats?.inactive_schools ?? 0}`,
                  ],
                  [
                    'Featured vs Unfeatured',
                    stats?.featured_count ?? '…',
                    `Featured: ${(stats?.featured_colleges ?? 0) + (stats?.featured_schools ?? 0)} · Unfeatured: ${(stats?.unfeatured_colleges ?? 0) + (stats?.unfeatured_schools ?? 0)}`,
                  ],
                  [
                    'Management / Engineering',
                    `${stats?.management_colleges ?? '…'} / ${stats?.engineering_colleges ?? '…'}`,
                    'Colleges by primary section',
                  ],
                  ['Top Ranked Showcase', stats?.rankings_count ?? '…', 'Curated homepage rankings'],
                  ['Recommended Showcase', stats?.recommended_count ?? '…', 'Recommended listings'],
                  ['Counselling Leads', stats?.leads_count ?? '…', 'Total submitted enquiries'],
                ].map(([label, val, sub]) => (
                  <div key={String(label)} className="px-4 py-3.5 hover:bg-slate-50/60 transition-colors">
                    <div className="text-[11px] font-medium text-slate-500">{label}</div>
                    <div className="text-xl font-semibold mt-1 text-slate-900 tabular-nums">{val}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{sub}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Clean Action List instead of chunky button boxes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">Colleges &amp; Bulk Operations</h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {[
                    { label: 'Add College or Bulk Import (Form · Excel · CSV · JSON · SQL)', action: () => { setTargetSection('management'); setTab('add-new'); } },
                    { label: `Browse All Institutions (${(stats?.colleges_count ?? colleges.length) + (stats?.boarding_schools_count ?? schools.length)})`, action: () => { setInstSectionFilter(''); setTab('colleges'); } },
                    { label: `Inspect Review Queue (${flaggedColleges.length} Flagged)`, action: () => setTab('review-queue') },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="w-full px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between transition cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <span className="text-slate-400">→</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">Boarding Schools, CMS &amp; SEO</h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {[
                    { label: 'Add Boarding School (9-Step Gurukul Wizard)', action: () => { setTargetSection('boarding_school'); setImportMode('form'); setTab('add-new'); } },
                    { label: 'Homepage Control & Showcase Manager (CMS)', action: () => setTab('cms') },
                    { label: 'SEO Metadata, Sitemaps & Broken Link Audit', action: () => setTab('seo') },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="w-full px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between transition cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <span className="text-slate-400">→</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
        </div>

        <div className={tab === 'history-revert' ? 'space-y-4' : 'hidden'}>
          <ChangeHistoryRevertPanel
            active={tab === 'history-revert'}
            title="Recent & Complete Change History (View & Revert)"
            onReverted={() => loadAll()}
          />
        </div>

        {/* Keep AddInstitutionWizard mounted so in-progress saves/imports & form state run in background without resetting when switching sidebar tabs */}
        <div className={tab === 'add-new' ? 'space-y-4' : 'hidden'}>
          {lastCreatedLink && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex justify-between items-center">
              <span>Saved &amp; live in PostgreSQL!</span>
              <a href={lastCreatedLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs text-xs py-1.5 px-3">
                View Public Profile ↗
              </a>
            </div>
          )}
          <AddInstitutionWizard
            defaultMode={targetSection === 'boarding_school' ? 'boarding_school' : 'college'}
            onBackgroundProgress={setBgTask}
            onSaved={async (message, slug, kind) => {
              setMsg(message);
              if (slug) {
                setLastCreatedLink(`/${kind === 'boarding_school' ? 'boarding-school' : 'college'}/${slug}`);
              }
              await loadAll();
            }}
          />
        </div>

        <div className={tab === 'showcase' ? 'bg-white shadow-2xs border border-slate-200 rounded-xl p-5 space-y-6' : 'hidden'}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-sm font-bold text-slate-900">Homepage Showcase Manager (Featured · Top Ranked · Recommended)</h2>
              <div className="flex flex-wrap gap-2">
                {(['featured', 'rankings', 'recommended'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setShowcaseTarget(t);
                      setShowcaseSelectedIds(new Set());
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      showcaseTarget === t ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-500'
                    }`}
                  >
                    {t === 'rankings' ? 'Top Ranked' : t}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setShowcaseTarget('featured');
                    setShowcaseForm((prev) => ({
                      ...prev,
                      kind: 'boarding_school',
                      section: 'boarding_school',
                      badge: 'Best Boarding School in India',
                    }));
                    setShowcaseSelectedIds(new Set());
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    showcaseTarget === 'featured' && showcaseForm.kind === 'boarding_school' && showcaseForm.section === 'boarding_school'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-emerald-50 border border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  ★ Best Boarding Schools in India (Featured)
                </button>
              </div>
            </div>

            <form onSubmit={handleAddShowcase} className="grid grid-cols-1 md:grid-cols-6 gap-3">
              <select value={showcaseForm.kind} onChange={(e) => { setShowcaseForm({ ...showcaseForm, kind: e.target.value, institution_id: '' }); setShowcaseBulkAddIds(new Set()); }} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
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
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs justify-center">+ Add to {showcaseTarget}</button>
            </form>

            {/* Bulk Multi-Select Add for Featured / Top Ranked / Recommended */}
            {(() => {
              const pool = (showcaseForm.kind === 'college' ? colleges : schools).filter((it) => {
                const q = showcaseBulkSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  (it.name || '').toLowerCase().includes(q) ||
                  (it.city || '').toLowerCase().includes(q) ||
                  (it.state || '').toLowerCase().includes(q)
                );
              });
              const poolSlice = pool.slice(0, 100);
              const allPoolSelected = poolSlice.length > 0 && poolSlice.every((it) => showcaseBulkAddIds.has(it.id));
              const handleBulkAddShowcase = async () => {
                if (showcaseBulkAddIds.size === 0) return;
                setShowcaseBulkBusy(true);
                try {
                  const ids = Array.from(showcaseBulkAddIds);
                  await Promise.all(
                    ids.map((id, idx) => {
                      const payload: Record<string, any> = {
                        section: showcaseForm.section,
                        order: idx,
                        is_active: true,
                        [showcaseForm.kind === 'college' ? 'college' : 'boarding_school']: id,
                      };
                      if (showcaseTarget === 'rankings') {
                        payload.rank_display = showcaseForm.rank_display || `#${idx + 1}`;
                        payload.metric_label = showcaseForm.metric_label;
                        payload.metric_value = showcaseForm.metric_value;
                      } else {
                        payload.badge = showcaseForm.badge || (showcaseTarget === 'recommended' ? 'Recommended' : 'Featured');
                      }
                      return api.post(`/sections/${showcaseTarget}/`, payload);
                    })
                  );
                  setMsg(`Added ${ids.length} institutions to ${showcaseTarget}!`);
                  setShowcaseBulkAddIds(new Set());
                  loadAll();
                } catch {
                  setMsg(`Failed to bulk-add to ${showcaseTarget}.`);
                } finally {
                  setShowcaseBulkBusy(false);
                }
              };
              return (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-800">
                      Bulk Select &amp; Add to {showcaseTarget === 'rankings' ? 'Top Ranked' : showcaseTarget}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={showcaseBulkSearch}
                        onChange={(e) => setShowcaseBulkSearch(e.target.value)}
                        placeholder="Filter institutions..."
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs w-48"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setShowcaseBulkAddIds((prev) => {
                            const next = new Set(prev);
                            if (allPoolSelected) poolSlice.forEach((it) => next.delete(it.id));
                            else poolSlice.forEach((it) => next.add(it.id));
                            return next;
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 cursor-pointer"
                      >
                        {allPoolSelected ? 'Deselect All' : `Select All (${poolSlice.length})`}
                      </button>
                      <button
                        type="button"
                        disabled={showcaseBulkBusy || showcaseBulkAddIds.size === 0}
                        onClick={() => void handleBulkAddShowcase()}
                        className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-40"
                      >
                        {showcaseBulkBusy ? 'Adding...' : `+ Add Selected (${showcaseBulkAddIds.size})`}
                      </button>
                    </div>
                  </div>
                  <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 text-xs">
                    {poolSlice.map((it) => (
                      <label key={it.id} className="flex items-center gap-2 px-2 py-1 rounded-lg bg-white border border-slate-200 cursor-pointer hover:bg-blue-50/40">
                        <input
                          type="checkbox"
                          checked={showcaseBulkAddIds.has(it.id)}
                          onChange={() =>
                            setShowcaseBulkAddIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(it.id)) next.delete(it.id);
                              else next.add(it.id);
                              return next;
                            })
                          }
                        />
                        <span className="truncate font-medium text-slate-800">{it.name}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">{it.city}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })()}

            {(() => {
              const activeList = showcaseTarget === 'featured' ? featured : showcaseTarget === 'rankings' ? rankings : recommended;
              const allShowcaseSelected = activeList.length > 0 && activeList.every((it) => showcaseSelectedIds.has(it.id));
              return (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowcaseSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (allShowcaseSelected) activeList.forEach((it) => next.delete(it.id));
                            else activeList.forEach((it) => next.add(it.id));
                            return next;
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 cursor-pointer"
                      >
                        {allShowcaseSelected ? 'Deselect All' : `Select All (${activeList.length})`}
                      </button>
                      <span className="text-[11px] font-semibold text-slate-600">{showcaseSelectedIds.size} selected</span>
                    </div>
                    <button
                      type="button"
                      disabled={showcaseBulkBusy || showcaseSelectedIds.size === 0}
                      onClick={async () => {
                        setShowcaseBulkBusy(true);
                        try {
                          await Promise.all(
                            Array.from(showcaseSelectedIds).map((id) => api.delete(`/sections/${showcaseTarget}/${id}/`))
                          );
                          setShowcaseSelectedIds(new Set());
                          loadAll();
                        } finally {
                          setShowcaseBulkBusy(false);
                        }
                      }}
                      className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-40"
                    >
                      ✕ Remove Selected ({showcaseSelectedIds.size})
                    </button>
                  </div>
                  {activeList.map((item) => (
                    <div key={item.id} className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 text-sm">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={showcaseSelectedIds.has(item.id)}
                          onChange={() =>
                            setShowcaseSelectedIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(item.id)) next.delete(item.id);
                              else next.add(item.id);
                              return next;
                            })
                          }
                        />
                        <div>
                          <strong>{item.college_data?.name || item.boarding_school_data?.name}</strong>{' '}
                          <span className="text-xs text-blue-600">({item.section} · {item.rank_display || item.badge})</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.delete(`/sections/${showcaseTarget}/${item.id}/`);
                          loadAll();
                        }}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              );
            })()}
        </div>

        <div className={tab === 'seo' ? 'space-y-8' : 'hidden'}>
            {/* Listing Pages SEO */}
            <div className="bg-white shadow-2xs border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Listing Page &amp; Homepage SEO Settings</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Controls Custom SEO Title, Meta Description, and all <strong>Below-Listing SEO Content Sections</strong> for each listing page.
                </p>
              </div>
              <div className="space-y-4">
                {seoPages.map((p, idx) => (
                  <div key={p.id} className="bg-slate-50/70 p-4 rounded-xl border border-blue-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-bold text-blue-700 uppercase">{p.page_key}</span>
                        {(p.state || p.city) && (
                          <span className="ml-2 text-xs text-slate-500">({[p.city, p.state].filter(Boolean).join(', ')})</span>
                        )}
                      </div>
                      <button type="button" onClick={() => handleSaveListingSEO(p)} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs text-xs">
                        Save SEO &amp; Below Content
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">SEO Title <span className="font-normal text-blue-600">[Browser Tab &amp; Google Search Title]</span></label>
                        <input
                          value={p.seo_title || ''}
                          onChange={(e) => {
                            const next = [...seoPages];
                            next[idx] = { ...p, seo_title: e.target.value };
                            setSeoPages(next);
                          }}
                          placeholder="SEO Title"
                          className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Meta Description <span className="font-normal text-blue-600">[Google Search Snippet]</span></label>
                        <input
                          value={p.seo_description || ''}
                          onChange={(e) => {
                            const next = [...seoPages];
                            next[idx] = { ...p, seo_description: e.target.value };
                            setSeoPages(next);
                          }}
                          placeholder="Meta Description"
                          className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <details className="rounded-lg border border-slate-200 bg-white p-3">
                      <summary className="cursor-pointer text-xs font-bold text-slate-800 select-none">
                        Edit Below-Listing SEO Content &amp; Guide Blocks (Click to expand)
                      </summary>
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Overview Text (Rich Text Editor — Headings, Lists, Images, Links) <span className="font-normal text-slate-400">[Below Listing → Overview Block]</span></label>
                          <RichTextEditor
                            value={p.overview_text || ''}
                            onChange={(val) => {
                              const next = [...seoPages];
                              next[idx] = { ...p, overview_text: val };
                              setSeoPages(next);
                            }}
                            placeholder="Custom overview paragraph below the listing..."
                            minHeight="110px"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Why Popular Text <span className="font-normal text-slate-400">[Below Listing → Why Popular Block]</span></label>
                          <textarea
                            rows={2}
                            value={p.why_popular_text || ''}
                            onChange={(e) => {
                              const next = [...seoPages];
                              next[idx] = { ...p, why_popular_text: e.target.value };
                              setSeoPages(next);
                            }}
                            placeholder="Why institutions in this category/location are popular..."
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Admission Process Text <span className="font-normal text-slate-400">[Below Listing → Admission Process Block]</span></label>
                          <textarea
                            rows={2}
                            value={p.admission_process_text || ''}
                            onChange={(e) => {
                              const next = [...seoPages];
                              next[idx] = { ...p, admission_process_text: e.target.value };
                              setSeoPages(next);
                            }}
                            placeholder="Admission steps & eligibility..."
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">How to Choose Text <span className="font-normal text-slate-400">[Below Listing → How to Choose Block]</span></label>
                          <textarea
                            rows={2}
                            value={p.how_to_choose_text || ''}
                            onChange={(e) => {
                              const next = [...seoPages];
                              next[idx] = { ...p, how_to_choose_text: e.target.value };
                              setSeoPages(next);
                            }}
                            placeholder="Parent/student buying guide..."
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Methodology Text <span className="font-normal text-slate-400">[Below Listing → Methodology Block]</span></label>
                          <textarea
                            rows={2}
                            value={p.methodology_text || ''}
                            onChange={(e) => {
                              const next = [...seoPages];
                              next[idx] = { ...p, methodology_text: e.target.value };
                              setSeoPages(next);
                            }}
                            placeholder="Ranking & verification methodology..."
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Key Takeaways / Bottom Text <span className="font-normal text-slate-400">[Below Listing → Key Takeaways Block]</span></label>
                          <textarea
                            rows={2}
                            value={p.bottom_text || ''}
                            onChange={(e) => {
                              const next = [...seoPages];
                              next[idx] = { ...p, bottom_text: e.target.value };
                              setSeoPages(next);
                            }}
                            placeholder="Closing summary at the bottom of the listing page..."
                            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-Institution SEO Table & Live Google Preview */}
            <PerInstitutionSeoTableAdmin />

            {/* Broken Link Detection */}
            <div className="bg-white shadow-2xs border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Broken Link Detection</h2>
                  <p className="text-xs text-slate-500">Scans external &amp; media URLs across Colleges and Boarding Schools.</p>
                </div>
                <button type="button" onClick={handleCheckBrokenLinks} disabled={checkingLinks} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs">
                  {checkingLinks ? 'Scanning...' : 'Scan for Broken Links'}
                </button>
              </div>
              {brokenReport && (
                <div className="text-sm space-y-2">
                  <p>Checked {brokenReport.checked} link(s) · Broken: <strong className="text-red-600">{brokenReport.broken_count}</strong></p>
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

        {cms && (
          <WebsiteStudio
            cms={cms}
            setCms={setCms}
            visible={tab === 'cms'}
            onSaveAll={handleSaveCms}
            onSavePartial={async (successMsg: string) => {
              if (!cms?.id) return;
              try {
                await api.patch(`/sections/content/${cms.id}/`, cms);
                await triggerInstantRevalidate(['/', '/colleges', '/engineering-colleges', '/management-colleges', '/boarding-schools', '/blogs']);
                addToast(successMsg);
                setMsg(successMsg);
                loadAll();
              } catch {
                addToast('Failed to save settings. Please try again.');
              }
            }}
            onResetAllDefaults={handleResetCmsDefaults}
            onOpenHistory={() => setTab('history-revert')}
          />
        )}

        {(editingCollege || editingSchool) && (
          <div className={tab === 'edit-institution' ? 'space-y-4' : 'hidden'}>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleAdminBack}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1.5 transition cursor-pointer text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            </div>
            {editingCollege && (
              <InstitutionRepeaterEditor
                kind="college"
                item={editingCollege}
                initialTab={editorInitialTab}
                onChange={setEditingCollege}
                onRefresh={async () => {
                  const res = await api.get(`/colleges/${editingCollege.id}/`);
                  setEditingCollege(res.data);
                  await loadAll();
                }}
                onSaveBasic={handleSaveCollegeEdit}
                onClearWarnings={async (markVerified) => {
                  await handleResolveWarning(editingCollege.id, markVerified);
                  const res = await api.get(`/colleges/${editingCollege.id}/`);
                  setEditingCollege(res.data);
                }}
                onClose={handleAdminBack}
              />
            )}
            {editingSchool && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Edit Boarding School: {editingSchool.name}</h3>
                <BoardingSchoolWizard
                  initialData={editingSchool}
                  onSaved={async (message) => {
                    setMsg(message);
                    const res = await api.get(`/boarding-schools/${editingSchool.id}/`);
                    setEditingSchool(res.data);
                    await loadAll();
                  }}
                  onCancel={() => {
                    setEditingSchool(null);
                    setTab('colleges');
                  }}
                />
              </div>
            )}
          </div>
        )}

        <div className={tab === 'colleges' ? 'space-y-6' : 'hidden'}>
            <div className="bg-white shadow-2xs border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    All Institutions ({instSectionFilter === 'boarding_school'
                      ? schoolsTotal
                      : instSectionFilter
                      ? instTotal
                      : instTotal + schoolsTotal})
                  </h2>
                  <p className="text-xs text-slate-500">
                    {instSectionFilter === 'boarding_school'
                      ? `Showing ${schools.length} of ${schoolsTotal} Boarding Schools (DB total: ${stats?.boarding_schools_count ?? schoolsTotal})`
                      : instSectionFilter
                      ? `Showing ${colleges.length} of ${instTotal} ${instSectionFilter} colleges`
                      : `Live DB Total: ${instTotal} Colleges + ${schoolsTotal} Boarding Schools = ${instTotal + schoolsTotal} matching records`}
                  </p>
                  {stats && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5 text-[10px] font-semibold">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Active/Published: {(stats.published_colleges ?? 0) + (stats.published_schools ?? 0)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                        Draft/Archived: {(stats.inactive_colleges ?? 0) + (stats.inactive_schools ?? 0)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Featured: {stats.featured_count ?? 0}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        Unfeatured: {(stats.unfeatured_colleges ?? 0) + (stats.unfeatured_schools ?? 0)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(selectedCollegeIds.length > 0 || selectedSchoolIds.length > 0) && (
                    <button
                      type="button"
                      onClick={async () => {
                        const totalSel = selectedCollegeIds.length + selectedSchoolIds.length;
                        if (!window.confirm(`Delete ${totalSel} selected institution(s)?`)) return;
                        if (selectedCollegeIds.length > 0) {
                          await api.post('/colleges/bulk-delete/', { ids: selectedCollegeIds });
                        }
                        if (selectedSchoolIds.length > 0) {
                          await api.post('/boarding-schools/bulk-delete/', { ids: selectedSchoolIds });
                        }
                        setSelectedCollegeIds([]);
                        setSelectedSchoolIds([]);
                        setMsg(`Deleted ${totalSel} selected institution(s).`);
                        await loadAll(1);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Selected ({selectedCollegeIds.length + selectedSchoolIds.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const scopeLabel = instSectionFilter ? instSectionFilter.replace('_', ' ') : 'ALL';
                      if (!window.confirm(`WARNING: Permanently delete ALL ${scopeLabel} institutions? This cannot be undone.`)) return;
                      let deleted = 0;
                      if (instSectionFilter === 'boarding_school') {
                        const r = await api.post('/boarding-schools/bulk-delete/', { delete_all: true });
                        deleted += r.data?.deleted || 0;
                      } else if (instSectionFilter === 'engineering' || instSectionFilter === 'management') {
                        const r = await api.post('/colleges/bulk-delete/', { delete_all: true, section: instSectionFilter });
                        deleted += r.data?.deleted || 0;
                      } else {
                        const [r1, r2] = await Promise.all([
                          api.post('/colleges/bulk-delete/', { delete_all: true }),
                          api.post('/boarding-schools/bulk-delete/', { delete_all: true }),
                        ]);
                        deleted += (r1.data?.deleted || 0) + (r2.data?.deleted || 0);
                      }
                      setSelectedCollegeIds([]);
                      setSelectedSchoolIds([]);
                      setMsg(`Bulk deleted ${deleted} institution(s).`);
                      setInstPage(1);
                      await loadAll(1);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete All {instSectionFilter ? `(${instSectionFilter.replace('_', ' ')})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const scope = instSectionFilter === 'boarding_school' ? 'boarding_schools' : instSectionFilter ? 'colleges' : 'all';
                      const res = await api.get(`/auth/export-sql/?type=${scope}`, { responseType: 'blob' });
                      const url = window.URL.createObjectURL(new Blob([res.data]));
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `admissionquest_${scope}_export.sql`;
                      a.click();
                      window.URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    Export SQL
                  </button>
                  <button type="button" onClick={() => setTab('add-new')} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs text-xs">
                    <PlusCircle className="w-3.5 h-3.5" /> Add New School / College
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <input
                  value={instSearch}
                  onChange={(e) => setInstSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setInstPage(1);
                      setSchoolsPage(1);
                      loadAll(1, 1);
                    }
                  }}
                  placeholder="Search name, city, state (Enter)..."
                  className="md:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={instSectionFilter}
                  onChange={(e) => {
                    setInstSectionFilter(e.target.value);
                    setInstPage(1);
                    setSchoolsPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">All Categories (Eng / Mgmt / Boarding)</option>
                  <option value="engineering">Engineering</option>
                  <option value="management">Management</option>
                  <option value="boarding_school">Boarding School</option>
                </select>
                <select
                  value={instFeaturedFilter}
                  onChange={(e) => setInstFeaturedFilter(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">All Featured States</option>
                  <option value="true">Featured Only</option>
                  <option value="false">Unfeatured Only</option>
                </select>
                <div className="flex gap-2">
                  <select
                    value={instStatusFilter}
                    onChange={(e) => setInstStatusFilter(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="">All Statuses</option>
                    <option value="published">Published (Active)</option>
                    <option value="draft">Draft (Inactive)</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      loadAll(1, 1);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1.5 transition cursor-pointer text-xs"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {instSectionFilter !== 'boarding_school' && (
                <div className="space-y-3">
                  {instSectionFilter === '' && (
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-1">
                      Colleges — Engineering &amp; Management ({instTotal})
                    </div>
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
                          <th className="py-2 pr-4">Institution</th>
                          <th className="py-2 pr-4">Location</th>
                          <th className="py-2 pr-4">Category</th>
                          <th className="py-2 pr-4">Status</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {colleges.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50">
                            <td className="py-2.5 pr-2">
                              <input
                                type="checkbox"
                                checked={selectedCollegeIds.includes(c.id)}
                                onChange={(e) =>
                                  setSelectedCollegeIds(
                                    e.target.checked ? [...selectedCollegeIds, c.id] : selectedCollegeIds.filter((x) => x !== c.id)
                                  )
                                }
                              />
                            </td>
                            <td className="py-2.5 pr-4 font-medium text-slate-900">{c.name}</td>
                            <td className="py-2.5 pr-4 text-slate-600">{c.city}, {c.state}</td>
                            <td className="py-2.5 pr-4 text-xs text-blue-700 capitalize">{(c.sections || []).join(', ') || 'college'}</td>
                            <td className="py-2.5 pr-4 text-xs uppercase text-slate-500">{c.status || 'published'}</td>
                            <td className="py-2.5 text-right space-x-3 whitespace-nowrap">
                              <a
                                href={getInstitutionProfilePath({ kind: 'college', sections: c.sections, slug: c.slug })}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-slate-500 hover:text-blue-600"
                              >
                                Preview ↗
                              </a>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await api.get(`/colleges/${c.id}/`);
                                  setEditingSchool(null);
                                  setEditingCollege(res.data);
                                  setEditorInitialTab('basic');
                                  navigateTab('edit-institution');
                                }}
                                className="text-xs text-blue-600 hover:underline font-medium"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(`Delete "${c.name}"? This cannot be undone.`)) return;
                                  await api.delete(`/colleges/${c.id}/`);
                                  setColleges((prev) => prev.filter((x) => x.id !== c.id));
                                  setInstTotal((n) => Math.max(0, n - 1));
                                  setMsg(`Deleted ${c.name}.`);
                                  loadAll(instPage);
                                }}
                                className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
                    <span>
                      Page {instPage} of {Math.max(1, Math.ceil(instTotal / 50))} · Showing {colleges.length} of {instTotal} institutions {instLoading ? '(Loading...)' : ''}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={instPage <= 1 || instLoading}
                        onClick={() => loadCollegesPage(1)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-2.5 py-1 transition cursor-pointer text-xs disabled:opacity-40"
                      >
                        « First
                      </button>
                      <button
                        type="button"
                        disabled={instPage <= 1 || instLoading}
                        onClick={() => loadCollegesPage(Math.max(1, instPage - 1))}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1 transition cursor-pointer text-xs disabled:opacity-40"
                      >
                        ← Prev
                      </button>
                      <button
                        type="button"
                        disabled={instPage * 50 >= instTotal || instLoading}
                        onClick={() => loadCollegesPage(instPage + 1)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1 transition cursor-pointer text-xs disabled:opacity-40"
                      >
                        Next →
                      </button>
                      <button
                        type="button"
                        disabled={instPage * 50 >= instTotal || instLoading}
                        onClick={() => loadCollegesPage(Math.max(1, Math.ceil(instTotal / 50)))}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-2.5 py-1 transition cursor-pointer text-xs disabled:opacity-40"
                      >
                        Last »
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {(instSectionFilter === '' || instSectionFilter === 'boarding_school') && (
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Boarding Schools ({schoolsTotal})
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={schools.length > 0 && schools.every((b) => selectedSchoolIds.includes(b.id))}
                          onChange={(e) => setSelectedSchoolIds(e.target.checked ? schools.map((b) => b.id) : [])}
                        />
                        <span>Select All ({schools.length})</span>
                      </label>
                      <span className="text-xs text-slate-500">
                        Page {schoolsPage} of {Math.max(1, Math.ceil(schoolsTotal / 50))} · Showing {schools.length} of {schoolsTotal}
                      </span>
                    </div>
                  </div>
                  {schools.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">No boarding schools matching current filters.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 border-b border-blue-100">
                          <tr>
                            <th className="py-2 pr-2 w-8">
                              <input
                                type="checkbox"
                                checked={schools.length > 0 && schools.every((b) => selectedSchoolIds.includes(b.id))}
                                onChange={(e) => setSelectedSchoolIds(e.target.checked ? schools.map((b) => b.id) : [])}
                              />
                            </th>
                            <th className="py-2 pr-4">School Name</th>
                            <th className="py-2 pr-4">Location</th>
                            <th className="py-2 pr-4">Boards &amp; Type</th>
                            <th className="py-2 pr-4">Classes &amp; Fees</th>
                            <th className="py-2 pr-4">Status</th>
                            <th className="py-2 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {schools.map((b) => (
                            <tr key={`b-${b.id}`} className="hover:bg-slate-50">
                              <td className="py-2.5 pr-2">
                                <input
                                  type="checkbox"
                                  checked={selectedSchoolIds.includes(b.id)}
                                  onChange={(e) =>
                                    setSelectedSchoolIds(
                                      e.target.checked ? [...selectedSchoolIds, b.id] : selectedSchoolIds.filter((x) => x !== b.id)
                                    )
                                  }
                                />
                              </td>
                              <td className="py-2.5 pr-4 font-medium text-slate-900">{b.name}</td>
                              <td className="py-2.5 pr-4 text-slate-600">{b.city}, {b.state}</td>
                              <td className="py-2.5 pr-4 text-xs text-blue-700">
                                {(b.boards || []).join(', ') || 'CBSE'} · {b.boarding_type || 'Full Boarding'} · {b.gender_type || 'Co-ed'}
                              </td>
                              <td className="py-2.5 pr-4 text-xs text-slate-600">
                                {b.grades_offered || 'All Classes'}
                                {b.annual_fee_min_inr ? ` · ₹${Number(b.annual_fee_min_inr).toLocaleString('en-IN')}+` : ''}
                              </td>
                              <td className="py-2.5 pr-4 text-xs uppercase text-slate-500">{b.status || 'published'}</td>
                              <td className="py-2.5 text-right space-x-3 whitespace-nowrap">
                                <a
                                  href={`/boarding-school/${b.slug}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs text-slate-500 hover:text-blue-600"
                                >
                                  Preview ↗
                                </a>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await api.get(`/boarding-schools/${b.id}/`);
                                    setEditingCollege(null);
                                    setEditingSchool(res.data);
                                    setTab('edit-institution');
                                  }}
                                  className="text-xs text-blue-600 hover:underline font-medium cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!window.confirm(`Delete "${b.name}"? This cannot be undone.`)) return;
                                    await api.delete(`/boarding-schools/${b.id}/`);
                                    setSchools((prev) => prev.filter((x) => x.id !== b.id));
                                    setMsg(`Deleted ${b.name}.`);
                                    loadAll(instPage);
                                  }}
                                  className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                    <span>
                      Page {schoolsPage} of {Math.max(1, Math.ceil(schoolsTotal / 50))} · Showing {schools.length} of {schoolsTotal} boarding schools
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={schoolsPage <= 1 || instLoading}
                        onClick={() => loadBoardingSchoolsPage(1)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1.5 transition cursor-pointer text-xs disabled:opacity-40"
                      >
                        « First
                      </button>
                      <button
                        type="button"
                        disabled={schoolsPage <= 1 || instLoading}
                        onClick={() => loadBoardingSchoolsPage(Math.max(1, schoolsPage - 1))}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1.5 transition cursor-pointer text-xs disabled:opacity-40"
                      >
                        ‹ Prev
                      </button>
                      <button
                        type="button"
                        disabled={schoolsPage * 50 >= schoolsTotal || instLoading}
                        onClick={() => loadBoardingSchoolsPage(schoolsPage + 1)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1.5 transition cursor-pointer text-xs disabled:opacity-40"
                      >
                        Next ›
                      </button>
                      <button
                        type="button"
                        disabled={schoolsPage * 50 >= schoolsTotal || instLoading}
                        onClick={() => loadBoardingSchoolsPage(Math.max(1, Math.ceil(schoolsTotal / 50)))}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1.5 transition cursor-pointer text-xs disabled:opacity-40"
                      >
                        Last »
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
        </div>

        <div className={tab === 'review-queue' ? 'bg-white shadow-2xs border border-slate-200 rounded-xl p-5 space-y-4' : 'hidden'}>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Data Review Queue ({flaggedColleges.length} Flagged)</h2>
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
                      <button type="button" onClick={() => handleResolveWarning(c.id, true)} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs text-xs py-1.5 px-3">
                        Accept &amp; Mark Verified
                      </button>
                      <button type="button" onClick={() => handleResolveWarning(c.id, false)} className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium px-3 py-1.5 transition cursor-pointer text-xs py-1.5 px-3">
                        Keep &amp; Clear Warning
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.get(`/colleges/${c.id}/`);
                          const txt = (res.data?.data_warnings || []).map((w: any) => (typeof w === 'string' ? w : JSON.stringify(w))).join(' ').toLowerCase();
                          const target =
                            /fee|tuition|hostel|mess|deposit/.test(txt) ? 'fees' :
                            /course|degree|seat|intake|eligib/.test(txt) ? 'courses' :
                            /placement|package|lpa|recruiter/.test(txt) ? 'placements' :
                            /cutoff|rank|percentile/.test(txt) ? 'cutoffs' :
                            /exam|date|admission|schedule/.test(txt) ? 'exams-dates' :
                            /ranking|scholarship|faq/.test(txt) ? 'rankings' :
                            /image|logo|cover|media|facility|contact|phone|email/.test(txt) ? 'campus' :
                            /name|city|state|address|slug|website|description|location/.test(txt) ? 'basic' : 'seo';
                          setEditingSchool(null);
                          setEditingCollege(res.data);
                          setEditorInitialTab(target);
                          navigateTab('edit-institution');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs bg-white shadow-sm border border-slate-300 text-blue-600 font-medium hover:bg-blue-50"
                      >
                        Edit Flagged Field
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>

        <div className={tab === 'boarding-schools' ? 'bg-white shadow-2xs border border-slate-200 rounded-xl p-5 space-y-4' : 'hidden'}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Boarding Schools Directory ({schoolsTotal})</h2>
                <p className="text-xs text-slate-500">Manage all Boarding Schools with Gurukul&apos;s 9-step editor (class-wise fees, facilities, admissions, results &amp; alumni).</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTargetSection('boarding_school');
                  setImportMode('form');
                  setTab('add-new');
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1e3d] hover:bg-[#1a3366] text-white font-medium px-3.5 py-1.5 transition cursor-pointer shadow-2xs text-xs py-2 px-4"
              >
                + Add Boarding School
              </button>
            </div>
            {schools.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No boarding schools found yet. Click &quot;+ Add Boarding School&quot; to create one.</p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                    <tr>
                      <th className="p-3 w-8">
                        <input
                          type="checkbox"
                          checked={schools.length > 0 && schools.every((b) => selectedSchoolIds.includes(b.id))}
                          onChange={(e) => setSelectedSchoolIds(e.target.checked ? schools.map((b) => b.id) : [])}
                        />
                      </th>
                      <th className="p-3">School Name</th>
                      <th className="p-3">Location</th>
                      <th className="p-3">Type / Gender</th>
                      <th className="p-3">Boards &amp; Classes</th>
                      <th className="p-3">Annual Fee</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schools.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={selectedSchoolIds.includes(b.id)}
                            onChange={(e) =>
                              setSelectedSchoolIds(
                                e.target.checked ? [...selectedSchoolIds, b.id] : selectedSchoolIds.filter((x) => x !== b.id)
                              )
                            }
                          />
                        </td>
                        <td className="p-3 font-semibold text-slate-900">{b.name}</td>
                        <td className="p-3 text-slate-600">{b.city}, {b.state}</td>
                        <td className="p-3 text-slate-600">{b.boarding_type || 'Full Boarding'} · {b.gender_type || 'Co-ed'}</td>
                        <td className="p-3 text-slate-600">{(b.boards || []).join(', ') || '—'} · {b.grades_offered || 'All'}</td>
                        <td className="p-3 text-slate-600">{b.annual_fee_min_inr ? `₹${Number(b.annual_fee_min_inr).toLocaleString('en-IN')}` : '—'}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${b.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {b.status || 'published'}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-3">
                          <a href={`/boarding-school/${b.slug}`} target="_blank" rel="noreferrer" className="text-slate-600 hover:underline">View ↗</a>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await api.get(`/boarding-schools/${b.id}/`);
                              setEditingCollege(null);
                              setEditingSchool(res.data);
                              setTab('edit-institution');
                            }}
                            className="text-blue-600 font-semibold hover:underline"
                          >
                            Edit (9-Step)
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`Delete "${b.name}"?`)) return;
                              await api.delete(`/boarding-schools/${b.id}/`);
                              loadAll(instPage);
                            }}
                            className="text-rose-600 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-600">
                  <span>
                    Page {schoolsPage} of {Math.max(1, Math.ceil(schoolsTotal / 50))} · Showing {schools.length} of {schoolsTotal} boarding schools
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button type="button" disabled={schoolsPage <= 1 || instLoading} onClick={() => loadBoardingSchoolsPage(1)} className="rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs disabled:opacity-40 cursor-pointer">« First</button>
                    <button type="button" disabled={schoolsPage <= 1 || instLoading} onClick={() => loadBoardingSchoolsPage(Math.max(1, schoolsPage - 1))} className="rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs disabled:opacity-40 cursor-pointer">‹ Prev</button>
                    <button type="button" disabled={schoolsPage * 50 >= schoolsTotal || instLoading} onClick={() => loadBoardingSchoolsPage(schoolsPage + 1)} className="rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs disabled:opacity-40 cursor-pointer">Next ›</button>
                    <button type="button" disabled={schoolsPage * 50 >= schoolsTotal || instLoading} onClick={() => loadBoardingSchoolsPage(Math.max(1, Math.ceil(schoolsTotal / 50)))} className="rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs disabled:opacity-40 cursor-pointer">Last »</button>
                  </div>
                </div>
              </div>
            )}
        </div>

        <div className={tab === 'boarding-fees' ? 'bg-white border border-slate-200 rounded-lg overflow-hidden' : 'hidden'}>
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-sm font-semibold text-slate-900">Boarding Class Fees &amp; Admissions</h2>
              <p className="text-xs text-slate-500 mt-0.5">Annual fee ranges, classes offered, and admission status across Boarding Schools.</p>
            </div>
            {schools.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No boarding schools added yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">School</th>
                      <th className="px-4 py-2.5">Annual Fee Range</th>
                      <th className="px-4 py-2.5">Classes</th>
                      <th className="px-4 py-2.5">Admissions</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schools.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-medium text-slate-900">{b.name} <span className="text-slate-400">({b.city})</span></td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-700">₹{(b.annual_fee_min_inr || 0).toLocaleString()} – ₹{(b.annual_fee_max_inr || 0).toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-slate-600">{b.grades_offered || '—'}</td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${b.admissions_open ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                            {b.admissions_open ? 'Open' : 'Closed'}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await api.get(`/boarding-schools/${b.id}/`);
                              setEditingCollege(null);
                              setEditingSchool(res.data);
                              setTab('edit-institution');
                            }}
                            className="text-xs font-medium text-[#0f1e3d] hover:underline cursor-pointer"
                          >
                            Manage Fees →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>

        <div className={tab === 'boarding-media' ? 'bg-white border border-slate-200 rounded-lg overflow-hidden' : 'hidden'}>
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-sm font-semibold text-slate-900">Boarding Results, Alumni &amp; Media</h2>
              <p className="text-xs text-slate-500 mt-0.5">Board exam results, alumni achievers, photo galleries, and YouTube campus tours.</p>
            </div>
            {schools.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No boarding schools added yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">School</th>
                      <th className="px-4 py-2.5">Results</th>
                      <th className="px-4 py-2.5">Alumni</th>
                      <th className="px-4 py-2.5">Videos</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schools.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-medium text-slate-900">{b.name}</td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-600">{(b.results || []).length}</td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-600">{(b.alumni || []).length}</td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-600">{(b.videos || []).length}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await api.get(`/boarding-schools/${b.id}/`);
                              setEditingCollege(null);
                              setEditingSchool(res.data);
                              setTab('edit-institution');
                            }}
                            className="text-xs font-medium text-[#0f1e3d] hover:underline cursor-pointer"
                          >
                            Edit Media &amp; Results →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>

        {tab === 'leads' && canViewSection('leads') && <div className="space-y-4"><LeadsSegregationAdmin /></div>}
        {tab === 'profile-counselling' && canViewSection('leads') && <div className="space-y-4"><LeadsSegregationAdmin defaultTab="profiles" /></div>}
        {tab === 'photo-queue' && canViewSection('photo-queue') && <div className="space-y-4"><PhotoQueueAdmin /></div>}
        {tab === 'watermark' && canViewSection('watermark') && <div className="space-y-4"><WatermarkStudioAdmin /></div>}
        {tab === 'owners' && canViewSection('owners') && <div className="space-y-4"><OwnersUsersAdmin mode="owners" /></div>}
        {tab === 'users' && canViewSection('users') && <div className="space-y-4"><OwnersUsersAdmin mode="users" /></div>}
        {tab === 'support-tickets' && canViewSection('support-tickets') && <div className="space-y-4"><SupportTicketsAdmin /></div>}
        {tab === 'broadcasts' && canViewSection('broadcasts') && <div className="space-y-4"><BroadcastMessagesAdmin /></div>}

        {tab === 'appearance' && canViewSection('appearance') && (
        <div className="bg-white shadow-2xs border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Appearance &amp; Theme</h2>
              <p className="text-xs text-slate-500 mt-0.5">Customize the Super Admin Panel light palette, gradient background, font family, and font size. Changes apply immediately.</p>
            </div>
            <button
              type="button"
              onClick={() => updateAdminTheme({ bg: 'sky', fontSize: 'normal', fontFamily: 'Inter', gradient: true })}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              Reset Default
            </button>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Light Background Palette</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'sky', label: 'Soft Sky Light' },
                  { key: 'purple', label: 'Super Light Purple' },
                  { key: 'navy-light', label: 'Light Navy Mist' },
                  { key: 'mint', label: 'Soft Mint Light' },
                  { key: 'lavender', label: 'Soft Lavender Light' },
                  { key: 'ivory', label: 'Warm Ivory Light' },
                  { key: 'rose', label: 'Soft Rose Blush' },
                  { key: 'white', label: 'Crisp Pure White' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updateAdminTheme({ bg: opt.key })}
                    className={`px-3.5 py-2 rounded-lg text-xs border cursor-pointer transition-colors ${adminTheme.bg === opt.key ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Font Size</label>
                <select value={adminTheme.fontSize} onChange={(e) => updateAdminTheme({ fontSize: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs">
                  <option value="small">Small (Compact)</option>
                  <option value="normal">Standard (Normal)</option>
                  <option value="large">Large (Readable)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Font Family</label>
                <select value={adminTheme.fontFamily} onChange={(e) => updateAdminTheme({ fontFamily: e.target.value })} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs">
                  <option value="Inter">Inter</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Poppins">Poppins</option>
                  <option value="system-ui">System Default</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer pb-2">
                <input type="checkbox" checked={adminTheme.gradient} onChange={(e) => updateAdminTheme({ gradient: e.target.checked })} className="rounded border-slate-300" />
                <span>Use Soft Light Gradient Background</span>
              </label>
            </div>
          </div>
        </div>
        )}

        {tab === 'security' && canViewSection('security') && (
          <div className="space-y-4">
            <ViewTrackingSettingsCard />
            <SecurityAccountAdmin />
            <ChangeHistoryRevertPanel />
          </div>
        )}

        {tab === 'top-lists' && canViewSection('top-lists') && <div className="space-y-4"><TopListsCuratedAdmin /></div>}
        {tab === 'editorial-crud' && canViewSection('editorial-crud') && <div className="space-y-4"><EditorialPagesCrudAdmin /></div>}
        {tab === 'legal-pages' && canViewSection('legal-pages') && <div className="space-y-4"><LegalPagesManagerAdmin /></div>}
        {tab === 'faqs-manager' && canViewSection('faqs-manager') && <div className="space-y-4"><FaqsManagerAdmin /></div>}

        {tab === 'notifications-history' && canViewSection('notifications-history') && (
          <div className="space-y-4">
            <NotificationHistoryAdmin />
            <ChangeHistoryRevertPanel />
          </div>
        )}

        {tab === 'all-institutions-full' && canViewSection('all-institutions-full') && <div className="space-y-4"><AllInstitutionsFullDataAdmin /></div>}
        {tab === 'plans-billing' && canViewSection('plans-billing') && <div className="space-y-4"><PlansBillingAdmin /></div>}
        {tab === 'approvals' && canViewSection('approvals') && <div className="space-y-4"><ApprovalsCrmAdmin /></div>}
        {tab === 'featured-schools' && canViewSection('featured-schools') && <div className="space-y-4"><ViewsAndReviewsPanel initialSection="featured" /></div>}
        {tab === 'featured-views' && canViewSection('featured-views') && <div className="space-y-4"><ViewsAndReviewsPanel initialSection="counts" /></div>}
        {tab === 'featured-history' && canViewSection('featured-history') && (
          <div className="space-y-4">
            <ChangeHistoryRevertPanel />
          </div>
        )}
        {tab === 'manage-reviews' && canViewSection('manage-reviews') && <div className="space-y-4"><ViewsAndReviewsPanel initialSection="reviews" /></div>}
        {tab === 'views-reviews' && canViewSection('views-reviews') && <div className="space-y-4"><ViewsAndReviewsPanel initialSection="counts" /></div>}
        {tab === 'seo-suite' && canViewSection('seo-suite') && <div className="space-y-4"><SeoSuiteAdmin /></div>}

        {tab === 'staff-management' && canViewSection('staff-management') && (
          <div className="space-y-4">
            <StaffManagementAdmin />
          </div>
        )}

        {tab === 'school-seo' && canViewSection('school-seo') && (
          <div className="space-y-4">
            <SchoolSeoTitlesAdmin />
          </div>
        )}

        {tab === 'landing-seo' && canViewSection('landing-seo') && <div className="space-y-4"><LandingPagesSeoAdmin /></div>}
        {tab === 'rank-institutions' && canViewSection('rank-institutions') && <div className="space-y-4"><InstitutionRankerAdmin /></div>}
        {tab === 'blogs-cms' && canViewSection('blogs-cms') && <div className="space-y-4"><BlogCmsAdmin /></div>}
        {tab === 'email-templates' && canViewSection('email-templates') && <div className="space-y-4"><EmailTemplatesAdmin /></div>}
        {tab === 'category-contacts' && canViewSection('category-contacts') && <div className="space-y-4"><CategoryContactsAdmin /></div>}
        {tab === 'fee-tiers' && canViewSection('fee-tiers') && <div className="space-y-4"><FeeTiersAdmin /></div>}
        {tab === 'notification-settings' && canViewSection('notification-settings') && <div className="space-y-4"><NotificationSettingsAdmin /></div>}
        </>
        )}
        </main>
      </div>

      {/* Live Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl shadow-lg border text-xs font-semibold ${
                t.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-white border-blue-200 text-slate-900'
              }`}
            >
              {t.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span className="flex-1">{t.title}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

