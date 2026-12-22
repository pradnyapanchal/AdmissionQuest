'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';

export interface SortableItem {
  id: string;
  label: string;
  sublabel?: string;
  enabled?: boolean;
}

export const SortableList: React.FC<{
  items: SortableItem[];
  onMove: (fromIndex: number, toIndex: number) => void;
  onToggle?: (id: string, enabled: boolean) => void;
}> = ({ items, onMove, onToggle }) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div
          key={item.id}
          draggable
          onDragStart={() => setDragIdx(idx)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragIdx !== null && dragIdx !== idx) onMove(dragIdx, idx);
            setDragIdx(null);
          }}
          onDragEnd={() => setDragIdx(null)}
          className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition ${
            dragIdx === idx
              ? 'border-teal-400 bg-teal-50/70 dark:bg-teal-950/40'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="cursor-grab text-slate-400 hover:text-slate-600 shrink-0" title="Drag to reorder">
              <GripVertical className="w-4 h-4" />
            </span>
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
              {idx + 1}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{item.label}</div>
              {item.sublabel && <div className="text-[10px] text-slate-500 truncate">{item.sublabel}</div>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onMove(idx, idx - 1)}
              aria-label={`Move ${item.label} up`}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === items.length - 1}
              onClick={() => onMove(idx, idx + 1)}
              aria-label={`Move ${item.label} down`}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            {onToggle && (
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer pl-1">
                <input
                  type="checkbox"
                  checked={item.enabled !== false}
                  onChange={(e) => onToggle(item.id, e.target.checked)}
                  className="accent-teal-600"
                />
                <span className={item.enabled !== false ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-400'}>
                  {item.enabled !== false ? 'Visible' : 'Hidden'}
                </span>
              </label>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
