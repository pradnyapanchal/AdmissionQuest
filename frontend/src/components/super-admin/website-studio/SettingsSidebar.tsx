'use client';

import React from 'react';
import {
  Sparkles,
  Type,
  Palette,
  Image as ImageIcon,
  ListOrdered,
  MapPin,
  Share2,
  SearchCode,
} from 'lucide-react';

export type StudioGroupId =
  | 'brand'
  | 'text'
  | 'theme'
  | 'banners'
  | 'order'
  | 'cities_courses'
  | 'social'
  | 'seo';

export interface StudioGroupDef {
  id: StudioGroupId;
  label: string;
  shortDesc: string;
  accent: 'blue' | 'emerald' | 'purple' | 'orange' | 'teal' | 'pink' | 'slate' | 'red';
}

export const STUDIO_GROUPS: StudioGroupDef[] = [
  { id: 'brand', label: 'Brand Identity', shortDesc: 'Logo, favicon & site name', accent: 'blue' },
  { id: 'text', label: 'Homepage Text', shortDesc: 'Hero, paths, steps & headings', accent: 'emerald' },
  { id: 'theme', label: 'Colors & Theme', shortDesc: 'Palettes, swatches & fonts', accent: 'purple' },
  { id: 'banners', label: 'Hero Banners & Images', shortDesc: 'Banners & section photos', accent: 'orange' },
  { id: 'order', label: 'Sections & Order', shortDesc: 'Drag to reorder & toggle', accent: 'teal' },
  { id: 'cities_courses', label: 'Cities & Courses', shortDesc: 'City & course card images', accent: 'pink' },
  { id: 'social', label: 'Socials & Footer', shortDesc: 'Links, contact & footer copy', accent: 'slate' },
  { id: 'seo', label: 'SEO & Meta', shortDesc: 'Default title & description', accent: 'red' },
];

const ICONS: Record<StudioGroupId, React.ReactNode> = {
  brand: <Sparkles className="w-4 h-4 shrink-0" />,
  text: <Type className="w-4 h-4 shrink-0" />,
  theme: <Palette className="w-4 h-4 shrink-0" />,
  banners: <ImageIcon className="w-4 h-4 shrink-0" />,
  order: <ListOrdered className="w-4 h-4 shrink-0" />,
  cities_courses: <MapPin className="w-4 h-4 shrink-0" />,
  social: <Share2 className="w-4 h-4 shrink-0" />,
  seo: <SearchCode className="w-4 h-4 shrink-0" />,
};

export const SettingsSidebar: React.FC<{
  activeId: StudioGroupId;
  onSelect: (id: StudioGroupId) => void;
  dirtyMap: Partial<Record<StudioGroupId, boolean>>;
}> = ({ activeId, onSelect, dirtyMap }) => {
  return (
    <>
      {/* Mobile / Tablet (< 900px) Horizontal Scroller */}
      <div className="aq-studio-sidebar-mobile no-scrollbar">
        {STUDIO_GROUPS.map((g) => {
          const active = g.id === activeId;
          const dirty = Boolean(dirtyMap[g.id]);
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelect(g.id)}
              className={`aq-studio-accent-${g.accent} inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition`}
              style={
                active
                  ? {
                      background: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-accent)',
                    }
                  : {
                      background: 'var(--studio-card)',
                      borderColor: 'var(--studio-card-border)',
                      color: 'var(--studio-label)',
                    }
              }
            >
              {ICONS[g.id]}
              <span>{g.label}</span>
              {dirty && <span className="w-2 h-2 rounded-full bg-amber-500" title="Unsaved changes" />}
            </button>
          );
        })}
      </div>

      {/* Desktop Sticky Left Vertical Sub-Nav (280px) */}
      <nav aria-label="Website Studio Sections" className="aq-studio-sidebar-desktop flex flex-col gap-1">
        <div
          className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider"
          style={{ color: 'var(--studio-muted)' }}
        >
          Studio Sections
        </div>
        {STUDIO_GROUPS.map((g) => {
          const active = g.id === activeId;
          const dirty = Boolean(dirtyMap[g.id]);
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelect(g.id)}
              className={`aq-studio-accent-${g.accent} w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border text-left transition cursor-pointer`}
              style={
                active
                  ? {
                      background: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-text)',
                    }
                  : {
                      background: 'transparent',
                      borderColor: 'transparent',
                      color: 'var(--studio-label)',
                    }
              }
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span style={{ color: active ? 'var(--studio-accent)' : 'var(--studio-muted)' }}>
                  {ICONS[g.id]}
                </span>
                <div className="min-w-0">
                  <div
                    className="text-xs font-bold truncate"
                    style={{ color: active ? 'var(--studio-accent)' : 'var(--studio-text)' }}
                  >
                    {g.label}
                  </div>
                  <div className="text-[10.5px] truncate" style={{ color: 'var(--studio-muted)' }}>
                    {g.shortDesc}
                  </div>
                </div>
              </div>
              {dirty && (
                <span
                  className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                  title="Unsaved changes in this section"
                />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
};
