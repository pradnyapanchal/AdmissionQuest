'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, GraduationCap } from 'lucide-react';
import { api, getStoredUser, normalizeMediaUrl } from '@/lib/api';
import { FavouriteAuthModal } from '@/components/FavouriteAuthModal';

export interface TicketCardProps {
  id: number;
  slug: string;
  name: string;
  city: string;
  state: string;
  badge?: string;
  isFeatured?: boolean;
  rankLabel?: string;
  chips: string[];
  feeText?: string;
  href: string;
  imageUrl?: string;
  imageAlt?: string;
  rating?: number | string | null;
  establishedYear?: number | string | null;
  accreditation?: string[];
  exams?: string[];
  shortDescription?: string;
  highestPackageLpa?: number | string | null;
  averagePackageLpa?: number | string | null;
  coursesCount?: number | null;
  bestRank?: { agency?: string; rank?: number } | null;
  gradesOffered?: string | null;
  genderType?: string | null;
  medium?: string | null;
  compact?: boolean;
  /** Real verification flag from the database. Never set this from 'featured' or 'top'. */
  isVerified?: boolean;
  /** Real view count from the database. */
  viewCount?: number | null;
}

export const TicketCard: React.FC<TicketCardProps> = ({
  id,
  slug,
  name,
  city,
  state,
  badge,
  isFeatured,
  rankLabel,
  chips,
  feeText,
  href,
  imageUrl,
  imageAlt,
  rating,
  establishedYear,
  accreditation,
  exams,
  shortDescription,
  highestPackageLpa,
  averagePackageLpa,
  coursesCount,
  bestRank,
  gradesOffered,
  genderType,
  medium,
  compact = false,
  isVerified = false,
  viewCount = null,
}) => {
  const router = useRouter();
  const safeImageUrl = normalizeMediaUrl(imageUrl);
  const [saved, setSaved] = useState(false);
  const [showFavAuth, setShowFavAuth] = useState(false);
  const [cachedViews, setCachedViews] = useState<number | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [safeImageUrl]);

  useEffect(() => {
    const syncCachedViews = () => {
      try {
        const raw = sessionStorage.getItem('aq_views_cache');
        if (!raw) return;
        const map = JSON.parse(raw);
        if (typeof map?.[slug] === 'number') {
          setCachedViews(map[slug]);
        }
      } catch {}
    };
    syncCachedViews();
    const onViewEvt = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.slug === slug && typeof detail?.count === 'number') {
        setCachedViews(detail.count);
      }
    };
    window.addEventListener('pageshow', syncCachedViews);
    window.addEventListener('focus', syncCachedViews);
    window.addEventListener('aq-view-updated', onViewEvt);
    return () => {
      window.removeEventListener('pageshow', syncCachedViews);
      window.removeEventListener('focus', syncCachedViews);
      window.removeEventListener('aq-view-updated', onViewEvt);
    };
  }, [slug]);

  const effectiveViewCount = Math.max(Number(viewCount ?? 0), cachedViews ?? 0);

  const isBoardingCard = href.startsWith('/boarding-school/');
  const enquireHref = `${href}?enquire=1#profile-counselling-form`;

  const handleToggleLike = async () => {
    const user = getStoredUser();
    if (!user) {
      setShowFavAuth(true);
      return;
    }
    try {
      const res = await api.post('/saved/toggle/', isBoardingCard ? { boarding_school: id } : { college: id });
      setSaved(Boolean(res.data?.saved));
    } catch {
      setShowFavAuth(true);
    }
  };
  const shownChips = new Set(chips.slice(0, 3).map((c) => String(c).trim().toLowerCase()));
  const seen = new Set<string>();
  const addMeta = (arr: string[], text?: string | null) => {
    const t = (text || '').toString().trim();
    if (!t) return; // hide empty values
    const key = t.toLowerCase();
    if (shownChips.has(key) || seen.has(key)) return; // hide repeats
    seen.add(key);
    arr.push(t);
  };
  const metaParts: string[] = [];
  if (establishedYear) metaParts.push(`Est. ${establishedYear}`);
  if (accreditation?.length) {
    const cleanAcc = accreditation
      .flatMap((a) => String(a || '').replace(/[\[\]'"]/g, '').split(','))
      .map((s) => s.trim())
      .filter(Boolean);
    if (cleanAcc.length) metaParts.push(cleanAcc.slice(0, 3).join(' · '));
  }
  if (gradesOffered) metaParts.push(`Classes: ${gradesOffered}`);
  addMeta(metaParts, genderType);
  addMeta(metaParts, medium);
  if (coursesCount) metaParts.push(`${coursesCount} Courses`);
  if (highestPackageLpa) metaParts.push(`Highest: ₹${highestPackageLpa} LPA`);
  if (averagePackageLpa) metaParts.push(`Avg: ₹${averagePackageLpa} LPA`);
  if (exams?.length) metaParts.push(`Exams: ${exams.slice(0, 2).join(', ')}`);
  const effectiveRank = rankLabel || (bestRank?.rank ? `${bestRank.agency || 'Rank'} #${bestRank.rank}` : undefined);

  return (
    <div className="tw">
      <div className="tk">
        <div className="tk-p">
          {safeImageUrl && !imgFailed ? (
            <img
              src={safeImageUrl}
              alt={imageAlt || `${name}, ${city}, ${state} campus`}
              width={240}
              height={260}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover block"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <svg viewBox="0 0 240 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs>
                <linearGradient id="tkgrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#143266" />
                  <stop offset="100%" stopColor="#07172d" />
                </linearGradient>
              </defs>
              <rect width="240" height="260" fill="url(#tkgrad)" />
              <circle cx="185" cy="52" r="24" fill="rgba(53,208,192,0.18)" />
              <path d="M20 220 L20 120 L70 95 L120 120 L120 220 Z" fill="rgba(61,123,255,0.22)" />
              <path d="M105 220 L105 100 L165 75 L220 100 L220 220 Z" fill="rgba(169,196,255,0.16)" />
              <rect x="40" y="138" width="12" height="16" rx="2" fill="rgba(255,217,147,0.55)" />
              <rect x="64" y="138" width="12" height="16" rx="2" fill="rgba(255,217,147,0.35)" />
              <rect x="135" y="122" width="14" height="18" rx="2" fill="rgba(53,208,192,0.55)" />
              <rect x="165" y="122" width="14" height="18" rx="2" fill="rgba(255,217,147,0.5)" />
            </svg>
          )}
          {effectiveRank && <span className="tk-rk">{effectiveRank}</span>}
          {badge && <span className={`tk-bd ${isFeatured ? 'f' : ''}`}>{badge}</span>}
          {isVerified && (
            <span className="absolute top-2 right-2 z-10 rounded-full bg-emerald-600/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              ✓ Verified
            </span>
          )}
        </div>
        <div className="tk-i">
          <button
            type="button"
            className={`tk-h ${saved ? 'on' : ''}`}
            onClick={handleToggleLike}
            aria-label="Save to shortlist"
            title="Login required to like & save to your portal"
          >
            ♥
          </button>
          <h3 className="shrink-0 line-clamp-1 sm:line-clamp-2 text-[#0e2140]" style={{ color: '#0e2140' }}>{name}</h3>
          <p className="lc shrink-0 truncate">
            {city}, {state}
          </p>
          <div className="tk-c" style={{ marginTop: 6, marginBottom: 6 }}>
            {chips.slice(0, 2).filter((c) => String(c || '').trim()).map((c, idx) => (
              <span key={idx}>{c}</span>
            ))}
            {Number(rating) > 0 ? (
              <span style={{ background: '#eff6ff', borderColor: 'rgba(29,78,216,0.35)', color: '#1e3a8a', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700 }}>
                <GraduationCap className="w-3 h-3" aria-hidden="true" /> {Number(rating).toFixed(1)}
              </span>
            ) : (
              <span style={{ background: '#f1f5f9', borderColor: '#cbd5e1', color: '#1e293b', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700 }}>
                <BookOpen className="w-3 h-3" aria-hidden="true" /> Verified
              </span>
            )}
            <span
              className="tk-views-chip shrink-0"
              title={`${effectiveViewCount.toLocaleString()} views`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'linear-gradient(135deg, #0b1e4d 0%, #1d4ed8 100%)',
                color: '#ffffff',
                borderColor: '#1d4ed8',
                fontWeight: 700,
              }}
            >
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              {effectiveViewCount >= 1000 ? `${(effectiveViewCount / 1000).toFixed(1)}k` : effectiveViewCount}{' '}
              {effectiveViewCount === 1 ? 'view' : 'views'}
            </span>
          </div>
          {metaParts.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-medium text-[#4d6288] mb-0.5 overflow-hidden">
              {metaParts.slice(0, 2).map((part, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 truncate max-w-full"
                >
                  {idx > 0 && <span className="text-[#60a5fa]/70">•</span>}
                  <span className="truncate">{part}</span>
                </span>
              ))}
            </div>
          )}
          {shortDescription && (
            <p className="block text-[10.5px] sm:text-[11px] leading-snug text-[#4d6288] mb-1 line-clamp-2">
              {shortDescription}
            </p>
          )}
          <div className="tk-f">
            <Link href={href} className="v" aria-label={`View fees and profile for ${name}`}>
              {feeText || 'Profile →'}
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href={enquireHref}
                className="btn"
                aria-label={`Enquire about ${name}`}
                style={{ background: 'linear-gradient(90deg,#0d5c56,#1e3a8a)', color: '#ffffff' }}
              >
                Enquire
              </Link>
              <Link href={href} className="btn" aria-label={`Explore ${name}`}>
                Explore
              </Link>
            </div>
          </div>
        </div>
      </div>
      <FavouriteAuthModal open={showFavAuth} onClose={() => setShowFavAuth(false)} institutionName={name} />
    </div>
  );
};
