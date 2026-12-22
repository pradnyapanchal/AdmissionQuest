'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import {
  AQCategory,
  AQFaqItem,
  AQGuideSection,
  getAdmissionQuestBottomGuide,
  getAdmissionQuestFaqs,
  getAdmissionQuestGuideSections,
  getSharedUniversalFaqs,
} from '@/lib/admissionquestTemplates';

interface HighlightItem {
  label: string;
  value: string;
}

interface CategoryGuideConfig {
  sections: AQGuideSection[];
  bottom_sections?: AQGuideSection[];
  faqs?: AQFaqItem[];
  key_highlights?: HighlightItem[];
  key_highlights_title?: string;
  top_institutions_title?: string;
  top_limit?: number;
  faq_section_title?: string;
  contact_phone?: string;
}

interface GuideConfigState {
  alignment: 'left' | 'center' | 'justify';
  spacing: 'compact' | 'normal' | 'relaxed';
  pointer_style: 'disc' | 'arrow' | 'check' | 'number' | 'none';
  card_theme: 'ice' | 'white' | 'navy';
  default_expanded: boolean;
  faq_mode: 'per_category' | 'shared';
  shared_faqs: AQFaqItem[];
  global_shared_faqs: AQFaqItem[];
  include_shared_faqs: boolean;
  contact_phone: string;
  categories: Record<AQCategory, CategoryGuideConfig>;
}

const DEFAULT_CFG: GuideConfigState = {
  alignment: 'left',
  spacing: 'normal',
  pointer_style: 'disc',
  card_theme: 'ice',
  default_expanded: false,
  faq_mode: 'per_category',
  shared_faqs: [],
  global_shared_faqs: [],
  include_shared_faqs: true,
  contact_phone: '',
  categories: {
    boarding: { sections: [], faqs: [], key_highlights: [] },
    engineering: { sections: [], faqs: [], key_highlights: [] },
    management: { sections: [], faqs: [], key_highlights: [] },
    all: { sections: [], faqs: [], key_highlights: [] },
  },
};

export const ListingGuideAdmin: React.FC = () => {
  const [cfg, setCfg] = useState<GuideConfigState>(DEFAULT_CFG);
  const [cat, setCat] = useState<AQCategory>('boarding');
  const [guidePlacement, setGuidePlacement] = useState<'above' | 'below'>('above');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [historyRows, setHistoryRows] = useState<any[]>([]);

  const loadHistory = () => {
    api
      .get('/auth/change-history/', { params: { entity_type: 'listing_guide_config', _t: Date.now() } })
      .then((res) => {
        const rows = Array.isArray(res.data?.items) ? res.data.items : Array.isArray(res.data) ? res.data : [];
        setHistoryRows(rows.slice(0, 15));
      })
      .catch(() => {});
  };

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
          faq_mode: d.faq_mode === 'shared' ? 'shared' : 'per_category',
          shared_faqs: Array.isArray(d.shared_faqs) ? d.shared_faqs : [],
          global_shared_faqs: Array.isArray(d.global_shared_faqs) ? d.global_shared_faqs : [],
          include_shared_faqs: d.include_shared_faqs !== false,
          contact_phone: d.contact_phone || '',
          categories: {
            boarding: { ...(d.categories?.boarding || {}), sections: d.categories?.boarding?.sections || [] },
            engineering: { ...(d.categories?.engineering || {}), sections: d.categories?.engineering?.sections || [] },
            management: { ...(d.categories?.management || {}), sections: d.categories?.management?.sections || [] },
            all: { ...(d.categories?.all || {}), sections: d.categories?.all?.sections || [] },
          },
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    loadHistory();
  }, []);

  const activeCatCfg: CategoryGuideConfig = cfg.categories[cat] || { sections: [], bottom_sections: [] };
  const sections: AQGuideSection[] =
    guidePlacement === 'below' ? activeCatCfg.bottom_sections || [] : activeCatCfg.sections || [];
  const catFaqs: AQFaqItem[] = activeCatCfg.faqs || [];
  const catHighlights: HighlightItem[] = activeCatCfg.key_highlights || [];

  const updateCatCfg = (patch: Partial<CategoryGuideConfig>) => {
    setCfg((prev) => ({
      ...prev,
      categories: {
        ...prev.categories,
        [cat]: {
          ...prev.categories[cat],
          ...patch,
        },
      },
    }));
  };

  const setCatSections = (next: AQGuideSection[]) => {
    if (guidePlacement === 'below') {
      updateCatCfg({ bottom_sections: next });
    } else {
      updateCatCfg({ sections: next });
    }
  };

  const loadDefaultFaqs = () => {
    const def = getAdmissionQuestFaqs(cat, '{location}', 0, activeCatCfg.contact_phone || cfg.contact_phone || undefined);
    if (cfg.faq_mode === 'shared') {
      setCfg((prev) => ({ ...prev, shared_faqs: def }));
      setMsg('Loaded default FAQs into Shared FAQ Set (applies to all listing pages). Click Save Guide Settings to publish.');
    } else {
      updateCatCfg({ faqs: def });
      setMsg(`Loaded default ${cat} FAQs with {location} variable. Click Save Guide Settings to publish.`);
    }
  };

  const activeFaqList: AQFaqItem[] = cfg.faq_mode === 'shared' ? cfg.shared_faqs : catFaqs;
  const setActiveFaqList = (next: AQFaqItem[]) => {
    if (cfg.faq_mode === 'shared') {
      setCfg((prev) => ({ ...prev, shared_faqs: next }));
    } else {
      updateCatCfg({ faqs: next });
    }
  };

  const loadDefaultTemplate = () => {
    const phone = activeCatCfg.contact_phone || cfg.contact_phone || '+91 98100 22001';
    const tpl =
      guidePlacement === 'below'
        ? getAdmissionQuestBottomGuide(cat, '{location}', phone)?.sections || []
        : getAdmissionQuestGuideSections(cat, '{location}', phone);
    setCatSections(tpl);
    setMsg(
      `Loaded default ${cat} ${guidePlacement === 'below' ? 'below-listing' : 'above-listing'} template with {location} & {phone} variables. Click Save Guide Settings to publish.`
    );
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
      setMsg('Saved Listing Guide, Key Highlights, 16+ Category FAQs & 3 Shared Universal FAQs!');
      loadHistory();
    } catch {
      setMsg('Failed to save Listing Guide settings.');
    } finally {
      setSaving(false);
    }
  };

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewRoute, setPreviewRoute] = useState('/boarding-school-in-dehradun');
  const [previewRefresh, setPreviewRefresh] = useState(0);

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
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPreviewRefresh((n) => n + 1);
              setPreviewOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
          >
            Live Preview Listing Page
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void save()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Guide Settings'}
          </button>
        </div>
      </div>

      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-900 text-white">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span>Live Listing Page Preview</span>
                <select
                  value={previewRoute}
                  onChange={(e) => {
                    setPreviewRoute(e.target.value);
                    setPreviewRefresh((n) => n + 1);
                  }}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white"
                >
                  <option value="/boarding-school-in-dehradun">Boarding: Dehradun (/boarding-school-in-dehradun)</option>
                  <option value="/engineering-college-in-pune">Engineering: Pune (/engineering-college-in-pune)</option>
                  <option value="/management-college-in-mumbai">Management: Mumbai (/management-college-in-mumbai)</option>
                  <option value="/boarding-schools">All Boarding Schools (/boarding-schools)</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewRefresh((n) => n + 1)}
                  className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold cursor-pointer"
                >
                  Refresh
                </button>
                <a
                  href={previewRoute}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-white no-underline"
                >
                  Open Tab ↗
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <iframe
              key={`${previewRoute}-${previewRefresh}`}
              src={previewRoute}
              title="Listing Page Live Preview"
              className="w-full flex-1 border-0 bg-white"
            />
          </div>
        </div>
      )}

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
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGuidePlacement('above')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              guidePlacement === 'above'
                ? 'bg-[#0b1e4d] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Above-Listing Guide Sections
          </button>
          <button
            type="button"
            onClick={() => setGuidePlacement('below')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              guidePlacement === 'below'
                ? 'bg-[#0b1e4d] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Below-Listing Guide Sections
          </button>
        </div>
        <span className="text-[11px] text-slate-500">
          Variables: <code>{'{location}'}</code>, <code>{'{city}'}</code>, <code>{'{state}'}</code>, <code>{'{count}'}</code>, <code>{'{phone}'}</code>
        </span>
      </div>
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

      {/* Dynamic Variables + Headings, Key Highlights & Helpline Override */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              Dynamic Headings, Key Highlights &amp; Top Institutions ({cat.toUpperCase()})
            </h4>
            <p className="text-[11px] text-slate-600">
              Variables supported:{' '}
              {['{location}', '{city}', '{state}', '{count}', '{ownership}', '{phone}'].map((v) => (
                <code key={v} className="mx-0.5 px-1.5 py-0.5 rounded bg-white border border-blue-200 text-blue-800 font-semibold">
                  {v}
                </code>
              ))}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="font-bold text-slate-700 block">Key Highlights Heading</span>
            <input
              value={activeCatCfg.key_highlights_title || ''}
              onChange={(e) => updateCatCfg({ key_highlights_title: e.target.value })}
              placeholder={`e.g. Top {location} Highlights`}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700 block">Top Filtered Institutions Heading</span>
            <input
              value={activeCatCfg.top_institutions_title || ''}
              onChange={(e) => updateCatCfg({ top_institutions_title: e.target.value })}
              placeholder={`e.g. Top 10 Institutions in {location}`}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700 block">Top Institutions Count</span>
            <select
              value={activeCatCfg.top_limit || 10}
              onChange={(e) => updateCatCfg({ top_limit: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
            >
              <option value={5}>Top 5</option>
              <option value={10}>Top 10</option>
              <option value={15}>Top 15</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700 block">FAQ Section Heading</span>
            <input
              value={activeCatCfg.faq_section_title || ''}
              onChange={(e) => updateCatCfg({ faq_section_title: e.target.value })}
              placeholder={`e.g. {location} Admissions FAQs`}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700 block">Category Helpline Contact</span>
            <input
              value={activeCatCfg.contact_phone || ''}
              onChange={(e) => updateCatCfg({ contact_phone: e.target.value })}
              placeholder="+91 98100 22001"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700 block">Global Fallback Helpline</span>
            <input
              value={cfg.contact_phone || ''}
              onChange={(e) => setCfg((prev) => ({ ...prev, contact_phone: e.target.value }))}
              placeholder="+91 98100 22000"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
            />
          </label>
        </div>

        {/* Custom Key Highlights Rows */}
        <div className="space-y-2 pt-2 border-t border-blue-200">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800">Custom Key Highlights Cards ({catHighlights.length})</span>
            <button
              type="button"
              onClick={() =>
                updateCatCfg({
                  key_highlights: [
                    ...catHighlights,
                    { label: 'Verified Campuses in {location}', value: '{count}+ institutions with transparent fees' },
                  ],
                })
              }
              className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold cursor-pointer"
            >
              + Add Highlight Card
            </button>
          </div>
          {catHighlights.length === 0 ? (
            <p className="text-[11px] text-slate-500 m-0">
              Using automatic live highlights (Total Institutions, Ownership Breakdown, Admission Process). Add custom cards to override or customize.
            </p>
          ) : (
            <div className="space-y-2">
              {catHighlights.map((hl, hIdx) => (
                <div key={hIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    value={hl.label}
                    onChange={(e) => {
                      const next = [...catHighlights];
                      next[hIdx] = { ...next[hIdx], label: e.target.value };
                      updateCatCfg({ key_highlights: next });
                    }}
                    placeholder="Highlight Label (e.g. Average Annual Fee)"
                    className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                  />
                  <input
                    value={hl.value}
                    onChange={(e) => {
                      const next = [...catHighlights];
                      next[hIdx] = { ...next[hIdx], value: e.target.value };
                      updateCatCfg({ key_highlights: next });
                    }}
                    placeholder="Highlight Value (supports {location}, {count}, {ownership}, {phone})"
                    className="sm:col-span-7 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => updateCatCfg({ key_highlights: catHighlights.filter((_, i) => i !== hIdx) })}
                    className="sm:col-span-1 px-2 py-1.5 rounded border border-rose-200 text-rose-600 bg-white cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Shared vs Per-Category FAQs Studio */}
      <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              Listing &amp; Category FAQs Manager ({cfg.faq_mode === 'shared' ? 'Shared Across All Pages' : `${cat.toUpperCase()} Category`})
            </h4>
            <p className="text-[11px] text-slate-600">
              Choose whether one FAQ set applies to ALL listing/category pages or each category (Boarding, Engineering, Management, All) has its own FAQs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadDefaultFaqs}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
            >
              Load Default FAQs
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveFaqList([
                  ...activeFaqList,
                  {
                    question: `What are the top institutions in {location}?`,
                    answer: `Explore {count}+ verified institutions in {location} on AdmissionQuest. Call {phone} for free guidance.`,
                  },
                ])
              }
              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
            >
              + Add FAQ
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCfg((prev) => ({ ...prev, faq_mode: 'per_category' }))}
            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer border ${
              cfg.faq_mode === 'per_category'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Different FAQs per Category
          </button>
          <button
            type="button"
            onClick={() => setCfg((prev) => ({ ...prev, faq_mode: 'shared' }))}
            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer border ${
              cfg.faq_mode === 'shared'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Use One Shared FAQ Set for ALL Listing &amp; Category Pages
          </button>
        </div>

        {activeFaqList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-4 text-center text-slate-500">
            No custom FAQs saved yet for this mode (currently using built-in 16-FAQ AEO template). Click <strong>Load Default FAQs</strong> or <strong>+ Add FAQ</strong>.
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeFaqList.map((fq, fIdx) => (
              <div key={fIdx} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-700">FAQ #{fIdx + 1}</span>
                  <button
                    type="button"
                    onClick={() => setActiveFaqList(activeFaqList.filter((_, i) => i !== fIdx))}
                    className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
                <input
                  value={fq.question}
                  onChange={(e) => {
                    const next = [...activeFaqList];
                    next[fIdx] = { ...next[fIdx], question: e.target.value };
                    setActiveFaqList(next);
                  }}
                  placeholder="Question (supports {location}, {count}, {phone})"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-900"
                />
                <textarea
                  value={fq.answer}
                  onChange={(e) => {
                    const next = [...activeFaqList];
                    next[fIdx] = { ...next[fIdx], answer: e.target.value };
                    setActiveFaqList(next);
                  }}
                  rows={2}
                  placeholder="Answer (supports {location}, {count}, {phone})"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3 Single Shared FAQs Across ALL Listing Pages */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              3 Shared Single FAQs (Applied Across ALL Listing Pages)
            </h4>
            <p className="text-[11px] text-slate-600">
              These shared FAQs appear on every Boarding, Engineering, Management &amp; All listing page alongside the 16+ category FAQs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer mr-2">
              <input
                type="checkbox"
                checked={cfg.include_shared_faqs}
                onChange={(e) => setCfg((prev) => ({ ...prev, include_shared_faqs: e.target.checked }))}
              />
              <span>Show on ALL Listing Pages</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setCfg((prev) => ({
                  ...prev,
                  global_shared_faqs: getSharedUniversalFaqs('{location}', 0, prev.contact_phone || undefined),
                }));
                setMsg('Loaded 3 Shared Universal FAQs. Click Save Guide Settings to publish across all listing pages.');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
            >
              Load Default 3 Shared FAQs
            </button>
            <button
              type="button"
              onClick={() =>
                setCfg((prev) => ({
                  ...prev,
                  global_shared_faqs: [
                    ...prev.global_shared_faqs,
                    { question: 'Shared Question for {location}', answer: 'Shared Answer for {location}. Call {phone}.' },
                  ],
                }))
              }
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              + Add Shared FAQ
            </button>
          </div>
        </div>

        {cfg.global_shared_faqs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-3 text-center text-slate-500">
            Using the built-in 3 Shared Universal FAQs across all listing pages. Click <strong>Load Default 3 Shared FAQs</strong> to customize them.
          </div>
        ) : (
          <div className="space-y-2">
            {cfg.global_shared_faqs.map((sf, sIdx) => (
              <div key={sIdx} className="rounded-xl border border-indigo-200 bg-white p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-800">Shared FAQ #{sIdx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setCfg((prev) => ({
                        ...prev,
                        global_shared_faqs: prev.global_shared_faqs.filter((_, i) => i !== sIdx),
                      }))
                    }
                    className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
                <input
                  value={sf.question}
                  onChange={(e) => {
                    const next = [...cfg.global_shared_faqs];
                    next[sIdx] = { ...next[sIdx], question: e.target.value };
                    setCfg((prev) => ({ ...prev, global_shared_faqs: next }));
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-900"
                />
                <textarea
                  value={sf.answer}
                  onChange={(e) => {
                    const next = [...cfg.global_shared_faqs];
                    next[sIdx] = { ...next[sIdx], answer: e.target.value };
                    setCfg((prev) => ({ ...prev, global_shared_faqs: next }));
                  }}
                  rows={2}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Super Admin Change History for FAQs & Listing Guide */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-slate-900 text-sm">FAQ &amp; Listing Guide Change History</h4>
          <button
            type="button"
            onClick={loadHistory}
            className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer"
          >
            Refresh History
          </button>
        </div>
        {historyRows.length === 0 ? (
          <p className="text-slate-500 m-0">No saved revisions logged yet. Every Save creates an auditable snapshot here.</p>
        ) : (
          <div className="divide-y divide-slate-200 bg-white rounded-xl border border-slate-200">
            {historyRows.map((h) => (
              <div key={h.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-800">{h.entity_label || 'Listing Guide & FAQs Update'}</span>
                  <span className="text-slate-500 ml-2">
                    by {h.actor_email || 'Super Admin'} · {h.created_at ? new Date(h.created_at).toLocaleString() : ''}
                  </span>
                </div>
                {h.reverted ? (
                  <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Reverted</span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api.post(`/auth/change-history/${h.id}/revert/`);
                        setMsg('Reverted Listing Guide & FAQs to selected snapshot!');
                        const res = await api.get('/sections/listing-guide-config/');
                        const d = res.data || {};
                        setCfg((prev) => ({ ...prev, ...d }));
                        loadHistory();
                      } catch {
                        setMsg('Could not revert this snapshot.');
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-slate-900 text-white font-semibold cursor-pointer hover:bg-blue-700"
                  >
                    Revert
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
