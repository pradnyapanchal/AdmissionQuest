'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Heart,
  HelpCircle,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  MessageSquare,
  Monitor,
  Navigation,
  Phone,
  Scale,
  School,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { api } from '@/lib/api';

interface BoardingSchoolProfileViewProps {
  data: any;
  slug: string;
  viewCount: number;
  similarItems: any[];
  isSaved: boolean;
  onToggleSave: () => void;
  isCompared: boolean;
  onToggleCompare: () => void;
  onOpenEnquiry: (interest?: string) => void;
}

const inr = (n?: number | string | null) => {
  if (n === null || n === undefined || n === '') return 'On request';
  const num = Number(n);
  if (isNaN(num) || num <= 0) return 'On request';
  return `₹${num.toLocaleString('en-IN')}`;
};

const LANG_PILL_STYLES = [
  'bg-blue-50 text-[#1d4ed8] border-blue-200',
  'bg-teal-50 text-[#0d9488] border-teal-200',
  'bg-indigo-50 text-indigo-700 border-indigo-200',
  'bg-sky-50 text-sky-700 border-sky-200',
];

const FACILITY_ICONS: Record<string, React.ReactNode> = {
  Academics: <BookOpen className="w-4 h-4 text-[#1d4ed8]" />,
  'Academic & Labs': <BookOpen className="w-4 h-4 text-[#1d4ed8]" />,
  Lab: <Monitor className="w-4 h-4 text-[#1d4ed8]" />,
  Class: <GraduationCap className="w-4 h-4 text-[#1d4ed8]" />,
  Boarding: <Building2 className="w-4 h-4 text-[#0d9488]" />,
  'Sports and Fitness': <Compass className="w-4 h-4 text-[#0d9488]" />,
  'Safety and Security': <ShieldCheck className="w-4 h-4 text-[#1d4ed8]" />,
  'Advanced Facilities': <Sparkles className="w-4 h-4 text-[#1d4ed8]" />,
  'Extra Curricular': <Layers className="w-4 h-4 text-[#0d9488]" />,
  Infrastructure: <School className="w-4 h-4 text-[#1d4ed8]" />,
};

export const BoardingSchoolProfileView: React.FC<BoardingSchoolProfileViewProps> = ({
  data,
  slug,
  viewCount,
  similarItems,
  isSaved,
  onToggleSave,
  isCompared,
  onToggleCompare,
  onOpenEnquiry,
}) => {
  const [activeSection, setActiveSection] = useState('overview');
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [expandedFeeIdx, setExpandedFeeIdx] = useState<number | null>(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  // Reviews state
  const [reviewsList, setReviewsList] = useState<any[]>(Array.isArray(data?.reviews_list) ? data.reviews_list : []);
  const [reviewForm, setReviewForm] = useState({ author_name: '', rating: 5, comment: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  // Inline / Modal Enquiry state
  const [enqForm, setEnqForm] = useState({ name: '', phone: '', email: '', interest: '' });
  const [enqLoading, setEnqLoading] = useState(false);
  const [enqStatus, setEnqStatus] = useState('');

  const handleEnqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enqForm.name.trim() || enqForm.phone.replace(/\D/g, '').length < 10) {
      setEnqStatus('Please enter your name and a valid 10-digit mobile number.');
      return;
    }
    setEnqLoading(true);
    setEnqStatus('');
    try {
      await api.post('/leads/', {
        name: enqForm.name.trim(),
        phone: enqForm.phone.trim().slice(0, 50),
        email: enqForm.email.trim(),
        boarding_school: data?.id,
        source: 'institution_profile',
        stream_interest: `Boarding School — ${data?.name || ''}${enqForm.interest ? ` (${enqForm.interest})` : ''}`.slice(0, 100),
      });
      setEnqStatus('Thank you! Our admissions counsellor will contact you shortly.');
      setEnqForm({ name: '', phone: '', email: '', interest: '' });
    } catch (err: any) {
      setEnqStatus(err?.response?.data?.detail || 'Could not submit right now. Please try again.');
    } finally {
      setEnqLoading(false);
    }
  };

  useEffect(() => {
    if (!data?.id) return;
    api
      .get(`/reviews/?boarding_school=${data.id}`)
      .then((res) => {
        const rows = res.data?.results || res.data || [];
        if (Array.isArray(rows) && rows.length > 0) {
          setReviewsList(rows);
        }
      })
      .catch(() => {});
  }, [data?.id]);

  // Normalize class_fees & sessions
  const allFeeRows = useMemo(() => {
    const raw =
      (Array.isArray(data?.class_fees) && data.class_fees.length > 0 && data.class_fees) ||
      (Array.isArray(data?.fees) && data.fees.length > 0 && data.fees) ||
      [];
    return raw.map((f: any) => ({
      class_name: f.class_name || f.grade_group || 'All Classes',
      session: f.session || f.fee_session || data?.latest_fee_session || data?.academic_session || '2027-28',
      boarding_type: f.boarding_type || data?.boarding_type || 'Full Boarding',
      annual_fee: Number(f.annual_fee ?? f.annual_fee_inr ?? f.amount_min_inr ?? 0) || 0,
      monthly_fee: Number(f.monthly_fee ?? f.monthly_fee_inr ?? 0) || 0,
      one_time_fee: Number(f.one_time_fee ?? f.one_time_fee_inr ?? 0) || 0,
      first_year_total: Number(f.first_year_total ?? 0) || 0,
      apply_by: f.apply_by || data?.deadline_date || 'Not disclosed',
      is_open: f.admissions_open ?? f.is_open ?? data?.admissions_open ?? true,
      min_age: f.min_age || '',
      age_as_on: f.age_as_on || '',
      items: Array.isArray(f.items) ? f.items : [],
    }));
  }, [data]);

  const sessions = useMemo(() => {
    const set = new Set<string>();
    allFeeRows.forEach((r: any) => {
      if (r.session) set.add(String(r.session));
    });
    if (data?.latest_fee_session) set.add(String(data.latest_fee_session));
    if (set.size === 0) set.add(data?.academic_session || '2027-28');
    return Array.from(set);
  }, [allFeeRows, data]);

  const [selectedSession, setSelectedSession] = useState<string>(sessions[0] || '2027-28');
  useEffect(() => {
    if (sessions.length > 0 && !sessions.includes(selectedSession)) {
      setSelectedSession(sessions[0]);
    }
  }, [sessions, selectedSession]);

  const sessionFeeRows = useMemo(() => {
    const filtered = allFeeRows.filter((r: any) => r.session === selectedSession);
    return filtered.length > 0 ? filtered : allFeeRows;
  }, [allFeeRows, selectedSession]);

  // Normalize photos (cover + gallery)
  const photos = useMemo(() => {
    const list: { src: string; label: string }[] = [];
    const seen = new Set<string>();
    const add = (src: any, label: string) => {
      const s = typeof src === 'string' ? src.trim() : '';
      if (!s || seen.has(s) || s.toLowerCase().includes('logo')) return;
      seen.add(s);
      list.push({ src: s, label });
    };
    if (data?.cover_image_url) add(data.cover_image_url, `${data.name} - Campus View`);
    if (data?.cover_image) add(data.cover_image, `${data.name} - Campus View`);
    if (Array.isArray(data?.gallery)) {
      data.gallery.forEach((u: string, i: number) => add(u, `${data.name} - Photo ${i + 1}`));
    }
    if (Array.isArray(data?.images)) {
      data.images.forEach((im: any, i: number) => {
        if (typeof im === 'string') add(im, `${data.name} - Photo ${i + 1}`);
        else if (im && im.kind !== 'logo') add(im.image || im.url, im.kind || `${data.name} - Photo ${i + 1}`);
      });
    }
    return list;
  }, [data]);

  const coverSrc = photos[0]?.src || '';
  const logoSrc =
    data?.logo_url ||
    (typeof data?.logo === 'string' ? data.logo : '') ||
    data?.images?.find((im: any) => im?.kind === 'logo')?.image ||
    data?.images?.find((im: any) => im?.kind === 'logo')?.url ||
    '';

  // Normalize facility groups
  const groupedFacilities = useMemo(() => {
    if (data?.facility_groups && typeof data.facility_groups === 'object' && Object.keys(data.facility_groups).length > 0) {
      return Object.entries(data.facility_groups)
        .filter(([, arr]) => Array.isArray(arr) && arr.length > 0)
        .map(([category, items]) => ({ category, items: (items as any[]).map(String) }));
    }
    if (Array.isArray(data?.facilities) && data.facilities.length > 0) {
      const map = new Map<string, string[]>();
      data.facilities.forEach((f: any) => {
        const cat = typeof f === 'string' ? 'Campus Facilities' : f.category || 'Campus Facilities';
        const label = typeof f === 'string' ? f : f.facility || f.name || '';
        if (!label) return;
        if (!map.has(cat)) map.set(cat, []);
        if (!map.get(cat)!.includes(label)) map.get(cat)!.push(label);
      });
      return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
    }
    return [];
  }, [data]);

  const notAvailableFacilities: string[] = useMemo(() => {
    const arr = data?.mongo_extra?.facilities_not_available;
    return Array.isArray(arr) ? arr.map(String) : [];
  }, [data]);

  const travelInfo: string[] = useMemo(() => {
    const raw = data?.mongo_extra?.travel_info_raw;
    if (Array.isArray(raw)) return raw.map(String);
    if (typeof raw === 'string' && raw.trim()) return raw.split('\n').map((s) => s.trim()).filter(Boolean);
    return [];
  }, [data]);

  const hasResults = Boolean(data?.show_results && Array.isArray(data?.results) && data.results.length > 0);
  const hasAlumni = Boolean(Array.isArray(data?.alumni) && data.alumni.length > 0);

  const navTabs = useMemo(() => {
    const list = [
      { id: 'overview', label: 'Overview' },
      { id: 'admissions', label: 'Admissions' },
      { id: 'fee-structure', label: 'Fee Structure' },
      { id: 'facilities', label: 'Facilities' },
      { id: 'photos', label: `Photos${photos.length ? ` (${photos.length})` : ''}` },
      { id: 'reviews', label: `Reviews${reviewsList.length ? ` (${reviewsList.length})` : ''}` },
    ];
    if (hasResults || hasAlumni) {
      list.push({ id: 'results-alumni', label: hasAlumni && hasResults ? 'Results & Alumni' : hasAlumni ? 'Alumni' : 'Results' });
    }
    list.push({ id: 'faqs', label: 'FAQs' });
    if (similarItems.length > 0) {
      list.push({ id: 'similar-schools', label: 'Similar Schools' });
    }
    return list;
  }, [photos.length, reviewsList.length, hasResults, hasAlumni, similarItems.length]);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 125;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const onScroll = () => {
      for (const t of navTabs) {
        const el = document.getElementById(t.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 165 && rect.bottom >= 140) {
          setActiveSection(t.id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [navTabs]);

  const downloadFeeCsv = () => {
    const lines = ['Class,Session,Monthly Fee (INR),Annual Fee (INR),One-Time Fee (INR),First Year Total (INR)'];
    sessionFeeRows.forEach((r: any) => {
      const monthly = r.monthly_fee || (r.annual_fee ? Math.round(r.annual_fee / 12) : 0);
      lines.push(`"${r.class_name}","${r.session}",${monthly || 'On request'},${r.annual_fee || 'On request'},${r.one_time_fee || 0},${r.first_year_total || r.annual_fee || 0}`);
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-fee-structure-${selectedSession}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (navigator.share) {
      navigator.share({ title: data?.name, url }).catch(() => {});
    } else if (navigator.clipboard && url) {
      navigator.clipboard.writeText(url).then(() => {
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2000);
      });
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.author_name.trim() || !reviewForm.comment.trim()) return;
    setReviewSubmitting(true);
    setReviewMsg('');
    try {
      const res = await api.post('/reviews/', {
        boarding_school: data.id,
        author_name: reviewForm.author_name.trim(),
        rating: reviewForm.rating,
        comment: reviewForm.comment.trim(),
      });
      setReviewsList((prev) => [res.data, ...prev]);
      setReviewForm({ author_name: '', rating: 5, comment: '' });
      setReviewMsg('Thank you! Your review has been submitted.');
    } catch (err: any) {
      setReviewMsg(err?.response?.data?.detail || 'Please sign in or try again to submit a review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const boardsText = Array.isArray(data?.boards) && data.boards.length ? data.boards.join(', ') : 'CBSE';
  const aboutText = (data?.about || data?.description || '').trim();
  const displayFeeRange =
    data?.annual_fee_min_inr && data?.annual_fee_max_inr && data.annual_fee_min_inr !== data.annual_fee_max_inr
      ? `${inr(data.annual_fee_min_inr)} – ${inr(data.annual_fee_max_inr)}`
      : data?.annual_fee_min_inr || data?.annual_fee_max_inr
        ? inr(data.annual_fee_min_inr || data.annual_fee_max_inr)
        : 'On request';

  const quickFacts = [
    { label: 'Affiliated Board', value: boardsText, icon: <BookOpen className="w-4 h-4 text-[#1d4ed8]" /> },
    { label: 'Boarding Type', value: data?.boarding_type || 'Full Boarding', icon: <Building2 className="w-4 h-4 text-[#0d9488]" /> },
    { label: 'Classes Offered', value: data?.grades_offered || 'Class 1 - 12', icon: <GraduationCap className="w-4 h-4 text-[#1d4ed8]" /> },
    { label: 'Gender Type', value: data?.gender_type || 'Co-ed', icon: <Users className="w-4 h-4 text-[#0d9488]" /> },
    { label: 'Medium', value: data?.medium_of_instruction || 'English', icon: <Globe className="w-4 h-4 text-[#1d4ed8]" /> },
    { label: 'Academic Session', value: data?.academic_session || 'April to March', icon: <Calendar className="w-4 h-4 text-[#0d9488]" /> },
    { label: 'Student-Teacher Ratio', value: data?.student_teacher_ratio || 'Not disclosed', icon: <Users className="w-4 h-4 text-[#1d4ed8]" /> },
    {
      label: 'Campus Size',
      value: data?.campus_size || (data?.campus_area_acres ? `${data.campus_area_acres} Acres` : 'Not disclosed'),
      icon: <Compass className="w-4 h-4 text-[#0d9488]" />,
    },
    ...(data?.established_year ? [{ label: 'Established', value: String(data.established_year), icon: <Clock className="w-4 h-4 text-[#1d4ed8]" /> }] : []),
    ...(data?.affiliation_no ? [{ label: 'Affiliation No.', value: data.affiliation_no, icon: <FileText className="w-4 h-4 text-[#0d9488]" /> }] : []),
    ...(data?.school_timing ? [{ label: 'School Timing', value: data.school_timing, icon: <Clock className="w-4 h-4 text-[#1d4ed8]" /> }] : []),
    ...(data?.student_count ? [{ label: 'Total Students', value: String(data.student_count), icon: <Users className="w-4 h-4 text-[#0d9488]" /> }] : []),
    ...(data?.teacher_count ? [{ label: 'Faculty Count', value: String(data.teacher_count), icon: <GraduationCap className="w-4 h-4 text-[#1d4ed8]" /> }] : []),
    ...(data?.food_options ? [{ label: 'Food & Mess', value: data.food_options, icon: <Utensils className="w-4 h-4 text-[#0d9488]" /> }] : []),
    { label: 'Hostel Facility', value: data?.hostel !== false ? 'Available (Residential)' : 'Day School', icon: <Building2 className="w-4 h-4 text-[#1d4ed8]" /> },
  ];

  // Combined FAQs (DB FAQs + automatic Gurukul-style school FAQs)
  const allFaqs = useMemo(() => {
    const dbFaqs = Array.isArray(data?.faqs)
      ? data.faqs.map((f: any) => ({ q: f.question || f.q, a: f.answer || f.a })).filter((f: any) => f.q && f.a)
      : [];
    const autoFaqs = [
      {
        q: `Which curriculum and boards does ${data?.name} follow?`,
        a: `${data?.name} follows the ${boardsText} curriculum with ${data?.medium_of_instruction || 'English'} as the medium of instruction for grades ${data?.grades_offered || 'offered'}.`,
      },
      {
        q: `What is the annual fee structure at ${data?.name}?`,
        a:
          displayFeeRange !== 'On request'
            ? `The annual fee at ${data?.name} ranges around ${displayFeeRange} depending on the grade and boarding option. You can inspect the class-by-class fee breakdown in the Fee Structure section above.`
            : `Fee details are available upon enquiry. Click "Enquire Now" to receive the latest fee schedule directly from the admissions desk.`,
      },
      {
        q: `Does ${data?.name} provide residential hostel facilities?`,
        a: `Yes, ${data?.name} is a ${data?.boarding_type || 'Full Boarding'} institution (${data?.gender_type || 'Co-ed'}) located in ${data?.city}, ${data?.state}.`,
      },
    ];
    return [...dbFaqs, ...autoFaqs];
  }, [data, boardsText, displayFeeRange]);

  const feesNote = (
    data?.fees_note?.trim() ||
    `Fees shown are approximate for {session}. Please confirm the latest schedule with ${data?.name}.`
  ).replace(/\{session\}/g, selectedSession);

  return (
    <div className="min-h-screen bg-[#f4f8ff] text-slate-900">
      <SiteHeader />

      {/* 1. GURUKUL GATEWAY HERO BANNER (ADMISSIONQUEST THEME) */}
      <section aria-label="School summary" className="relative isolate overflow-hidden bg-[#0b1e4d] text-white">
        {coverSrc && (
          <img
            src={coverSrc}
            alt={data?.name || 'Boarding School'}
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0b1e4d]/95 via-[#0f2966]/88 to-[#0d9488]/65"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-8 pt-5">
          {/* Top Breadcrumb & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/boarding-schools"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/20 transition shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </Link>
              <nav aria-label="Breadcrumb" className="hidden sm:block min-w-0">
                <ol className="flex items-center gap-2 text-xs text-blue-100/85 truncate">
                  <li><Link href="/" className="hover:text-white transition">Home</Link></li>
                  <li className="text-white/40">/</li>
                  <li><Link href="/boarding-schools" className="hover:text-white transition">Boarding Schools</Link></li>
                  <li className="text-white/40">/</li>
                  <li className="truncate font-semibold text-white">{data?.name}</li>
                </ol>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleSave}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isSaved
                    ? 'border-rose-400 bg-rose-500/20 text-white'
                    : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-rose-400 text-rose-400' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleCompare}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isCompared
                    ? 'border-teal-300 bg-[#0d9488] text-white'
                    : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{isCompared ? 'In Compare' : 'Compare'}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copiedShare ? 'Copied!' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* Main Identity Row: Arched Cover Image First on Mobile */}
          <div className="mt-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            {coverSrc && (
              <div className="order-1 lg:order-2 w-full lg:w-[460px] xl:w-[520px] shrink-0 flex justify-center">
                <div className="w-full max-w-[520px] h-[260px] sm:h-[330px] lg:h-[370px] rounded-t-[180px] sm:rounded-t-[220px] rounded-b-3xl overflow-hidden border-[3px] border-white/75 shadow-[0_24px_54px_rgba(5,16,48,0.45)] bg-[#0f2966]">
                  <img
                    src={coverSrc}
                    alt={`${data?.name || 'Boarding School'} campus`}
                    className="w-full h-full object-cover block"
                  />
                </div>
              </div>
            )}

            <div className="order-2 lg:order-1 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 flex-1 min-w-0">
              <div className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl border-2 border-white/40 bg-white p-1.5 shadow-xl flex items-center justify-center overflow-hidden">
                {logoSrc ? (
                  <img src={logoSrc} alt={`${data?.name} logo`} className="h-full w-full object-contain rounded-xl" />
                ) : (
                  <GraduationCap className="w-10 h-10 text-[#1d4ed8]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {data?.is_verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0d9488] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified School
                    </span>
                  )}
                  {data?.is_featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/30 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Sparkles className="w-3 h-3 text-teal-300" /> Featured
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/25 border border-blue-300/30 px-2.5 py-0.5 text-[11px] font-semibold text-blue-100">
                    {data?.admissions_open !== false ? 'Admissions Open' : 'Admissions Closed'}
                  </span>
                </div>

                <h1 className="font-serif text-2xl sm:text-3xl lg:text-[2.25rem] font-extrabold tracking-tight text-white leading-tight">
                  {(() => {
                    const words = String(data?.name || '').trim().split(/\s+/);
                    if (words.length <= 1) return data?.name;
                    const last = words.pop();
                    return (
                      <>
                        {words.join(' ')}{' '}
                        <span className="text-[#f97316]">{last}</span>
                      </>
                    );
                  })()}
                </h1>

                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-blue-100/90">
                  <MapPin className="w-4 h-4 text-teal-300 shrink-0" />
                  <span className="truncate">{data?.address || `${data?.locality ? `${data.locality}, ` : ''}${data?.city}, ${data?.state}`}</span>
                </p>

                {/* Meta Pills */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-medium text-white">
                    <BookOpen className="w-3.5 h-3.5 text-teal-300" /> {boardsText}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-medium text-white">
                    <GraduationCap className="w-3.5 h-3.5 text-teal-300" /> {data?.grades_offered || 'All Classes'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-medium text-white">
                    <Users className="w-3.5 h-3.5 text-teal-300" /> {data?.gender_type || 'Co-ed'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-medium text-white">
                    <Building2 className="w-3.5 h-3.5 text-teal-300" /> {data?.boarding_type || 'Full Boarding'}
                  </span>
                  {data?.established_year && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-xs font-medium text-white">
                      <Clock className="w-3.5 h-3.5 text-teal-300" /> Est. {data.established_year}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Stats & Primary CTAs */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
              <div className="flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md px-4 py-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-blue-200 font-semibold">Annual Fee</div>
                  <div className="text-base sm:text-lg font-extrabold text-white">{displayFeeRange}</div>
                </div>
                <div className="h-8 w-px bg-white/20" />
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-blue-200 font-semibold">Views</div>
                  <div className="text-base sm:text-lg font-extrabold text-white">{viewCount.toLocaleString('en-IN')}</div>
                </div>
                <div className="h-8 w-px bg-white/20" />
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-blue-200 font-semibold">Rating</div>
                  <div className="text-base sm:text-lg font-extrabold text-teal-300">{data?.rating ? Number(data.rating).toFixed(1) : '4.5'}/5</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry()}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] hover:bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Enquire Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('fee-structure')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-semibold text-white transition cursor-pointer"
                >
                  <span>Fee Structure</span>
                </button>
                <Link
                  href={`/institution/register?claim=1&id=${encodeURIComponent(String(data?.id || ''))}&institution=${encodeURIComponent(data?.name || '')}&slug=${encodeURIComponent(slug)}&kind=boarding_school&city=${encodeURIComponent(data?.city || '')}&state=${encodeURIComponent(data?.state || '')}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-300/40 bg-[#0d9488]/25 hover:bg-[#0d9488]/40 px-3.5 py-2.5 text-xs font-semibold text-teal-100 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Claim School</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STICKY SECTION NAVIGATION BAR (GURUKUL GATEWAY STYLE) */}
      <div className="sticky top-[64px] z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar py-2" aria-label="School profile sections">
            {navTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => scrollToSection(t.id)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeSection === t.id
                    ? 'bg-[#1d4ed8] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-[#1d4ed8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* 3. MAIN STACKED SECTIONS + SIDEBAR */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT MAIN COLUMN (8 cols) */}
          <div className="lg:col-span-8 space-y-8 min-w-0">
            {/* OVERVIEW SECTION */}
            <section id="overview" className="scroll-mt-32 space-y-6">
              {/* Quick School Facts Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">At a Glance</span>
                    <h2 className="text-xl font-extrabold text-[#0b1e4d]">School Facts &amp; Key Details</h2>
                  </div>
                  {data?.page_last_updated && (
                    <span className="text-xs text-slate-400">Updated: {data.page_last_updated}</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  {quickFacts.map((fact) => (
                    <div
                      key={fact.label}
                      className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#f8fbff] p-3.5 hover:border-blue-200 transition"
                    >
                      <div className="mt-0.5 rounded-lg bg-white p-2 shadow-xs border border-slate-100">{fact.icon}</div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-500">{fact.label}</div>
                        <div className="text-sm font-bold text-[#0b1e4d] break-words">{fact.value}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Languages Taught */}
                {Array.isArray(data?.languages) && data.languages.length > 0 && (
                  <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-600 mr-1">Languages Taught:</span>
                    {data.languages.map((lang: string, i: number) => (
                      <span
                        key={lang}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${LANG_PILL_STYLES[i % LANG_PILL_STYLES.length]}`}
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* About Us Card */}
              {(aboutText || data?.city || data?.state) && (
                <div className="rounded-2xl border border-[#dbeafe] border-l-4 border-l-[#1d4ed8] bg-white p-4 sm:p-6 shadow-xs space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#1d4ed8]">
                      Institution Profile
                    </span>
                    <h2
                      className="text-xl sm:text-2xl font-extrabold text-[#0b1e4d] m-0 leading-snug"
                      style={{ fontFamily: "'Fraunces', 'Source Serif 4', Georgia, serif" }}
                    >
                      About {data?.name}
                    </h2>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[11px] font-bold text-[#1d4ed8]">
                      {boardsText}
                    </span>
                  </div>

                  {aboutText && (
                    <>
                      <p className={`text-[15.5px] sm:text-[16.5px] lg:text-[18px] leading-[1.75] text-slate-700 whitespace-pre-line m-0 ${!aboutExpanded && aboutText.length > 320 ? 'line-clamp-5' : ''}`}>
                        {aboutText}
                      </p>
                      {aboutText.length > 320 && (
                        <button
                          type="button"
                          onClick={() => setAboutExpanded((v) => !v)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8] hover:underline cursor-pointer"
                        >
                          {aboutExpanded ? 'Show Less ▴' : 'Read More ▾'}
                        </button>
                      )}
                    </>
                  )}

                  {/* 2-Column Mobile / 3-Column Desktop Icon Fact Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1">
                    {[
                      { icon: BookOpen, label: 'Affiliation / Board', value: boardsText },
                      { icon: Building2, label: 'Boarding Type', value: data?.boarding_type || 'Full Boarding' },
                      { icon: Users, label: 'Gender', value: data?.gender_type || 'Co-ed' },
                      { icon: GraduationCap, label: 'Grades Offered', value: data?.grades_offered || 'All Classes' },
                      { icon: Globe, label: 'Medium', value: data?.medium_of_instruction || 'English' },
                      { icon: School, label: 'Ownership', value: data?.ownership || 'Private' },
                      { icon: Calendar, label: 'Established', value: data?.established_year ? String(data.established_year) : '—' },
                      { icon: Compass, label: 'Campus Area', value: data?.campus_area_acres ? `${data.campus_area_acres} Acres` : data?.campus_size || '—' },
                      { icon: Scale, label: 'Student-Teacher Ratio', value: data?.student_teacher_ratio || '—' },
                      { icon: MapPin, label: 'Locality / Area', value: data?.area || data?.locality || data?.city || '—' },
                      { icon: MapPin, label: 'City & State', value: [data?.city, data?.state].filter(Boolean).join(', ') || 'India' },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.label} className="rounded-xl bg-[#f8fbff] border border-[#dbeafe] p-3 space-y-1">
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

                  {Array.isArray(data?.highlights) && data.highlights.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <h3 className="text-sm font-bold text-[#0b1e4d] mb-3">
                        Key Highlights of {data?.name}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {data.highlights.map((h: string, i: number) => (
                          <div key={i} className="flex items-start gap-2.5 rounded-xl bg-[#f8fbff] border border-[#dbeafe] px-3 py-2.5 text-xs sm:text-sm text-slate-700">
                            <CheckCircle2 className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-0.5" />
                            <span className="font-medium text-[#0b1e4d]">{h}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Travel & Connectivity (if mongo_extra.travel_info_raw exists) */}
              {travelInfo.length > 0 && (
                <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Connectivity</span>
                  <h2 className="text-lg font-extrabold text-[#0b1e4d] mb-3">How to Reach &amp; Nearby Transit</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {travelInfo.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 rounded-xl bg-[#f8fbff] border border-slate-100 p-3 text-xs text-slate-700">
                        <Navigation className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* ADMISSIONS SECTION */}
            <section id="admissions" className="scroll-mt-32 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Admissions</span>
                  <h2 className="text-xl font-extrabold text-[#0b1e4d]">Admission Criteria &amp; Dates</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      data?.admissions_open !== false
                        ? 'bg-teal-50 text-[#0d9488] border border-teal-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {data?.admissions_open !== false ? 'Admissions Open' : 'Admissions Closed'}
                  </span>
                  {data?.application_fee ? (
                    <span className="rounded-full bg-blue-50 text-[#1d4ed8] border border-blue-200 px-3 py-1 text-xs font-bold">
                      Form Fee: {inr(data.application_fee)}
                    </span>
                  ) : null}
                </div>
              </div>

              {sessionFeeRows.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#f4f8ff] text-[#0b1e4d]">
                      <tr>
                        <th className="px-4 py-3 font-bold">Class / Grade</th>
                        <th className="px-4 py-3 font-bold">Session</th>
                        <th className="px-4 py-3 font-bold">Apply By</th>
                        <th className="px-4 py-3 font-bold">Status</th>
                        <th className="px-4 py-3 font-bold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sessionFeeRows.map((row: any, idx: number) => (
                        <tr key={idx} className="hover:bg-blue-50/40 transition">
                          <td className="px-4 py-3 font-bold text-[#0b1e4d]">{row.class_name}</td>
                          <td className="px-4 py-3 text-slate-600">{row.session}</td>
                          <td className="px-4 py-3 text-slate-600">{row.apply_by}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                row.is_open ? 'bg-teal-50 text-[#0d9488]' : 'bg-rose-50 text-rose-600'
                              }`}
                            >
                              {row.is_open ? 'Open' : 'Closed'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onOpenEnquiry(row.class_name)}
                              className="rounded-lg bg-[#1d4ed8] hover:bg-blue-700 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
                            >
                              Apply / Enquire
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-xl bg-[#f8fbff] border border-blue-100 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#0b1e4d]">
                      Admissions for {data?.current_admission_session || data?.academic_session || '2027-28'}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Classes offered: {data?.grades_offered || 'All classes'}. Contact admissions for seat availability.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenEnquiry()}
                    className="rounded-xl bg-[#1d4ed8] hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition cursor-pointer"
                  >
                    Request Admission Info
                  </button>
                </div>
              )}

              {/* Admission Steps & Documents */}
              {(Array.isArray(data?.admission_steps) && data.admission_steps.length > 0) && (
                <div className="pt-3">
                  <h3 className="text-sm font-bold text-[#0b1e4d] mb-3">Admission Process Steps</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {data.admission_steps.map((st: string, i: number) => (
                      <div key={i} className="flex items-start gap-3 rounded-xl bg-[#f8fbff] border border-slate-100 p-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-xs font-bold text-white">
                          {i + 1}
                        </span>
                        <span className="text-xs sm:text-sm text-slate-700">{st}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(Array.isArray(data?.documents_required) && data.documents_required.length > 0) && (
                <div className="pt-2">
                  <h3 className="text-sm font-bold text-[#0b1e4d] mb-2">Documents Required</h3>
                  <div className="flex flex-wrap gap-2">
                    {data.documents_required.map((doc: string, i: number) => (
                      <span key={i} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
                        <FileText className="w-3.5 h-3.5 text-[#1d4ed8]" /> {doc}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* FEE STRUCTURE SECTION (EXACT GURUKUL STRUCTURE + ITEMIZED BREAKDOWN) */}
            <section id="fee-structure" className="scroll-mt-32 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Fee Structure</span>
                  <h2 className="text-xl font-extrabold text-[#0b1e4d]">Class-wise Fee Breakdown</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {sessions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSession(s)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                        selectedSession === s
                          ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                  {sessionFeeRows.length > 0 && (
                    <button
                      type="button"
                      onClick={downloadFeeCsv}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0b1e4d] transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#1d4ed8]" />
                      <span>CSV</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="rounded-xl border border-blue-100 bg-[#f4f8ff] p-4">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Annual Fee Range</div>
                  <div className="mt-1 text-lg font-extrabold text-[#0b1e4d]">{displayFeeRange}</div>
                </div>
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-4">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Boarding Type</div>
                  <div className="mt-1 text-lg font-extrabold text-[#0d9488]">{data?.boarding_type || 'Full Boarding'}</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Admission / Form Fee</div>
                  <div className="mt-1 text-lg font-extrabold text-[#0b1e4d]">
                    {data?.application_fee || data?.admission_fee_inr ? inr(data.application_fee || data.admission_fee_inr) : 'On request'}
                  </div>
                </div>
              </div>

              {sessionFeeRows.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#f4f8ff] text-[#0b1e4d]">
                      <tr>
                        <th className="px-4 py-3 font-bold">Class</th>
                        <th className="px-4 py-3 font-bold">Monthly (Est.)</th>
                        <th className="px-4 py-3 font-bold">Annual Fee</th>
                        <th className="px-4 py-3 font-bold">One-Time</th>
                        <th className="px-4 py-3 font-bold">1st Year Total</th>
                        <th className="px-4 py-3 font-bold text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sessionFeeRows.map((row: any, idx: number) => {
                        const monthly = row.monthly_fee || (row.annual_fee ? Math.round(row.annual_fee / 12) : 0);
                        const hasItems = Array.isArray(row.items) && row.items.length > 0;
                        const isOpen = expandedFeeIdx === idx;
                        return (
                          <React.Fragment key={idx}>
                            <tr
                              onClick={() => hasItems && setExpandedFeeIdx(isOpen ? null : idx)}
                              className={`transition ${hasItems ? 'cursor-pointer hover:bg-blue-50/40' : ''}`}
                            >
                              <td className="px-4 py-3 font-bold text-[#0b1e4d]">{row.class_name}</td>
                              <td className="px-4 py-3 text-slate-700">{monthly ? inr(monthly) : '–'}</td>
                              <td className="px-4 py-3 font-bold text-[#1d4ed8]">{row.annual_fee ? inr(row.annual_fee) : 'On request'}</td>
                              <td className="px-4 py-3 text-slate-700">{row.one_time_fee ? inr(row.one_time_fee) : '–'}</td>
                              <td className="px-4 py-3 font-semibold text-[#0d9488]">
                                {row.first_year_total ? inr(row.first_year_total) : row.annual_fee ? inr(row.annual_fee + (row.one_time_fee || 0)) : '–'}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {hasItems ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8]">
                                    <span>{isOpen ? 'Hide' : 'Breakdown'}</span>
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                  </span>
                                ) : (
                                  <span className="text-xs text-slate-400">Standard</span>
                                )}
                              </td>
                            </tr>
                            {hasItems && isOpen && (
                              <tr className="bg-[#f8fbff]">
                                <td colSpan={6} className="px-4 py-3">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {row.items.map((it: any, k: number) => (
                                      <div
                                        key={k}
                                        className="flex items-center justify-between rounded-lg border border-blue-100 bg-white px-3 py-2 text-xs"
                                      >
                                        <div>
                                          <span className="font-bold text-[#0b1e4d]">{it.fee_type}</span>
                                          <span className="ml-2 text-slate-500">({it.frequency})</span>
                                          {it.refundable && (
                                            <span className="ml-2 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-[#0d9488]">
                                              Refundable
                                            </span>
                                          )}
                                        </div>
                                        <span className="font-bold text-[#1d4ed8]">{inr(it.amount)}</span>
                                      </div>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-600">Detailed class-wise fees are available on request.</p>
              )}

              <p className="text-xs text-slate-500">{feesNote}</p>
            </section>

            {/* FACILITIES SECTION (GROUPED BY CATEGORY LIKE GURUKUL GATEWAY) */}
            <section id="facilities" className="scroll-mt-32 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Campus Life</span>
                <h2 className="text-xl font-extrabold text-[#0b1e4d]">Facilities &amp; Infrastructure</h2>
              </div>

              {groupedFacilities.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {groupedFacilities.map((grp) => (
                    <div key={grp.category} className="rounded-xl border border-slate-200/80 bg-[#f8fbff] p-4">
                      <div className="flex items-center gap-2 mb-3">
                        {FACILITY_ICONS[grp.category] || <CheckCircle2 className="w-4 h-4 text-[#0d9488]" />}
                        <h3 className="text-sm font-extrabold text-[#0b1e4d]">{grp.category}</h3>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {grp.items.map((item) => (
                          <span
                            key={item}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            <CheckCircle2 className="w-3 h-3 text-[#0d9488]" />
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600">Standard residential boarding facilities, library, labs, and sports grounds available.</p>
              )}

              {notAvailableFacilities.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs font-bold text-slate-500 mb-2">Not Available on Campus:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {notAvailableFacilities.map((nf) => (
                      <span key={nf} className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] text-slate-500">
                        {nf}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* PHOTOS GALLERY SECTION */}
            <section id="photos" className="scroll-mt-32 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Campus Gallery</span>
                  <h2 className="text-xl font-extrabold text-[#0b1e4d]">Photos &amp; Campus Tour</h2>
                </div>
                {photos.length > 0 && <span className="text-xs font-semibold text-slate-500">{photos.length} Photos</span>}
              </div>

              {photos.length > 0 ? (
                <div className={`grid gap-3 ${photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3'}`}>
                  {photos.slice(0, 6).map((p, idx) => (
                    <button
                      key={p.src}
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      className={`group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 cursor-pointer ${
                        idx === 0 && photos.length > 2 ? 'col-span-2 row-span-2 h-64 sm:h-80' : 'h-36 sm:h-40'
                      }`}
                    >
                      <img
                        src={p.src}
                        alt={p.label}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute bottom-2 right-2 rounded-full bg-black/65 p-1.5 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No campus photos uploaded yet.</p>
              )}
            </section>

            {/* REVIEWS SECTION */}
            <section id="reviews" className="scroll-mt-32 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Parent &amp; Student Voices</span>
                  <h2 className="text-xl font-extrabold text-[#0b1e4d]">Reviews &amp; Ratings</h2>
                </div>
                <div className="rounded-xl bg-[#f4f8ff] border border-blue-100 px-4 py-2 text-right">
                  <div className="text-lg font-extrabold text-[#1d4ed8]">{data?.rating ? Number(data.rating).toFixed(1) : '4.5'} / 5</div>
                  <div className="text-[11px] text-slate-500">{reviewsList.length || data?.reviews_count || 0} Reviews</div>
                </div>
              </div>

              {reviewsList.length > 0 && (
                <div className="space-y-3">
                  {reviewsList.slice(0, 6).map((rev: any, idx: number) => (
                    <div key={rev.id || idx} className="rounded-xl border border-slate-100 bg-[#f8fbff] p-4">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-sm font-bold text-[#0b1e4d]">{rev.author_name || rev.user_name || 'Parent / Alumni'}</span>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#1d4ed8]">
                          {rev.rating || 5} / 5
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700">{rev.comment || rev.review_text}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmitReview} className="rounded-xl border border-slate-200 bg-[#f8fbff] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0b1e4d]">Share Your Review</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={reviewForm.author_name}
                    onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1d4ed8]"
                  />
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1d4ed8]"
                  >
                    <option value={5}>5 - Excellent</option>
                    <option value={4}>4 - Very Good</option>
                    <option value={3}>3 - Good</option>
                    <option value={2}>2 - Average</option>
                    <option value={1}>1 - Needs Improvement</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Share your experience about academics, hostel, or campus life..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1d4ed8]"
                />
                {reviewMsg && <div className="text-xs font-semibold text-[#0d9488]">{reviewMsg}</div>}
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="rounded-lg bg-[#1d4ed8] hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition cursor-pointer disabled:opacity-60"
                >
                  {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </section>

            {/* RESULTS & ALUMNI SECTION */}
            {(hasResults || hasAlumni) && (
              <section id="results-alumni" className="scroll-mt-32 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Outcomes</span>
                  <h2 className="text-xl font-extrabold text-[#0b1e4d]">Board Results &amp; Notable Alumni</h2>
                </div>
                {hasResults && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {data.results.map((r: any, i: number) => (
                      <div key={i} className="rounded-xl border border-blue-100 bg-[#f4f8ff] p-4">
                        <div className="text-xs font-bold text-[#1d4ed8]">{r.year} · {r.board} · {r.level}</div>
                        <div className="mt-1 text-base font-extrabold text-[#0b1e4d]">Pass Rate: {r.passPercent}%</div>
                        {r.topScore && <div className="text-xs text-slate-600 mt-0.5">Top Score: {r.topScore}</div>}
                      </div>
                    ))}
                  </div>
                )}
                {hasAlumni && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {data.alumni.map((a: any, i: number) => (
                      <div key={i} className="rounded-xl border border-slate-200 bg-[#f8fbff] p-4">
                        <div className="text-sm font-bold text-[#0b1e4d]">{a.name}</div>
                        <div className="text-xs text-[#0d9488] font-semibold">{a.batch ? `Batch ${a.batch}` : ''} {a.rank ? `· ${a.rank}` : ''}</div>
                        {a.wentTo && <div className="text-xs text-slate-600 mt-1">{a.wentTo}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* FAQS SECTION */}
            <section id="faqs" className="scroll-mt-32 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Questions Answered</span>
                <h2 className="text-xl font-extrabold text-[#0b1e4d]">Frequently Asked Questions</h2>
              </div>
              <div className="space-y-2.5">
                {allFaqs.map((faq, idx) => {
                  const open = openFaqIdx === idx;
                  return (
                    <div key={idx} className="rounded-xl border border-slate-200 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(open ? null : idx)}
                        className="w-full flex items-center justify-between gap-3 bg-[#f8fbff] px-4 py-3 text-left text-xs sm:text-sm font-bold text-[#0b1e4d] cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <HelpCircle className="w-4 h-4 text-[#1d4ed8] shrink-0" />
                          {faq.q}
                        </span>
                        <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                      {open && <div className="px-4 py-3 text-xs sm:text-sm text-slate-700 bg-white border-t border-slate-100">{faq.a}</div>}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* RIGHT SIDEBAR (4 cols) */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-[132px]">
            {/* Quick Counselling Form Card */}
            <div id="boarding-enquiry-card" className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-[#0b1e4d] via-[#132f75] to-[#1d4ed8] p-6 text-white shadow-lg">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-teal-200">
                <MessageSquare className="w-3.5 h-3.5" /> Free Admissions Counselling
              </span>
              <h3 className="mt-3 text-lg font-extrabold leading-snug">
                Enquire about {data?.name}
              </h3>
              <p className="mt-1 text-xs text-blue-100/90 leading-relaxed">
                Get verified fee schedules, hostel details, and admission dates from our counsellors.
              </p>
              <form onSubmit={handleEnqSubmit} className="mt-4 space-y-2.5">
                <input
                  type="text"
                  required
                  placeholder="Student / Parent Name *"
                  value={enqForm.name}
                  onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })}
                  className="w-full rounded-xl bg-white/95 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-teal-400"
                />
                <input
                  type="tel"
                  required
                  placeholder="10-Digit Mobile Number *"
                  value={enqForm.phone}
                  onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })}
                  className="w-full rounded-xl bg-white/95 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-teal-400"
                />
                <input
                  type="email"
                  placeholder="Email Address (Optional)"
                  value={enqForm.email}
                  onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                  className="w-full rounded-xl bg-white/95 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-teal-400"
                />
                <input
                  type="text"
                  placeholder="Target Class (e.g. Class 6)"
                  value={enqForm.interest}
                  onChange={(e) => setEnqForm({ ...enqForm, interest: e.target.value })}
                  className="w-full rounded-xl bg-white/95 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-teal-400"
                />
                {enqStatus && (
                  <div className="rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold text-teal-200">{enqStatus}</div>
                )}
                <button
                  type="submit"
                  disabled={enqLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d9488] hover:bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-md transition cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{enqLoading ? 'Submitting...' : 'Request Callback'}</span>
                </button>
              </form>
            </div>

            {/* Contact & Map Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3.5">
              <h3 className="text-base font-extrabold text-[#0b1e4d]">Location &amp; Contact</h3>
              <div className="space-y-2.5 text-xs text-slate-700">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-0.5" />
                  <span>{data?.address || `${data?.city}, ${data?.state}${data?.pincode ? ` - ${data.pincode}` : ''}`}</span>
                </div>
                {data?.phone && (
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#0d9488] shrink-0" />
                    <a href={`tel:${data.phone}`} className="font-semibold hover:text-[#1d4ed8]">{data.phone}</a>
                  </div>
                )}
                {data?.email && (
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#1d4ed8] shrink-0" />
                    <a href={`mailto:${data.email}`} className="font-semibold hover:text-[#1d4ed8] truncate">{data.email}</a>
                  </div>
                )}
                {data?.website && (
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-[#0d9488] shrink-0" />
                    <a
                      href={data.website.startsWith('http') ? data.website : `https://${data.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#1d4ed8] hover:underline truncate"
                    >
                      <span>Official Website</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              {(() => {
                const hasCoords = Boolean(data?.latitude && data?.longitude);
                const mapQuery = hasCoords
                  ? `${data.latitude},${data.longitude}`
                  : encodeURIComponent(`${data?.name || ''} ${data?.city || ''} ${data?.state || ''}`);
                const embedSrc = `https://maps.google.com/maps?q=${mapQuery}&z=15&output=embed`;
                const fullUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
                return (
                  <div className="mt-3 space-y-2">
                    <div className="relative rounded-xl overflow-hidden border border-blue-200 bg-[#e8eef7] w-full h-[240px]">
                      <iframe
                        title={`${data?.name || 'School'} Map`}
                        width="100%"
                        height="100%"
                        className="absolute inset-0 w-full h-full border-0 block"
                        allowFullScreen
                        referrerPolicy="no-referrer-when-downgrade"
                        src={embedSrc}
                      />
                    </div>
                    <a
                      href={fullUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-[#f4f8ff] hover:bg-blue-50 px-3 py-2.5 text-xs font-bold text-[#1d4ed8] transition"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Full Screen Map &amp; Directions</span>
                    </a>
                  </div>
                );
              })()}
            </div>
          </aside>
        </div>

        {/* SIMILAR BOARDING SCHOOLS */}
        {similarItems.length > 0 && (
          <section id="similar-schools" className="scroll-mt-32 mt-12 pt-8 border-t border-slate-200">
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">Explore Nearby</span>
                <h2 className="text-xl font-extrabold text-[#0b1e4d]">Similar Boarding Schools</h2>
              </div>
              <Link href="/boarding-schools" className="inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8] hover:underline">
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {similarItems.map((item: any) => (
                <div
                  key={item.slug || item.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                >
                  <div className="h-40 bg-slate-100 relative overflow-hidden">
                    {item.cover_image_url || item.cover_image ? (
                      <img src={item.cover_image_url || item.cover_image} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#0b1e4d] to-[#1d4ed8] text-white/70">
                        <School className="w-10 h-10" />
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-[#0b1e4d]/85 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {item.boarding_type || 'Boarding'}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="font-extrabold text-sm text-[#0b1e4d] line-clamp-1">{item.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{item.city}, {item.state}</p>
                    <div className="mt-2 text-xs font-bold text-[#1d4ed8]">
                      {item.annual_fee_min_inr ? `${inr(item.annual_fee_min_inr)} / yr` : 'Fee on request'}
                    </div>
                    <div className="mt-auto pt-3 flex items-center gap-2">
                      <Link
                        href={`/boarding-school/${item.slug}`}
                        className="flex-1 text-center rounded-lg border border-blue-200 bg-[#f4f8ff] hover:bg-blue-50 py-1.5 text-xs font-bold text-[#1d4ed8] transition"
                      >
                        View Profile
                      </Link>
                      <button
                        type="button"
                        onClick={() => onOpenEnquiry(item.name)}
                        className="flex-1 rounded-lg bg-[#1d4ed8] hover:bg-blue-700 py-1.5 text-xs font-bold text-white transition cursor-pointer"
                      >
                        Enquire
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* PHOTO LIGHTBOX MODAL */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 cursor-pointer"
            aria-label="Close lightbox"
          >
            <X className="w-5 h-5" />
          </button>
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + photos.length) % photos.length);
                }}
                className="absolute left-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % photos.length);
                }}
                className="absolute right-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <img
            src={photos[lightboxIdx].src}
            alt={photos[lightboxIdx].label}
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <SiteFooter />
      <MobileBottomNav institutesHref="/boarding-schools" />
    </div>
  );
};
