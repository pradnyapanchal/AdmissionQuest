'use client';

import React from 'react';

/**
 * Pure-vector, razor-sharp animated organic background for AdmissionQuest Hero:
 * - Soft flowing pastel-blue organic sky waves (zero square boxes or grids)
 * - Floating open books, bobbing graduation cap with swaying tassel, twinkling 4-point sparkles
 * - Flowing dashed flight trails & subtle bottom-left university campus silhouette
 */
export function HeroSkyVectors() {
  return (
    <div className="hero-sky-vec" aria-hidden="true">
      <svg
        className="hero-sky-svg"
        viewBox="0 0 1440 580"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="aqSkyW1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c7dfff" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#eef5ff" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="aqSkyW2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cfe3ff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#e8f2ff" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        {/* Smooth Organic Flowing Sky Waves */}
        <path
          className="hero-vec-wave-a"
          d="M-60 95 C180 12, 420 215, 740 125 C1020 45, 1240 185, 1520 85 L1520 -40 L-60 -40 Z"
          fill="url(#aqSkyW1)"
        />
        <path
          className="hero-vec-wave-b"
          d="M-60 440 C240 355, 520 515, 860 395 C1120 305, 1290 430, 1520 350 L1520 620 L-60 620 Z"
          fill="url(#aqSkyW2)"
        />

        {/* Animated Flowing Dashed Flight Trails */}
        <path
          className="hero-vec-dash"
          d="M170 98 C295 160, 445 135, 585 72"
          stroke="#89aee6"
          strokeWidth="1.6"
          opacity="0.58"
        />
        <path
          className="hero-vec-dash"
          d="M505 315 C665 335, 805 275, 885 135"
          stroke="#89aee6"
          strokeWidth="1.5"
          opacity="0.52"
        />

        {/* Floating Open Book 1 (Top-Left) */}
        <g className="hero-vec-book1" transform="translate(82 58) rotate(-14)">
          <path
            d="M-36 14 Q-18 3 0 12 Q18 3 36 14 L36 -14 Q18 -23 0 -14 Q-18 -23 -36 -14 Z"
            fill="#eef5ff"
            stroke="#8eadde"
            strokeWidth="1.7"
          />
          <line x1="0" y1="-14" x2="0" y2="12" stroke="#85a6db" strokeWidth="1.4" />
          <path
            d="M-28 -7 Q-14 -12 -5 -7 M-28 0 Q-14 -5 -5 0 M-28 7 Q-14 2 -5 7"
            stroke="#a2bee8"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M5 -7 Q14 -12 28 -7 M5 0 Q14 -5 28 0 M5 7 Q14 2 28 7"
            stroke="#a2bee8"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        {/* Floating Graduation Cap with Swaying Tassel (Top-Center) */}
        <g className="hero-vec-cap" transform="translate(648 86)">
          <path
            d="M0 -30 L48 -8 L0 12 L-48 -8 Z"
            fill="#edf4ff"
            stroke="#85a6db"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M-28 1 V18 C-28 27 28 27 28 18 V1"
            fill="#f4f8ff"
            stroke="#85a6db"
            strokeWidth="1.8"
          />
          <g className="hero-vec-tassel">
            <path d="M39 -5 V24" stroke="#789bd6" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="39" cy="27" r="3.6" fill="#85a6db" />
          </g>
        </g>

        {/* Floating Open Book 2 (Mid-Center) */}
        <g className="hero-vec-book2" transform="translate(868 338) rotate(-10)">
          <path
            d="M-26 10 Q-13 2 0 8 Q13 2 26 10 L26 -10 Q13 -17 0 -10 Q-13 -17 -26 -10 Z"
            fill="#eff6ff"
            stroke="#8eadde"
            strokeWidth="1.5"
          />
          <line x1="0" y1="-10" x2="0" y2="8" stroke="#85a6db" strokeWidth="1.2" />
          <path
            d="M-19 -3 H-5 M-19 2 H-5 M5 -3 H19 M5 2 H19"
            stroke="#a2bee8"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>

        {/* Twinkling 4-Point Blue Sparkles */}
        <g className="hero-vec-spark" transform="translate(762 128)">
          <path d="M0 -11 Q1.8 -1.8 11 0 Q1.8 1.8 0 11 Q-1.8 1.8 -11 0 Q-1.8 -1.8 0 -11 Z" fill="#7aa6eb" />
        </g>
        <g className="hero-vec-spark s2" transform="translate(662 340)">
          <path d="M0 -9 Q1.5 -1.5 9 0 Q1.5 1.5 0 9 Q-1.5 1.5 -9 0 Q-1.5 -1.5 0 -9 Z" fill="#7aa6eb" />
        </g>
        <g className="hero-vec-spark s3" transform="translate(490 92)">
          <path d="M0 -7 Q1.2 -1.2 7 0 Q1.2 1.2 0 7 Q-1.2 1.2 -7 0 Q-1.2 -1.2 0 -7 Z" fill="#95b8f0" />
        </g>
        <g className="hero-vec-spark s4" transform="translate(1345 170)">
          <path d="M0 -8 Q1.3 -1.3 8 0 Q1.3 1.3 0 8 Q-1.3 1.3 -8 0 Q-1.3 -1.3 0 -8 Z" fill="#8bb4f2" />
        </g>

        {/* Subtle University Campus Silhouette (Bottom-Left) */}
        <g className="hero-vec-campus" transform="translate(185 458)" fill="#c7dcf9" opacity="0.52">
          <rect x="0" y="54" width="64" height="72" />
          <polygon points="82,42 142,12 202,42" />
          <rect x="88" y="42" width="108" height="84" />
          <rect x="102" y="56" width="11" height="54" fill="#eef5ff" />
          <rect x="122" y="56" width="11" height="54" fill="#eef5ff" />
          <rect x="142" y="56" width="11" height="54" fill="#eef5ff" />
          <rect x="162" y="56" width="11" height="54" fill="#eef5ff" />
          <rect x="128" y="84" width="26" height="42" rx="13" fill="#dbeafe" />
          <rect x="212" y="62" width="102" height="64" />
          <polygon points="330,54 348,20 366,54" />
          <rect x="332" y="54" width="32" height="72" />
        </g>
      </svg>
    </div>
  );
}
