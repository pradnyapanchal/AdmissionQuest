'use client';

import React from 'react';
import { exportRows, ExportFormat } from '@/lib/exportData';

interface DataActionsBarProps {
  rows: Record<string, any>[];
  filename: string;
  title?: string;
  onRefresh?: () => void;
  onDeleteAll?: () => void;
  deleteAllLabel?: string;
  dark?: boolean;
  disableExport?: boolean;
  upgradeHref?: string;
}

export const DataActionsBar: React.FC<DataActionsBarProps> = ({
  rows,
  filename,
  title,
  onRefresh,
  onDeleteAll,
  deleteAllLabel = 'Clear All',
  dark = false,
  disableExport = false,
  upgradeHref = '/owner/subscription',
}) => {
  const formats: { key: ExportFormat; label: string }[] = [
    { key: 'excel', label: 'Excel' },
    { key: 'csv', label: 'CSV' },
    { key: 'json', label: 'JSON' },
    { key: 'pdf', label: 'PDF' },
  ];

  const btnCls = dark
    ? 'px-2 py-1 rounded text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition'
    : 'px-2 py-1 rounded text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition';

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-500 mr-1">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        Live
      </span>
      {onRefresh && (
        <button type="button" onClick={onRefresh} className={btnCls} title="Refresh live data">
          Refresh
        </button>
      )}
      {disableExport ? (
        <a
          href={upgradeHref}
          title="Upgrade to a Paid Plan to export student leads"
          className="px-2.5 py-1 rounded text-[10px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition"
        >
          🔒 Export Locked (Upgrade Plan)
        </a>
      ) : (
        formats.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => exportRows(rows, filename, f.key, title)}
            className={btnCls}
          >
            {f.label}
          </button>
        ))
      )}
      {onDeleteAll && rows.length > 0 && (
        <button
          type="button"
          onClick={onDeleteAll}
          className="px-2 py-1 rounded text-[10px] font-semibold bg-rose-600/15 hover:bg-rose-600/25 text-rose-500 border border-rose-500/30 transition"
        >
          {deleteAllLabel}
        </button>
      )}
    </div>
  );
};
