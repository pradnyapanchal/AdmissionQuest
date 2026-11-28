'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Institution, CourseLevel } from '@/types';
import { useCompare } from '@/context/CompareContext';

interface Props {
  institution: Institution;
  selectedLevels?: CourseLevel[];
}

export default function ResultCard({ institution, selectedLevels = [] }: Props) {
  const { toggleCompare, isComparing } = useCompare();
  const [saved, setSaved] = useState(false);
  const comparing = isComparing(institution.id);

  const isBoarding = institution.category === 'boarding_school';
  const isEngineering = institution.category === 'engineering_college';
  const isManagement = institution.category === 'management_college';

  // Numeric ID extracted or hashed
  const numId = parseInt(institution.id.replace(/[^0-9]/g, '') || '1', 10);

  // SVG Campus stub generator matching listing_v2.html
  const P = [
    ['#16356b', '#3d7bff', '#0b1f44'],
    ['#14506a', '#35d0c0', '#0a2e40'],
    ['#2a2f73', '#8aa7ff', '#161a4a']
  ][numId % 3];

  // Fee formatted in Lakhs matching listing_v2.html
  const fminL = (institution.feeRange.min / 100000).toFixed(institution.feeRange.min < 1000000 ? 1 : 0);
  const fmaxL = (institution.feeRange.max / 100000).toFixed(institution.feeRange.max < 1000000 ? 1 : 0);
  const feeDisplay = `Rs ${fminL} to ${fmaxL} lakh / year`;

  // Filter / prioritize courses
  let courseSummary = '';
  if (isBoarding) {
    const boards = institution.board && institution.board.length ? institution.board.join(', ') : 'CBSE';
    courseSummary = `${boards} \u00B7 ${institution.classesOffered || 'Class 1 to 12'}`;
  } else {
    let sortedCourses = [...institution.courses];
    if (selectedLevels.length > 0) {
      sortedCourses.sort((a, b) => {
        const aHas = selectedLevels.includes(a.level) ? 0 : 1;
        const bHas = selectedLevels.includes(b.level) ? 0 : 1;
        return aHas - bHas;
      });
    }
    const top = sortedCourses.slice(0, 3).map(c => `${c.name}${c.branch && c.branch !== 'General' ? ' ' + c.branch : ''}`);
    const remaining = sortedCourses.length > 3 ? ` +${sortedCourses.length - 3} more` : '';
    courseSummary = top.join(', ') + remaining;
  }

  // Star rating representation
  const starCount = Math.round(institution.rating);
  const starsString = '\u2605'.repeat(starCount) + '\u2606'.repeat(5 - starCount);

  return (
    <div className="tw">
      <article className="tk" data-id={institution.id}>
        {/* LEFT STUB / CAMPUS PICTURE */}
        <div className="tk-p">
          <svg viewBox="0 0 200 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id={`stub-grad-${institution.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={P[2]} />
                <stop offset="0.62" stopColor={P[0]} />
                <stop offset="1" stopColor={P[1]} />
              </linearGradient>
            </defs>
            <rect width="200" height="170" fill={`url(#stub-grad-${institution.id})`} />
            <circle cx="152" cy="40" r="15" fill="#f4ede0" opacity=".92" />
            <g fill="#9db8e8" opacity=".75">
              <circle cx="30" cy="25" r="1.2" />
              <circle cx="70" cy="45" r="1" />
              <circle cx="105" cy="18" r="1.3" />
              <circle cx="182" cy="82" r="1" />
            </g>
            <path d="M0 130C40 112 80 124 120 112S180 108 200 118V170H0Z" fill="#0b2347" />
            <g fill="#f4ede0">
              <rect x="52" y="92" width="96" height="48" />
              <polygon points="46,92 100,66 154,92" />
              <rect x="88" y="62" width="24" height="30" />
            </g>
            <polygon points="84,62 100,46 116,62" fill="#ffc766" />
            <rect x="99" y="30" width="2" height="16" fill="#ffc766" />
            <path d="M101 30l12 4-12 4z" fill="#ffc766" />
            <g fill="#1f3f86">
              <rect x="62" y="104" width="9" height="14" rx="4" />
              <rect x="82" y="104" width="9" height="14" rx="4" />
              <rect x="109" y="104" width="9" height="14" rx="4" />
              <rect x="129" y="104" width="9" height="14" rx="4" />
              <rect x="94" y="120" width="12" height="20" rx="6" />
              <rect x="95" y="72" width="10" height="12" rx="5" />
            </g>
            <path d="M0 142H200V170H0Z" fill="#081a36" />
          </svg>

          {/* Admissions badge */}
          <span className={`tk-bd ${institution.admissionsOpen ? 'f' : ''}`}>
            {institution.admissionsOpen ? 'Admissions open' : 'Admissions closed'}
          </span>

          {/* Verified badge */}
          {institution.verified && (
            <span className="tk-rk">{'\u2713'} Verified</span>
          )}
        </div>

        {/* RIGHT DETAILS / TICKET BODY */}
        <div className="tk-i">
          {/* Bookmark Heart */}
          <button
            type="button"
            className={`tk-h ${saved ? 'on' : ''}`}
            onClick={() => setSaved(!saved)}
            aria-label="Save"
          >
            {'\u2665'}
          </button>

          {/* Institution Title */}
          <h4>
            <Link href={`/institution/${institution.slug}`}>
              {institution.name}
            </Link>
          </h4>

          {/* Location */}
          <p className="lc">
            {institution.city}, {institution.state}
          </p>

          {/* Accreditations / Board Badges - hidden on cards in v2 */}
          <div className="tk-c" style={{ display: 'none' }}>
            {isBoarding ? (
              <>
                {(institution.board || ['CBSE']).map(b => (
                  <span key={b} className="g">{b}</span>
                ))}
                {institution.gender && <span>{institution.gender}</span>}
              </>
            ) : (
              <>
                {institution.naacGrade && (
                  <span className="g">NAAC {institution.naacGrade}</span>
                )}
                {institution.nirfRank && (
                  <span className="o">NIRF #{institution.nirfRank}</span>
                )}
                {institution.aicteApproved && isEngineering && (
                  <span>AICTE</span>
                )}
                {institution.nbaAccredited && (
                  <span>NBA</span>
                )}
              </>
            )}
          </div>

          {/* Course Summary */}
          <p className="tk-x">
            <b>{isBoarding ? 'Board:' : 'Courses:'}</b> {courseSummary}
          </p>

          {/* Fee & Placement */}
          <p className="tk-x">
            Fee <b>{feeDisplay}</b>
            {!isBoarding && institution.averagePackage && (
              <> &middot; Avg placement <b>{institution.averagePackage} LPA</b></>
            )}
          </p>

          {/* Star Rating */}
          <div className="rt">
            <span className="st" aria-hidden="true">{starsString}</span>
            <b>{institution.rating.toFixed(1)}</b>
            <span>({institution.reviewCount} reviews)</span>
          </div>

          {/* Card Footer Actions */}
          <div className="tk-f">
            <Link href={`/institution/${institution.slug}`} className="v">
              View profile &rarr;
            </Link>
            <span style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className={`btn o ${comparing ? 'on' : ''}`}
                onClick={() => toggleCompare(institution.id)}
              >
                {comparing ? '\u2713 Added' : 'Compare'}
              </button>
              <Link href={`/institution/${institution.slug}#enq`} className="btn">
                Apply <i>&rarr;</i>
              </Link>
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
