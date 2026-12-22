'use client';

import React from 'react';
import { RotateCcw, Save } from 'lucide-react';
import type { StudioGroupDef } from './SettingsSidebar';

const HEADER_STRIP: Record<StudioGroupDef['accent'], string> = {
  blue: 'border-t-4 border-t-blue-600 bg-blue-50/60 dark:bg-blue-950/30',
  emerald: 'border-t-4 border-t-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30',
  purple: 'border-t-4 border-t-purple-600 bg-purple-50/60 dark:bg-purple-950/30',
  orange: 'border-t-4 border-t-orange-500 bg-orange-50/60 dark:bg-orange-950/30',
  teal: 'border-t-4 border-t-teal-600 bg-teal-50/60 dark:bg-teal-950/30',
  pink: 'border-t-4 border-t-pink-600 bg-pink-50/60 dark:bg-pink-950/30',
  slate: 'border-t-4 border-t-slate-600 bg-slate-100/80 dark:bg-slate-800/50',
  red: 'border-t-4 border-t-rose-600 bg-rose-50/60 dark:bg-rose-950/30',
};

const ICON_BADGE: Record<StudioGroupDef['accent'], string> = {
  blue: 'bg-blue-600 text-white',
  emerald: 'bg-emerald-600 text-white',
  purple: 'bg-purple-600 text-white',
  orange: 'bg-orange-500 text-white',
  teal: 'bg-teal-600 text-white',
  pink: 'bg-pink-600 text-white',
  slate: 'bg-slate-700 text-white',
  red: 'bg-rose-600 text-white',
};

export const SectionCard: React.FC<{
  accent: StudioGroupDef['accent'];
  icon: React.ReactNode;
  title: string;
  description: string;
  dirty?: boolean;
  saving?: boolean;
  onSaveSection?: () => void;
  onResetSection?: () => void;
  children: React.ReactNode;
}> = ({ accent, icon, title, description, dirty, saving, onSaveSection, onResetSection, children }) => {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
      <div className={`px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 ${HEADER_STRIP[accent]}`}>
        <div className="flex items-center gap-3 min-w-0">
          <span className={`w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 shadow-xs ${ICON_BADGE[accent]}`}>
            {icon}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 m-0">{title}</h3>
              {dirty && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 text-[10px] font-bold">
                  Unsaved
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 m-0 mt-0.5">{description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onResetSection && (
            <button
              type="button"
              onClick={onResetSection}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset this section</span>
            </button>
          )}
          {onSaveSection && (
            <button
              type="button"
              disabled={saving}
              onClick={onSaveSection}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f1e3d] hover:bg-[#1a3366] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50 transition shadow-2xs"
            >
              <Save className="w-3 h-3" />
              <span>{saving ? 'Saving...' : 'Save this section'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">{children}</div>
    </div>
  );
};
