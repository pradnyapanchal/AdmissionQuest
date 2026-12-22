'use client';

import React from 'react';
import {
  LayoutGrid,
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
  | 'overview'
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
  { id: 'overview', label: 'All Homepage Sections', shortDesc: 'Complete section-by-section map', accent: 'blue' },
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
  overview: <LayoutGrid className="w-4 h-4 shrink-0" />,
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
    <nav aria-label="Website Studio Sections" className="aq-studio-topnav no-scrollbar">
      {STUDIO_GROUPS.map((g) => {
        const active = g.id === activeId;
        const dirty = Boolean(dirtyMap[g.id]);
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => onSelect(g.id)}
            title={g.shortDesc}
            className={`aq-studio-accent-${g.accent} inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition`}
            style={
              active
                ? {
                    background: 'var(--studio-accent-soft)',
                    borderColor: 'var(--studio-accent)',
                    color: 'var(--studio-accent)',
                  }
                : {
                    background: 'transparent',
                    borderColor: 'transparent',
                    color: 'var(--studio-label)',
                  }
            }
          >
            {ICONS[g.id]}
            <span>{g.label}</span>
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
  );
};
