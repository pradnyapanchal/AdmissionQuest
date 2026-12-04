'use client';

import React from 'react';

export const PortalLoadingLogo: React.FC<{ label?: string }> = ({ label = 'Loading AdmissionQuest...' }) => {
  return (
    <div className="min-h-screen bg-[#040d1a] text-slate-100 flex flex-col items-center justify-center gap-3 px-4">
      <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0a1f4c] border border-cyan-400/30 shadow-xl">
        <img src="/logo.png" alt="AdmissionQuest" className="w-9 h-9 object-contain animate-pulse" />
        <span className="absolute -inset-1 rounded-2xl border-2 border-cyan-400/30 border-t-cyan-400 animate-spin" />
      </div>
      <div className="text-xs font-semibold tracking-wide text-slate-300">{label}</div>
    </div>
  );
};
