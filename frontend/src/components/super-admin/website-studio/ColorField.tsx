'use client';

import React from 'react';

export const ColorField: React.FC<{
  label: string;
  helper?: string;
  value: string;
  defaultValue: string;
  onChange: (hex: string) => void;
}> = ({ label, helper, value, defaultValue, onChange }) => {
  const displayHex = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : defaultValue;

  return (
    <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">{label}</span>
        {value && value.toLowerCase() !== defaultValue.toLowerCase() && (
          <button
            type="button"
            onClick={() => onChange(defaultValue)}
            className="text-[10px] text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
          >
            Reset
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={displayHex}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color picker`}
          className="w-8 h-7 rounded-md border border-slate-200 dark:border-slate-600 bg-transparent cursor-pointer shrink-0 p-0"
        />
        <input
          type="text"
          value={value || defaultValue}
          onChange={(e) => {
            const v = e.target.value.trim();
            onChange(v);
          }}
          placeholder={defaultValue}
          maxLength={9}
          className="w-full min-w-0 font-mono text-[11px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
        />
      </div>
      {helper && <p className="text-[10px] text-slate-400 m-0">{helper}</p>}
    </div>
  );
};
