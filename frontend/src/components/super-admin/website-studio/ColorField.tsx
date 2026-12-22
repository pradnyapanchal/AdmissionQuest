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
    <div
      className="p-3 rounded-xl space-y-2"
      style={{
        background: 'var(--studio-subcard)',
        border: '1px solid var(--studio-card-border)',
      }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="aq-studio-field-label truncate">{label}</span>
        {value && value.toLowerCase() !== defaultValue.toLowerCase() && (
          <button
            type="button"
            onClick={() => onChange(defaultValue)}
            className="text-[11px] font-semibold cursor-pointer shrink-0 hover:underline"
            style={{ color: 'var(--studio-accent)' }}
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
          className="w-9 h-9 rounded-lg cursor-pointer shrink-0 p-0.5"
          style={{
            background: 'var(--studio-input)',
            border: '1px solid var(--studio-border)',
          }}
        />
        <input
          type="text"
          value={value || defaultValue}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder={defaultValue}
          maxLength={9}
          className="font-mono"
        />
      </div>
      {helper && <p className="aq-studio-helper">{helper}</p>}
    </div>
  );
};
