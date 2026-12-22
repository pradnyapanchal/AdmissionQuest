'use client';

import React from 'react';
import { RotateCcw, Save } from 'lucide-react';
import type { StudioGroupDef } from './SettingsSidebar';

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
    <div className={`aq-studio-card aq-studio-accent-${accent}`}>
      <div
        className="aq-studio-card-head"
        style={{
          borderTop: '3px solid var(--studio-accent)',
          background: 'var(--studio-card)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 text-white shadow-xs"
            style={{ background: 'var(--studio-accent)' }}
          >
            {icon}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[15px] font-extrabold m-0" style={{ color: 'var(--studio-accent)' }}>
                {title}
              </h3>
              {dirty && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[10px] font-bold">
                  Unsaved
                </span>
              )}
            </div>
            <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--studio-muted)' }}>
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onResetSection && (
            <button type="button" onClick={onResetSection} className="aq-studio-btn-reset">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset this section</span>
            </button>
          )}
          {onSaveSection && (
            <button type="button" disabled={saving} onClick={onSaveSection} className="aq-studio-btn-save">
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save this section'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="aq-studio-card-body">{children}</div>
    </div>
  );
};
