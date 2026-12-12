'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, X } from 'lucide-react';

interface FavouriteAuthModalProps {
  open: boolean;
  onClose: () => void;
  institutionName?: string;
}

export const FavouriteAuthModal: React.FC<FavouriteAuthModalProps> = ({
  open,
  onClose,
  institutionName,
}) => {
  if (!open) return null;

  const nextUrl =
    typeof window !== 'undefined'
      ? encodeURIComponent(window.location.pathname + window.location.search)
      : encodeURIComponent('/colleges');

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#08193d] border border-blue-400/30 p-6 sm:p-7 shadow-2xl space-y-4 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-rose-500/20 border border-rose-400/30 text-rose-300">
              <Heart className="w-5 h-5 fill-rose-400/40" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-white">Save to Favourites</h3>
              {institutionName && (
                <p className="text-[11px] text-cyan-300 font-medium line-clamp-1">{institutionName}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-100 font-medium leading-relaxed">
          Please log in or create an account to save schools to your favourites.
        </p>
        <p className="text-xs text-slate-300">
          You can browse and compare institutions side-by-side without logging in. Sign in to save permanent favourites, submit tracked enquiries, and receive deadline alerts.
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            Continue Browsing
          </button>
          <Link
            href={`/register?next=${nextUrl}`}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-xs font-bold transition"
          >
            Register
          </Link>
          <Link
            href={`/login?next=${nextUrl}`}
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-md transition"
          >
            Login
          </Link>
        </div>
      </div>
    </div>
  );
};
