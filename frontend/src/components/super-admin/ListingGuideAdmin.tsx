'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import {
  AQCategory,
  AQGuideSection,
  getAdmissionQuestGuideSections,
} from '@/lib/admissionquestTemplates';

interface GuideConfigState {
  alignment: 'left' | 'center' | 'justify';
  spacing: 'compact' | 'normal' | 'relaxed';
  pointer_style: 'disc' | 'arrow' | 'check' | 'number' | 'none';
  card_theme: 'ice' | 'white' | 'navy';
  default_expanded: boolean;
  categories: Record<AQCategory, { sections: AQGuideSection[] }>;
}

const DEFAULT_CFG: GuideConfigState = {
  alignment: 'left',
  spacing: 'normal',
  pointer_style: 'disc',
  card_theme: 'ice',
  default_expanded: false,
  categories: {
    boarding: { sections: [] },
    engineering: { sections: [] },
    management: { sections: [] },
    all: { sections: [] },
  },
};

export const ListingGuideAdmin: React.FC = () => {
  const [cfg, setCfg] = useState<GuideConfigState>(DEFAULT_CFG);
  const [cat, setCat] = useState<AQCategory>('boarding');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api
      .get('/sections/listing-guide-config/')
      .then((res) => {
        const d = res.data || {};
        setCfg({
          alignment: d.alignment || 'left',
          spacing: d.spacing || 'normal',
          pointer_style: d.pointer_style || 'disc',
          card_theme: d.card_theme || 'ice',
          default_expanded: Boolean(d.default_expanded),
          categories: {
            boarding: { sections: d.categories?.boarding?.sections || [] },
            engineering: { sections: d.categories?.engineering?.sections || [] },
            management: { sections: d.categories?.management?.sections || [] },
            all: { sections: d.categories?.all?.sections || [] },
          },
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const sections: AQGuideSection[] = cfg.categories[cat]?.sections || [];

  const setCatSections = (next: AQGuideSection[]) => {
    setCfg((prev) => ({
      ...prev,
      categories: {
        ...prev.categories,
        [cat]: { sections: next },
      },
    }));
  };

  const loadDefaultTemplate = () => {
    const tpl = getAdmissionQuestGuideSections(cat, '{location}', '+91 98100 22001');
    setCatSections(tpl);
    setMsg(`Loaded default ${cat} guide template with {location} placeholder. Click Save Guide Settings to publish.`);
  };

  const addSection = () => {
    setCatSections([
      ...sections,
      {
        title: `New Guide Section for {location}`,
        intro: '',
        paragraphs: ['Write paragraph content here. Use {location} for dynamic city/state name.'],
        bullets: [{ label: 'Key Point', text: 'Details about {location} institutions.' }],
      },
    ]);
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setCatSections(copy);
  };

  const removeSection = (idx: number) => {
    setCatSections(sections.filter((_, i) => i !== idx));
  };

  const updateSection = (idx: number, patch: Partial<AQGuideSection>) => {
    setCatSections(sections.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const save = async () => {
    setSaving(true);
    setMsg('');
    try {
      await api.put('/sections/listing-guide-config/', cfg);
      setMsg('Saved Listing Guide alignment, spacing, pointer style, and CRUD sections!');
    } catch {
      setMsg('Failed to save Listing Guide settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-500">
        Loading Listing Guide Studio...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Listing Guide Card Studio (Alignment · Spacing · Pointers · Sections CRUD)
          </h3>
          <p className="text-xs text-slate-500">
            Controls the full-width editorial guide card on Boarding, Engineering, Management &amp; All listing pages. Use{' '}
            <code className="px-1 py-0.5 rounded bg-slate-100">{'{location}'}</code> to auto-insert the active State or City.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void save()}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Guide Settings'}
        </button>
      </div>

      {msg && <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">{msg}</div>}

      {/* Layout, Alignment, Spacing & Pointer Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">Text Alignment</span>
          <select
            value={cfg.alignment}
            onChange={(e) => setCfg({ ...cfg, alignment: e.target.value as GuideConfigState['alignment'] })}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
          >
            <option value="left">Left Aligned</option>
            <option value="center">Center Aligned</option>
            <option value="justify">Justified</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">Section &amp; Paragraph Spacing</span>
          <select
            value={cfg.spacing}
            onChange={(e) => setCfg({ ...cfg, spacing: e.target.value as GuideConfigState['spacing'] })}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
          >
            <option value="compact">Compact</option>
            <option value="normal">Normal (Recommended)</option>
            <option value="relaxed">Relaxed / Airy</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">Pointer / Bullet Style</span>
          <select
            value={cfg.pointer_style}
            onChange={(e) => setCfg({ ...cfg, pointer_style: e.target.value as GuideConfigState['pointer_style'] })}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
          >
            <option value="disc">Bullet Disc (•)</option>
            <option value="arrow">Royal Arrow (→)</option>
            <option value="check">Teal Check (✓)</option>
            <option value="number">Numbered (1. 2. 3.)</option>
            <option value="none">Plain (No Bullet)</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">Card Surface Theme</span>
          <select
            value={cfg.card_theme}
            onChange={(e) => setCfg({ ...cfg, card_theme: e.target.value as GuideConfigState['card_theme'] })}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
          >
            <option value="ice">Website Glass White</option>
            <option value="white">Crisp Pure White</option>
            <option value="navy">Soft Ice-Blue Gradient</option>
          </select>
        </label>

        <label className="flex items-center gap-2 pt-5 cursor-pointer font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={cfg.default_expanded}
            onChange={(e) => setCfg({ ...cfg, default_expanded: e.target.checked })}
          />
          <span>Expanded by Default</span>
        </label>
      </div>

      {/* Category Switcher + CRUD Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['boarding', 'Boarding Schools'],
            ['engineering', 'Engineering Colleges'],
            ['management', 'Management Colleges'],
            ['all', 'All Colleges'],
          ] as [AQCategory, string][]).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setCat(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                cat === k ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label} ({cfg.categories[k]?.sections?.length || 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadDefaultTemplate}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Load Default {cat} Template
          </button>
          <button
            type="button"
            onClick={addSection}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            + Add Section
          </button>
        </div>
      </div>

      {/* Sections List */}
      {sections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
          No custom sections saved for <strong>{cat}</strong> (currently using built-in AdmissionQuest template). Click{' '}
          <strong>Load Default {cat} Template</strong> or <strong>+ Add Section</strong> to customize.
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, sIdx) => (
            <div key={sIdx} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700">Section #{sIdx + 1}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveSection(sIdx, -1)}
                    disabled={sIdx === 0}
                    className="px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(sIdx, 1)}
                    disabled={sIdx === sections.length - 1}
                    className="px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSection(sIdx)}
                    className="px-2.5 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 font-semibold cursor-pointer"
                  >
                    Delete Section
                  </button>
                </div>
              </div>

              <input
                value={sec.title}
                onChange={(e) => updateSection(sIdx, { title: e.target.value })}
                placeholder="Section Heading"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-bold text-slate-900"
              />

              <textarea
                value={sec.intro || ''}
                onChange={(e) => updateSection(sIdx, { intro: e.target.value })}
                rows={2}
                placeholder="Optional intro sentence..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
              />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-600">Paragraphs</span>
                  <button
                    type="button"
                    onClick={() => updateSection(sIdx, { paragraphs: [...(sec.paragraphs || []), ''] })}
                    className="text-blue-600 font-bold hover:underline cursor-pointer"
                  >
                    + Add Paragraph
                  </button>
                </div>
                {(sec.paragraphs || []).map((p, pIdx) => (
                  <div key={pIdx} className="flex gap-2">
                    <textarea
                      value={p}
                      onChange={(e) => {
                        const nextP = [...(sec.paragraphs || [])];
                        nextP[pIdx] = e.target.value;
                        updateSection(sIdx, { paragraphs: nextP });
                      }}
                      rows={2}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSection(sIdx, {
                          paragraphs: (sec.paragraphs || []).filter((_, i) => i !== pIdx),
                        })
                      }
                      className="px-2 rounded border border-rose-200 text-rose-600 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-600">Pointer / Bullet Points</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSection(sIdx, { bullets: [...(sec.bullets || []), { label: '', text: '' }] })
                    }
                    className="text-blue-600 font-bold hover:underline cursor-pointer"
                  >
                    + Add Bullet
                  </button>
                </div>
                {(sec.bullets || []).map((b, bIdx) => (
                  <div key={bIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      value={b.label || ''}
                      onChange={(e) => {
                        const nextB = [...(sec.bullets || [])];
                        nextB[bIdx] = { ...nextB[bIdx], label: e.target.value };
                        updateSection(sIdx, { bullets: nextB });
                      }}
                      placeholder="Bold Label (optional)"
                      className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                    />
                    <input
                      value={b.text}
                      onChange={(e) => {
                        const nextB = [...(sec.bullets || [])];
                        nextB[bIdx] = { ...nextB[bIdx], text: e.target.value };
                        updateSection(sIdx, { bullets: nextB });
                      }}
                      placeholder="Bullet text..."
                      className="sm:col-span-7 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSection(sIdx, {
                          bullets: (sec.bullets || []).filter((_, i) => i !== bIdx),
                        })
                      }
                      className="sm:col-span-1 px-2 py-1.5 rounded border border-rose-200 text-rose-600 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
