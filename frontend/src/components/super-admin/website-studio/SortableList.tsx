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
    <div className="space-y-2.5">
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
          className="p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 transition"
          style={{
            background: dragIdx === idx ? 'var(--studio-accent-soft)' : 'var(--studio-subcard)',
            border: `1px solid ${dragIdx === idx ? 'var(--studio-accent)' : 'var(--studio-card-border)'}`,
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="cursor-grab shrink-0" style={{ color: 'var(--studio-muted)' }} title="Drag to reorder">
              <GripVertical className="w-4 h-4" />
            </span>
            <span
              className="inline-flex items-center justify-center w-6 h-6 rounded-md text-[11px] font-bold shrink-0"
              style={{
                background: 'var(--studio-input)',
                border: '1px solid var(--studio-border)',
                color: 'var(--studio-text)',
              }}
            >
              {idx + 1}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate" style={{ color: 'var(--studio-text)' }}>
                {item.label}
              </div>
              {item.sublabel && (
                <div className="text-[11px] truncate" style={{ color: 'var(--studio-muted)' }}>
                  {item.sublabel}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onMove(idx, idx - 1)}
              aria-label={`Move ${item.label} up`}
              className="p-1.5 rounded-lg disabled:opacity-35 cursor-pointer"
              style={{
                background: 'var(--studio-input)',
                border: '1px solid var(--studio-border)',
                color: 'var(--studio-text)',
              }}
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === items.length - 1}
              onClick={() => onMove(idx, idx + 1)}
              aria-label={`Move ${item.label} down`}
              className="p-1.5 rounded-lg disabled:opacity-35 cursor-pointer"
              style={{
                background: 'var(--studio-input)',
                border: '1px solid var(--studio-border)',
                color: 'var(--studio-text)',
              }}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            {onToggle && (
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer pl-1">
                <input
                  type="checkbox"
                  checked={item.enabled !== false}
                  onChange={(e) => onToggle(item.id, e.target.checked)}
                  className="accent-teal-500"
                />
                <span style={{ color: item.enabled !== false ? '#10b981' : 'var(--studio-muted)' }}>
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
