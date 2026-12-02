'use client';

import React, { useState } from 'react';
import Link from 'next/link';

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
}

export const TicketCard: React.FC<TicketCardProps> = ({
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
}) => {
  const [saved, setSaved] = useState(false);
  const metaParts: string[] = [];
  if (establishedYear) metaParts.push(`Est. ${establishedYear}`);
  if (accreditation?.length) metaParts.push(accreditation.slice(0, 3).join(' · '));
  if (exams?.length) metaParts.push(`Exams: ${exams.slice(0, 3).join(', ')}`);

  return (
    <div className="tw">
      <div className="tk">
        <div className="tk-p">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={imageAlt || `${name}, ${city}, ${state} campus`}
              className="h-full w-full object-cover block"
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
          {rankLabel && <span className="tk-rk">{rankLabel}</span>}
          {badge && <span className={`tk-bd ${isFeatured ? 'f' : ''}`}>{badge}</span>}
        </div>
        <div className="tk-i">
          <button
            type="button"
            className={`tk-h ${saved ? 'on' : ''}`}
            onClick={() => setSaved((v) => !v)}
            aria-label="Save to shortlist"
            title="Save to shortlist"
          >
            ♥
          </button>
          <h4>{name}</h4>
          <p className="lc">
            {city}, {state}
          </p>
          <div className="tk-c">
            {chips.slice(0, 3).map((c, idx) => (
              <span key={idx}>{c}</span>
            ))}
            {rating && (
              <span style={{ background: 'rgba(216,179,106,0.18)', borderColor: 'rgba(216,179,106,0.45)', color: '#fde68a' }}>
                ★ {Number(rating).toFixed(1)}
              </span>
            )}
          </div>
          {metaParts.length > 0 && (
            <p className="text-xs text-[#9db3d3] mb-3 truncate">
              {metaParts.join('  •  ')}
            </p>
          )}
          <div className="tk-f">
            <Link href={href} className="v">
              {feeText || 'View profile →'}
            </Link>
            <Link href={href} className="btn">
              Explore
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
