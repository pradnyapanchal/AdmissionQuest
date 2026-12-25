'use client';

import React from 'react';

interface PortalLoadingLogoProps {
  label?: string;
  inline?: boolean;
  light?: boolean;
}

export const PortalLoadingLogo: React.FC<PortalLoadingLogoProps> = ({
  label = 'Loading AdmissionQuest...',
  inline = false,
  light = false,
}) => {
  return (
    <div
      data-aq-loading={inline ? undefined : '1'}
      className={
        inline
          ? `w-full py-10 px-4 flex flex-col items-center justify-center gap-3 ${light ? 'text-slate-700' : 'text-slate-100'}`
          : 'min-h-screen bg-[#04112c] text-slate-100 flex flex-col items-center justify-center gap-4 px-4'
      }
      aria-label={label}
      role="status"
    >
      <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0a1f4c] border border-blue-400/35 shadow-[0_12px_36px_rgba(14,165,233,0.28)]">
        <img
          src="/logo.webp"
          alt="AdmissionQuest"
          width={40}
          height={20}
          className="w-10 h-10 object-contain animate-pulse"
        />
        <span className="absolute -inset-1.5 rounded-2xl border-2 border-[#7db4ff]/25 border-t-[#7db4ff] animate-spin" />
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className={`font-extrabold text-sm tracking-tight ${light ? 'text-[#0f1f3d]' : 'text-white'}`}>
          Admission<b className="text-[#7db4ff]">Quest</b>
        </span>
        <span className={`text-xs font-medium tracking-wide ${light ? 'text-slate-500' : 'text-slate-300'}`}>
          {label}
        </span>
      </div>
    </div>
  );
};
