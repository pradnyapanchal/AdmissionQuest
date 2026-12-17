'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('AdmissionQuest page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f8ff] px-4 text-[#0b1e4d]">
      <div className="max-w-md w-full rounded-2xl bg-white border border-[#bfdbfe] shadow-lg p-7 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-xl bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center text-[#1d4ed8] font-bold text-lg">
          AQ
        </div>
        <h1 className="text-xl font-bold text-[#0b1e4d] m-0">
          Unable to load this page right now
        </h1>
        <p className="text-sm text-[#4d6288] leading-relaxed m-0">
          A temporary connection or deployment refresh occurred. Please reload or return to the homepage.
        </p>
        {error?.message && (
          <p className="text-[11px] font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 break-words m-0">
            {error.message}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.location.reload();
              } else {
                reset();
              }
            }}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#0b1e4d] text-white text-xs font-bold shadow-sm hover:brightness-110 transition cursor-pointer"
          >
            Reload Page
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] text-[#0b1e4d] text-xs font-bold hover:bg-[#dbeafe] transition no-underline"
          >
            Go to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
