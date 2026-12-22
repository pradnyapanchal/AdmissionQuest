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

const ACTIVE_PILL: Record<StudioGroupDef['accent'], string> = {
  blue: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
  purple: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800',
  orange: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-800',
  teal: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800',
  pink: 'bg-pink-50 text-pink-800 border-pink-200 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-800',
  slate: 'bg-slate-100 text-slate-900 border-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700',
  red: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800',
};

export const SettingsSidebar: React.FC<{
  activeId: StudioGroupId;
  onSelect: (id: StudioGroupId) => void;
  dirtyMap: Partial<Record<StudioGroupId, boolean>>;
}> = ({ activeId, onSelect, dirtyMap }) => {
  return (
    <>
      {/* Mobile / Tablet Horizontal Scroller */}
      <div className="lg:hidden flex flex-nowrap overflow-x-auto gap-1.5 pb-1.5 no-scrollbar">
        {STUDIO_GROUPS.map((g) => {
          const active = g.id === activeId;
          const dirty = Boolean(dirtyMap[g.id]);
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelect(g.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                active
                  ? ACTIVE_PILL[g.accent]
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              {ICONS[g.id]}
              <span>{g.label}</span>
              {dirty && <span className="w-2 h-2 rounded-full bg-amber-500" title="Unsaved changes" />}
            </button>
          );
        })}
      </div>

      {/* Desktop Sticky Left Vertical Sub-Nav */}
      <nav
        aria-label="Website Studio Sections"
        className="hidden lg:flex flex-col gap-1 w-56 shrink-0 sticky top-20 self-start rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-2xs"
      >
        <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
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
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                active
                  ? ACTIVE_PILL[g.accent]
                  : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {ICONS[g.id]}
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{g.label}</div>
                  <div className="text-[10px] opacity-75 truncate">{g.shortDesc}</div>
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
