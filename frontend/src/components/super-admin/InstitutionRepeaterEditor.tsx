'use client';
import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ImageUploadField } from '../ImageUploadField';

interface FieldSpec {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'textarea' | 'select' | 'image';
  options?: string[];
  placeholder?: string;
}

const ChildRepeater: React.FC<{
  title: string;
  endpoint: string;
  fkField: 'college' | 'school';
  parentId: number;
  rows: any[];
  fields: FieldSpec[];
  onRefresh: () => Promise<void>;
}> = ({ title, endpoint, fkField, parentId, rows, fields, onRefresh }) => {
  const emptyDraft = fields.reduce((acc, f) => ({ ...acc, [f.key]: '' }), {} as Record<string, any>);
  const [draft, setDraft] = useState<Record<string, any>>(emptyDraft);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const startEdit = (row: any) => {
    const next: Record<string, any> = {};
    for (const f of fields) {
      const val = row[f.key];
      if (Array.isArray(val)) {
        next[f.key] = val.join(', ');
      } else {
        next[f.key] = val ?? '';
      }
    }
    setDraft(next);
    setEditingId(row.id);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(emptyDraft);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = { [fkField]: parentId };
      for (const f of fields) {
        const val = draft[f.key];
        if (val !== '' && val !== undefined && val !== null) {
          if (f.key === 'exams_accepted') {
            payload[f.key] = String(val).split(',').map((s) => s.trim()).filter(Boolean);
          } else {
            payload[f.key] = f.type === 'number' ? Number(val) : val;
          }
        }
      }
      if (editingId !== null) {
        await api.patch(`${endpoint}${editingId}/`, payload);
        setEditingId(null);
      } else {
        await api.post(endpoint, payload);
      }
      setDraft(emptyDraft);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.delete(`${endpoint}${id}/`);
    if (editingId === id) cancelEdit();
    await onRefresh();
  };

  return (
    <div className="bg-white shadow-sm border border-blue-100 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-blue-700">
          {title} ({rows.length})
        </h4>
        {editingId !== null && (
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-medium">
            Editing Row #{editingId}
          </span>
        )}
      </div>

      {rows.length > 0 && (
        <div className="overflow-x-auto max-h-64 overflow-y-auto border border-slate-100 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-blue-100">
              <tr>
                {fields.slice(0, 6).map((f) => (
                  <th key={f.key} className="py-2 px-2.5 whitespace-nowrap">{f.label}</th>
                ))}
                <th className="py-2 px-2.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((r) => (
                <tr key={r.id} className={editingId === r.id ? 'bg-blue-50/70' : 'hover:bg-slate-50/70'}>
                  {fields.slice(0, 6).map((f) => (
                    <td key={f.key} className="py-1.5 px-2.5 text-slate-900 max-w-[200px] truncate">
                      {Array.isArray(r[f.key]) ? r[f.key].join(', ') : String(r[f.key] ?? '—')}
                    </td>
                  ))}
                  <td className="py-1.5 px-2.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => startEdit(r)}
                      className="text-blue-600 hover:underline font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="text-red-600 hover:underline font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-3 border-t border-slate-200">
        {fields.map((f) => (
          <div key={f.key} className={f.type === 'textarea' || f.type === 'image' ? 'md:col-span-2' : ''}>
            {f.type !== 'image' && (
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">{f.label}</label>
            )}
            {f.type === 'image' ? (
              <ImageUploadField
                label={f.label}
                value={draft[f.key] || ''}
                onChange={(val) => setDraft({ ...draft, [f.key]: val })}
                placeholder={f.placeholder || f.label}
              />
            ) : f.type === 'select' ? (
              <select
                value={draft[f.key]}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="">Select {f.label}...</option>
                {(f.options || []).map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea
                placeholder={f.placeholder || f.label}
                value={draft[f.key]}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 h-16"
              />
            ) : (
              <input
                type={f.type || 'text'}
                placeholder={f.placeholder || f.label}
                value={draft[f.key]}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
              />
            )}
          </div>
        ))}
        <div className="md:col-span-4 flex items-center gap-2 pt-1">
          <button type="submit" disabled={saving} className="btn text-xs py-1.5 px-3 w-fit">
            {saving ? 'Saving...' : editingId !== null ? 'Save Changes' : '+ Add Row'}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={cancelEdit}
              className="px-3 py-1.5 rounded-lg text-xs border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export const InstitutionRepeaterEditor: React.FC<{
  kind: 'college' | 'boarding_school';
  item: any;
  initialTab?: string;
  onChange: (updated: any) => void;
  onRefresh: () => Promise<void>;
  onSaveBasic: (e: React.FormEvent) => Promise<void>;
  onClearWarnings?: (markVerified: boolean) => Promise<void>;
  onClose: () => void;
}> = ({ kind, item, initialTab, onChange, onRefresh, onSaveBasic, onClearWarnings, onClose }) => {
  const [tab, setTab] = useState<string>(initialTab || 'basic');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [item?.id, initialTab]);

  const detectWarningTargetTab = (w: any): string => {
    const txt = (typeof w === 'string' ? w : JSON.stringify(w)).toLowerCase();
    if (/fee|tuition|hostel|mess|deposit/.test(txt)) return 'fees';
    if (/course|degree|seat|intake|eligib/.test(txt)) return 'courses';
    if (/placement|package|lpa|recruiter/.test(txt)) return 'placements';
    if (/cutoff|rank|percentile/.test(txt)) return 'cutoffs';
    if (/exam|date|admission|schedule/.test(txt)) return 'exams-dates';
    if (/ranking|scholarship|faq/.test(txt)) return 'rankings';
    if (/image|logo|cover|media|facility|contact|phone|email/.test(txt)) return 'campus';
    if (/name|city|state|address|slug|website|description|location/.test(txt)) return 'basic';
    return 'seo';
  };

  const extractDegreeKey = (rawLabel: string) => {
    const s = String(rawLabel || '').trim();
    if (!s) return 'Other Programmes';
    const upper = s.toUpperCase();
    if (/^B\.?\s*TECH\b|^BACHELOR OF TECHNOLOGY/.test(upper)) return 'B.Tech';
    if (/^M\.?\s*TECH\b|^MASTER OF TECHNOLOGY/.test(upper)) return 'M.Tech';
    if (/^BBA\b/.test(upper)) return 'BBA';
    if (/^MBA\b|^PGDM\b/.test(upper)) return 'MBA / PGDM';
    if (/^PGPBA\b/.test(upper)) return 'PGPBA';
    if (/^PGPEM\b/.test(upper)) return 'PGPEM';
    if (/^PGPEX\b/.test(upper)) return 'PGPEX';
    if (/^EPGP\b/.test(upper)) return 'EPGP';
    if (/^PGP\b/.test(upper)) return 'PGP';
    if (/^PH\.?\s*D\b|^DOCTOR OF PHILOSOPHY/.test(upper)) return 'Ph.D';
    return s.split(/[(:–-]/)[0].trim() || s;
  };

  const inr = (v: any) => (v !== null && v !== undefined && v !== '' ? `₹${Number(v).toLocaleString('en-IN')}` : '—');

  const collegeTabs = [
    ['basic', '1. Basic & Location'],
    ['highlights', '2. Highlights'],
    ['courses', '3. Courses'],
    ['fees', '4. Fees'],
    ['exams-dates', '5. Exams & Dates'],
    ['cutoffs', '6. Cutoffs'],
    ['placements', '7. Placements & Recruiters'],
    ['rankings', '8. Rankings, Scholarships & FAQs'],
    ['campus', '9. Facilities, Contacts & Media'],
    ['seo', '10. Workflow & SEO'],
    ['show-data', 'Show Data (Tables)'],
  ];

  const schoolTabs = [
    ['basic', '1. Basic & Curriculum'],
    ['fees', '2. Fees'],
    ['campus', '3. Facilities & Contacts'],
    ['rankings', '4. Socials, FAQs & Images'],
    ['seo', '5. Workflow & SEO'],
    ['show-data', 'Show Data (Tables)'],
  ];

  const tabs = kind === 'college' ? collegeTabs : schoolTabs;
  const previewUrl = `/${kind === 'college' ? 'college' : 'boarding-school'}/${item.slug}`;

  return (
    <div className="bg-white border border-blue-300 rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <span className="text-xs text-blue-600 uppercase">
            {kind === 'college' ? 'College 10-Tab Editor' : 'Boarding School Editor'}
          </span>
          <h3 className="text-xl font-semibold text-slate-900">{item.name}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab(tab === 'show-data' ? 'fees' : 'show-data')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
              tab === 'show-data'
                ? 'bg-blue-700 border-blue-700 text-white'
                : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
            }`}
          >
            {tab === 'show-data' ? 'Back to Editor' : 'Show Data (Tables)'}
          </button>
          <a href={previewUrl} target="_blank" rel="noreferrer" className="btn o text-xs py-1.5 px-3">
            Preview Public Profile ↗
          </a>
          <button
            type="button"
            onClick={async () => {
              await api.patch(`/${kind === 'college' ? 'colleges' : 'boarding-schools'}/${item.id}/`, { status: 'archived' });
              await onRefresh();
            }}
            className="px-3 py-1.5 rounded-lg text-xs bg-amber-50 border border-amber-200 text-amber-700"
          >
            Archive
          </button>
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs bg-red-50 border border-red-200 text-red-700">
            Close
          </button>
        </div>
      </div>

      {kind === 'college' && Array.isArray(item.data_warnings) && item.data_warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-amber-900 uppercase tracking-wider">
              ⚠ Flagged Data Warnings ({item.data_warnings.length})
            </div>
            {onClearWarnings && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onClearWarnings(true)}
                  className="px-3 py-1 rounded-md bg-[#0f1e3d] text-white text-[11px] font-semibold hover:bg-[#1a3366]"
                >
                  Accept &amp; Mark Verified
                </button>
                <button
                  type="button"
                  onClick={() => onClearWarnings(false)}
                  className="px-3 py-1 rounded-md bg-white border border-amber-400 text-amber-900 text-[11px] font-semibold hover:bg-amber-100"
                >
                  Clear Warnings
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {item.data_warnings.map((w: any, idx: number) => {
              const targetTab = detectWarningTargetTab(w);
              const label = tabs.find((t) => t[0] === targetTab)?.[1] || targetTab;
              return (
                <div key={idx} className="flex items-center gap-2 bg-white border border-amber-200 rounded-lg px-3 py-1.5 text-xs text-amber-950">
                  <span>{typeof w === 'string' ? w : JSON.stringify(w)}</span>
                  <button
                    type="button"
                    onClick={() => setTab(targetTab)}
                    className="text-[11px] font-semibold text-blue-700 hover:underline whitespace-nowrap"
                  >
                    Go to {label} →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <nav className="flex flex-nowrap items-center gap-4 overflow-x-auto border-b border-slate-200 px-1" aria-label="Editor Tabs">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`py-2.5 text-xs whitespace-nowrap border-b-2 transition cursor-pointer shrink-0 ${
              tab === id
                ? 'border-[#0f1e3d] text-[#0f1e3d] font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 font-medium'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'basic' && (
        <form onSubmit={onSaveBasic} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {kind === 'college' ? (
            <div className="md:col-span-3 flex flex-wrap items-center gap-4 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm">
              <span className="text-xs text-blue-600 font-semibold uppercase">Sections *:</span>
              {['engineering', 'management'].map((sec) => {
                const checked = (item.sections || []).includes(sec);
                return (
                  <label key={sec} className="flex items-center gap-1.5 capitalize cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const prev = Array.isArray(item.sections) ? item.sections : [];
                        const next = e.target.checked ? [...new Set([...prev, sec])] : prev.filter((x: string) => x !== sec);
                        onChange({ ...item, sections: next });
                      }}
                    />
                    {sec}
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="md:col-span-3 flex flex-wrap items-center gap-4 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm">
              <span className="text-xs text-blue-600 font-semibold uppercase">Boards:</span>
              {['CBSE', 'ICSE', 'ISC', 'IB', 'IGCSE', 'State Board'].map((brd) => {
                const checked = (item.boards || []).includes(brd);
                return (
                  <label key={brd} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const prev = Array.isArray(item.boards) ? item.boards : [];
                        const next = e.target.checked ? [...new Set([...prev, brd])] : prev.filter((x: string) => x !== brd);
                        onChange({ ...item, boards: next });
                      }}
                    />
                    {brd}
                  </label>
                );
              })}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Official Name * <span className="font-normal text-slate-400">(Profile Hero &amp; Cards)</span></label>
            <input value={item.name || ''} onChange={(e) => onChange({ ...item, name: e.target.value })} placeholder="Official Name *" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Popular / Short Name <span className="font-normal text-slate-400">(Section Headings)</span></label>
            <input value={item.popular_name || ''} onChange={(e) => onChange({ ...item, popular_name: e.target.value })} placeholder="e.g. IIIT Delhi" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">URL Slug * <span className="font-normal text-slate-400">(/college/slug)</span></label>
            <input value={item.slug || ''} onChange={(e) => onChange({ ...item, slug: e.target.value })} placeholder="URL Slug *" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Country</label>
            <input value={item.country || 'India'} onChange={(e) => onChange({ ...item, country: e.target.value })} placeholder="Country *" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">State * <span className="font-normal text-slate-400">(Hero &amp; Quick Facts)</span></label>
            <input value={item.state || ''} onChange={(e) => onChange({ ...item, state: e.target.value })} placeholder="State *" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">City * <span className="font-normal text-slate-400">(Hero &amp; Search Filters)</span></label>
            <input value={item.city || ''} onChange={(e) => onChange({ ...item, city: e.target.value })} placeholder="City *" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Locality</label>
            <input value={item.locality || ''} onChange={(e) => onChange({ ...item, locality: e.target.value })} placeholder="Locality" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Pincode</label>
            <input value={item.pincode || ''} onChange={(e) => onChange({ ...item, pincode: e.target.value })} placeholder="Pincode (6 digits)" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Official Website <span className="font-normal text-slate-400">(Campus &amp; Contact)</span></label>
            <input value={item.website || ''} onChange={(e) => onChange({ ...item, website: e.target.value })} placeholder="https://..." className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Street Address <span className="font-normal text-slate-400">(Campus &amp; Contact Tab)</span></label>
            <input value={item.address || ''} onChange={(e) => onChange({ ...item, address: e.target.value })} placeholder="Full Street Address" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Primary Phone <span className="font-normal text-slate-400">(Campus &amp; Contact)</span></label>
            <input value={item.phone || ''} onChange={(e) => onChange({ ...item, phone: e.target.value })} placeholder="Phone" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Primary Email <span className="font-normal text-slate-400">(Campus &amp; Contact)</span></label>
            <input value={item.email || ''} onChange={(e) => onChange({ ...item, email: e.target.value })} placeholder="Email" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Ownership <span className="font-normal text-slate-400">(Hero Badge &amp; Quick Facts)</span></label>
            <input value={item.ownership || ''} onChange={(e) => onChange({ ...item, ownership: e.target.value })} placeholder="Government / Private" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Established Year <span className="font-normal text-slate-400">(Hero &amp; Quick Facts)</span></label>
            <input value={item.established_year || ''} onChange={(e) => onChange({ ...item, established_year: e.target.value })} placeholder="e.g. 2008" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          {kind === 'college' ? (
            <>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Institution Type <span className="font-normal text-slate-400">(Hero Eyebrow)</span></label>
                <input value={item.institution_type || ''} onChange={(e) => onChange({ ...item, institution_type: e.target.value })} placeholder="Autonomous / University" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Affiliation / University</label>
                <input value={item.affiliation || ''} onChange={(e) => onChange({ ...item, affiliation: e.target.value })} placeholder="e.g. AICTE / State Univ" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Streams <span className="font-normal text-slate-400">(Engineering, Management)</span></label>
                <input
                  value={Array.isArray(item.streams) ? item.streams.join(', ') : item.streams || ''}
                  onChange={(e) => onChange({ ...item, streams: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                  placeholder="Engineering, Management"
                  className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Accreditation <span className="font-normal text-slate-400">(Hero Eyebrow &amp; Badges)</span></label>
                <input
                  value={Array.isArray(item.accreditation) ? item.accreditation.join(', ') : item.accreditation || ''}
                  onChange={(e) => onChange({ ...item, accreditation: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                  placeholder="NAAC A+, NBA, AICTE"
                  className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Specialties / Branches <span className="font-normal text-slate-400">(Overview &amp; Courses Fallback)</span></label>
                <input
                  value={Array.isArray(item.specialties) ? item.specialties.join(', ') : item.specialties || ''}
                  onChange={(e) => onChange({ ...item, specialties: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                  placeholder="CSE, AI & ML, ECE, Finance"
                  className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Boarding Type</label>
                <input value={item.boarding_type || ''} onChange={(e) => onChange({ ...item, boarding_type: e.target.value })} placeholder="Full Boarding" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Gender Type</label>
                <input value={item.gender_type || ''} onChange={(e) => onChange({ ...item, gender_type: e.target.value })} placeholder="Co-ed / Boys / Girls" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Grades Offered</label>
                <input value={item.grades_offered || ''} onChange={(e) => onChange({ ...item, grades_offered: e.target.value })} placeholder="Class IV to XII" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Medium of Instruction</label>
                <input value={item.medium_of_instruction || 'English'} onChange={(e) => onChange({ ...item, medium_of_instruction: e.target.value })} placeholder="English" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Annual Fee Min (INR)</label>
                <input value={item.annual_fee_min_inr || ''} onChange={(e) => onChange({ ...item, annual_fee_min_inr: e.target.value })} placeholder="e.g. 250000" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Annual Fee Max (INR)</label>
                <input value={item.annual_fee_max_inr || ''} onChange={(e) => onChange({ ...item, annual_fee_max_inr: e.target.value })} placeholder="e.g. 450000" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </>
          )}
          <div className="md:col-span-1">
            <ImageUploadField
              label="Institution Logo (JPG/PNG/WebP)"
              value={item.logo_url || ''}
              onChange={(val) => onChange({ ...item, logo_url: val })}
              placeholder="Logo URL or upload image"
            />
          </div>
          <div className="md:col-span-2">
            <ImageUploadField
              label="Cover / Banner Image (JPG/PNG/WebP)"
              value={item.cover_image_url || ''}
              onChange={(val) => onChange({ ...item, cover_image_url: val })}
              placeholder="Cover Image URL or upload image"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Overview Description *</label>
            <textarea value={item.description || ''} onChange={(e) => onChange({ ...item, description: e.target.value })} placeholder="Overview Description *" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm h-20" />
          </div>
          {kind === 'college' && (
            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Campus &amp; Environment Description</label>
              <textarea value={item.campus_description || ''} onChange={(e) => onChange({ ...item, campus_description: e.target.value })} placeholder="Campus Description" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm h-16" />
            </div>
          )}
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="btn">Save Basic Info</button>
          </div>
        </form>
      )}

      {tab === 'highlights' && kind === 'college' && (
        <ChildRepeater
          title="College Highlights"
          endpoint="/highlights/"
          fkField="college"
          parentId={item.id}
          rows={item.highlights || []}
          onRefresh={onRefresh}
          fields={[
            { key: 'label', label: 'Label (e.g. campus_size)' },
            { key: 'value', label: 'Value (e.g. 295 Acres)' },
          ]}
        />
      )}

      {tab === 'courses' && kind === 'college' && (
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Public Courses Section Heading (Optional Override)</label>
              <input
                value={item.section_headings?.courses || ''}
                onChange={(e) => onChange({ ...item, section_headings: { ...(item.section_headings || {}), courses: e.target.value } })}
                placeholder={`${item.popular_name || item.name} Courses & Eligibility`}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
              />
            </div>
            <button type="button" onClick={onSaveBasic as any} className="btn text-xs py-1.5 px-3">Save Heading</button>
          </div>
          <ChildRepeater
            title="Courses & Eligibility"
            endpoint="/courses/"
            fkField="college"
            parentId={item.id}
            rows={item.courses || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'degree', label: 'Degree (B.Tech, MBA)' },
              { key: 'specialization', label: 'Specialization' },
              { key: 'display_name', label: 'Display Name' },
              { key: 'level', label: 'Level', type: 'select', options: ['UG', 'PG', 'PG Diploma', 'Integrated', 'Doctorate'] },
              { key: 'stream', label: 'Stream', type: 'select', options: ['Engineering', 'Management'] },
              { key: 'duration', label: 'Duration (e.g. 4 Years)' },
              { key: 'seats', label: 'Seats / Intake', type: 'number' },
              { key: 'exams_accepted', label: 'Exams Accepted (JEE Main, CAT)' },
              { key: 'fee_min_inr', label: 'Fee Min (INR)', type: 'number' },
              { key: 'fee_max_inr', label: 'Fee Max (INR)', type: 'number' },
              { key: 'fee_period', label: 'Fee Period', type: 'select', options: ['per_year', 'total', 'per_semester'] },
              { key: 'fee_raw_text', label: 'Tuition Fee Text (e.g. ₹1.31L/yr)' },
              { key: 'eligibility', label: 'Eligibility Criteria', type: 'textarea' },
            ]}
          />
          {(item.courses || []).length > 0 && (
            <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-blue-900">
                Public Profile Preview — {item.section_headings?.courses || `${item.popular_name || item.name} Courses & Eligibility`} ({(item.courses || []).length})
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#0b1f44] text-white">
                    <tr>
                      <th className="py-2 px-3">PROGRAMME / SPECIALIZATION</th>
                      <th className="py-2 px-3">LEVEL</th>
                      <th className="py-2 px-3">DURATION</th>
                      <th className="py-2 px-3">INTAKE</th>
                      <th className="py-2 px-3">EXAMS ACCEPTED</th>
                      <th className="py-2 px-3 text-right">TUITION FEE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(item.courses || []).slice(0, 8).map((c: any) => (
                      <tr key={c.id}>
                        <td className="py-2 px-3 font-medium text-slate-900">{c.display_name || [c.degree, c.specialization].filter(Boolean).join(' in ')}</td>
                        <td className="py-2 px-3 text-slate-600">{c.level || '—'}</td>
                        <td className="py-2 px-3 text-slate-600">{c.duration || '—'}</td>
                        <td className="py-2 px-3 text-slate-600">{c.seats || '—'}</td>
                        <td className="py-2 px-3 text-slate-600">{Array.isArray(c.exams_accepted) ? c.exams_accepted.join(', ') : c.exams_accepted || '—'}</td>
                        <td className="py-2 px-3 text-right font-semibold text-teal-700">{c.fee_raw_text || (c.fee_min_inr ? `${inr(c.fee_min_inr)}` : 'On request')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'fees' && (
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Public Fees Section Heading (Optional Override)</label>
              <input
                value={item.section_headings?.fees || ''}
                onChange={(e) => onChange({ ...item, section_headings: { ...(item.section_headings || {}), fees: e.target.value } })}
                placeholder="Fee Structure & Breakdown"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
              />
            </div>
            <button type="button" onClick={onSaveBasic as any} className="btn text-xs py-1.5 px-3">Save Heading &amp; Breakdown</button>
          </div>

          <ChildRepeater
            title={kind === 'college' ? 'Complete Fee Structure' : 'Boarding School Fee Structure'}
            endpoint={kind === 'college' ? '/fees/' : '/boarding-school-fees/'}
            fkField={kind === 'college' ? 'college' : 'school'}
            parentId={item.id}
            rows={item.fees || []}
            onRefresh={onRefresh}
            fields={
              kind === 'college'
                ? [
                    { key: 'fee_type', label: 'Fee Type', type: 'select', options: ['tuition', 'hostel', 'mess', 'security_deposit', 'application', 'exam', 'registration', 'other'] },
                    { key: 'label', label: 'Label (e.g. B.Tech)' },
                    { key: 'category', label: 'Category (All, General)' },
                    { key: 'period', label: 'Period', type: 'select', options: ['per_year', 'total', 'per_semester', 'one_time', 'per_year_and_total'] },
                    { key: 'duration_years', label: 'Duration (Years)', type: 'number' },
                    { key: 'amount_min_inr', label: 'Amount Min (INR)', type: 'number' },
                    { key: 'amount_max_inr', label: 'Amount Max (INR)', type: 'number' },
                    { key: 'annual_fee_min_inr', label: 'Annual Fee Min (INR)', type: 'number' },
                    { key: 'annual_fee_max_inr', label: 'Annual Fee Max (INR)', type: 'number' },
                    { key: 'total_fee_min_inr', label: 'Total Fee Min (INR)', type: 'number' },
                    { key: 'total_fee_max_inr', label: 'Total Fee Max (INR)', type: 'number' },
                    { key: 'raw_text', label: 'Raw Fee Text' },
                  ]
                : [
                    { key: 'fee_type', label: 'Fee Type', type: 'select', options: ['tuition', 'boarding', 'admission', 'caution_deposit'] },
                    { key: 'grade_group', label: 'Grade Group (Primary, Middle, Senior)' },
                    { key: 'boarding_type', label: 'Boarding Type' },
                    { key: 'period', label: 'Period', type: 'select', options: ['per_year', 'one_time'] },
                    { key: 'amount_min_inr', label: 'Amount Min (INR)', type: 'number' },
                    { key: 'amount_max_inr', label: 'Amount Max (INR)', type: 'number' },
                    { key: 'raw_text', label: 'Raw Fee Text' },
                  ]
            }
          />

          {kind === 'college' && (() => {
            const ov = item.fee_breakdown_override || {};
            const recurring: any[] = Array.isArray(ov.recurring) ? ov.recurring : [];
            const oneTime: any[] = Array.isArray(ov.one_time) ? ov.one_time : [];
            const yearlyTotals: any[] = Array.isArray(ov.yearly_totals) ? ov.yearly_totals : [];
            const updateOv = (patch: Record<string, any>) =>
              onChange({ ...item, fee_breakdown_override: { ...ov, ...patch } });
            const autoCalculate = () => {
              const tuitionRow = (item.fees || []).find((f: any) => f.fee_type === 'tuition') || (item.fees || [])[0];
              const yrs = Number(tuitionRow?.duration_years || 4) || 4;
              const rec = (item.fees || [])
                .filter((f: any) => f.period !== 'one_time')
                .map((f: any) => {
                  const ann = Number(f.annual_fee_min_inr || f.amount_min_inr || 0);
                  const d = Number(f.duration_years || yrs) || yrs;
                  return { component: f.label || f.fee_type, annual_amount: ann, years: d, total_amount: ann * d };
                });
              const ot = (item.fees || [])
                .filter((f: any) => f.period === 'one_time' || f.fee_type === 'security_deposit' || f.fee_type === 'registration')
                .map((f: any) => ({ component: f.label || f.fee_type, amount: Number(f.amount_min_inr || 0) }));
              const annSum = rec.reduce((s: number, r: any) => s + Number(r.annual_amount || 0), 0);
              const otSum = ot.reduce((s: number, r: any) => s + Number(r.amount || 0), 0);
              const yt = Array.from({ length: yrs }, (_, i) => ({
                year_label: `Year ${i + 1}`,
                amount: annSum + (i === 0 ? otSum : 0),
              }));
              updateOv({ course_label: tuitionRow?.label || 'B.Tech', recurring: rec, one_time: ot, yearly_totals: yt });
            };
            const recTotal = recurring.reduce((s, r) => s + Number(r.total_amount || 0), 0);
            const otTotal = oneTime.reduce((s, r) => s + Number(r.amount || 0), 0);
            const grandTotal = yearlyTotals.length > 0 ? yearlyTotals.reduce((s, r) => s + Number(r.amount || 0), 0) : recTotal + otTotal;

            return (
              <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Detailed Fee Breakdown (A. Recurring, B. One-Time, C. Year-by-Year)</h4>
                    <p className="text-[11px] text-slate-500">Leave empty to hide on public profile, or click Auto-Calculate / add rows manually and click Save Heading &amp; Breakdown.</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={autoCalculate} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100">
                      Auto-Calculate from Fees
                    </button>
                    <button type="button" onClick={onSaveBasic as any} className="btn text-xs py-1.5 px-3">Save Breakdown</button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Programme Label (e.g. B.Tech, MBA)</label>
                  <input
                    value={ov.course_label || ''}
                    onChange={(e) => updateOv({ course_label: e.target.value })}
                    placeholder="e.g. B.Tech"
                    className="w-full md:w-64 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>

                {/* A. Recurring Annual Fees */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">A. Recurring Annual Fees</span>
                    <button
                      type="button"
                      onClick={() => updateOv({ recurring: [...recurring, { component: '', annual_amount: 0, years: 4, total_amount: 0 }] })}
                      className="text-xs text-blue-600 font-semibold hover:underline"
                    >
                      + Add Recurring Component
                    </button>
                  </div>
                  {recurring.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end bg-slate-50 p-2 rounded-lg">
                      <div className="md:col-span-2">
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Component</label>
                        <input value={row.component || ''} onChange={(e) => { const n = [...recurring]; n[idx] = { ...row, component: e.target.value }; updateOv({ recurring: n }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Annual Amount (INR)</label>
                        <input type="number" value={row.annual_amount ?? 0} onChange={(e) => { const ann = Number(e.target.value); const yrs = Number(row.years || 1); const n = [...recurring]; n[idx] = { ...row, annual_amount: ann, total_amount: ann * yrs }; updateOv({ recurring: n }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Years</label>
                        <input type="number" value={row.years ?? 4} onChange={(e) => { const yrs = Number(e.target.value); const ann = Number(row.annual_amount || 0); const n = [...recurring]; n[idx] = { ...row, years: yrs, total_amount: ann * yrs }; updateOv({ recurring: n }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs" />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Total (INR)</label>
                          <input type="number" value={row.total_amount ?? 0} onChange={(e) => { const n = [...recurring]; n[idx] = { ...row, total_amount: Number(e.target.value) }; updateOv({ recurring: n }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs" />
                        </div>
                        <button type="button" onClick={() => updateOv({ recurring: recurring.filter((_, i) => i !== idx) })} className="text-xs text-red-600 pb-1">✕</button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* B. One-Time Charges */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">B. One-Time Charges (Paid Once at Admission Only)</span>
                    <button
                      type="button"
                      onClick={() => updateOv({ one_time: [...oneTime, { component: '', amount: 0 }] })}
                      className="text-xs text-blue-600 font-semibold hover:underline"
                    >
                      + Add One-Time Charge
                    </button>
                  </div>
                  {oneTime.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end bg-slate-50 p-2 rounded-lg">
                      <div className="md:col-span-2">
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Component</label>
                        <input value={row.component || ''} onChange={(e) => { const n = [...oneTime]; n[idx] = { ...row, component: e.target.value }; updateOv({ one_time: n }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs" />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Amount (INR)</label>
                          <input type="number" value={row.amount ?? 0} onChange={(e) => { const n = [...oneTime]; n[idx] = { ...row, amount: Number(e.target.value) }; updateOv({ one_time: n }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs" />
                        </div>
                        <button type="button" onClick={() => updateOv({ one_time: oneTime.filter((_, i) => i !== idx) })} className="text-xs text-red-600 pb-1">✕</button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* C. Year-by-Year Payment & Total */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">C. Year-by-Year Payment &amp; Total ({ov.course_label || 'Programme'})</span>
                    <button
                      type="button"
                      onClick={() => updateOv({ yearly_totals: [...yearlyTotals, { year_label: `Year ${yearlyTotals.length + 1}`, amount: 0 }] })}
                      className="text-xs text-blue-600 font-semibold hover:underline"
                    >
                      + Add Year Row
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    {yearlyTotals.map((row, idx) => (
                      <div key={idx} className="bg-slate-50 p-2 rounded-lg space-y-1">
                        <div className="flex justify-between items-center">
                          <input value={row.year_label || ''} onChange={(e) => { const n = [...yearlyTotals]; n[idx] = { ...row, year_label: e.target.value }; updateOv({ yearly_totals: n }); }} className="w-24 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-semibold" />
                          <button type="button" onClick={() => updateOv({ yearly_totals: yearlyTotals.filter((_, i) => i !== idx) })} className="text-xs text-red-600">✕</button>
                        </div>
                        <input type="number" value={row.amount ?? 0} onChange={(e) => { const n = [...yearlyTotals]; n[idx] = { ...row, amount: Number(e.target.value) }; updateOv({ yearly_totals: n }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs" />
                      </div>
                    ))}
                  </div>
                </div>

                {(recurring.length > 0 || oneTime.length > 0 || yearlyTotals.length > 0) && (
                  <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-blue-900">Live Total Preview ({ov.course_label || 'Programme'}):</span>
                    <span className="font-bold text-blue-950">Recurring: {inr(recTotal)} · One-Time: {inr(otTotal)} · Grand Total: {inr(grandTotal)}</span>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {tab === 'exams-dates' && kind === 'college' && (
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Public Admissions Section Heading (Optional Override)</label>
              <input
                value={item.section_headings?.admissions || ''}
                onChange={(e) => onChange({ ...item, section_headings: { ...(item.section_headings || {}), admissions: e.target.value } })}
                placeholder={`${item.popular_name || item.name} — Entrance Exams Accepted`}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
              />
            </div>
            <button type="button" onClick={onSaveBasic as any} className="btn text-xs py-1.5 px-3">Save Heading</button>
          </div>
          <ChildRepeater
            title="Entrance Exams Accepted"
            endpoint="/entrance-exams/"
            fkField="college"
            parentId={item.id}
            rows={item.entrance_exams || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'exam', label: 'Exam (JEE Main, CAT)' },
              { key: 'event', label: 'Event / Stage (Exam Date)' },
              { key: 'date_text', label: 'Schedule / Date Text (Jan 2026)' },
            ]}
          />
          <ChildRepeater
            title="Important Admission Dates"
            endpoint="/important-dates/"
            fkField="college"
            parentId={item.id}
            rows={item.important_dates || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'date_type', label: 'Date Type', type: 'select', options: ['admission', 'exam', 'entrance', 'other'] },
              { key: 'event', label: 'Event Name' },
              { key: 'date_text', label: 'Date Text' },
              { key: 'year', label: 'Year', type: 'number' },
              { key: 'course', label: 'Course' },
              { key: 'exam', label: 'Exam' },
              { key: 'status', label: 'Status', type: 'select', options: ['upcoming', 'ongoing', 'closed'] },
              { key: 'heading', label: 'Heading' },
            ]}
          />
          {((item.entrance_exams || []).length > 0 || (item.important_dates || []).length > 0) && (
            <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-blue-900">
                Public Profile Preview — {item.section_headings?.admissions || `${item.popular_name || item.name} — Entrance Exams & Important Dates`}
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#0b1f44] text-white">
                    <tr>
                      <th className="py-2 px-3">ENTRANCE EXAM / EVENT</th>
                      <th className="py-2 px-3">EVENT / STAGE</th>
                      <th className="py-2 px-3 text-right">SCHEDULE / DATE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(item.entrance_exams || []).slice(0, 6).map((ex: any) => (
                      <tr key={`ex-${ex.id}`}>
                        <td className="py-1.5 px-3 font-medium text-slate-900">{ex.exam}</td>
                        <td className="py-1.5 px-3 text-slate-600">{ex.event || 'Admission / Selection'}</td>
                        <td className="py-1.5 px-3 text-right font-medium text-teal-700">{ex.date_text || '—'}</td>
                      </tr>
                    ))}
                    {(item.important_dates || []).slice(0, 6).map((dt: any) => (
                      <tr key={`dt-${dt.id}`}>
                        <td className="py-1.5 px-3 font-medium text-slate-900">{dt.event}</td>
                        <td className="py-1.5 px-3 text-slate-600">{dt.course || dt.exam || dt.date_type || 'Admission'}</td>
                        <td className="py-1.5 px-3 text-right font-medium text-blue-700">{dt.date_text || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'cutoffs' && kind === 'college' && (
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Public Cutoffs Section Heading (Optional Override)</label>
              <input
                value={item.section_headings?.cutoffs || ''}
                onChange={(e) => onChange({ ...item, section_headings: { ...(item.section_headings || {}), cutoffs: e.target.value } })}
                placeholder={`${item.popular_name || item.name} Cutoffs`}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
              />
            </div>
            <button type="button" onClick={onSaveBasic as any} className="btn text-xs py-1.5 px-3">Save Heading</button>
          </div>
          <ChildRepeater
            title="Cutoffs"
            endpoint="/cutoffs/"
            fkField="college"
            parentId={item.id}
            rows={item.cutoffs || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'exam', label: 'Exam (JEE Main, KCET, CAT)' },
              { key: 'year', label: 'Year', type: 'number' },
              { key: 'round', label: 'Round (Round 1)' },
              { key: 'course', label: 'Course' },
              { key: 'quota', label: 'Quota (AI, HS, OS)' },
              { key: 'category', label: 'Category (General, OBC-NCL, SC)' },
              { key: 'gender', label: 'Gender (Gender-Neutral, Female-only)' },
              { key: 'opening_rank', label: 'Opening Rank', type: 'number' },
              { key: 'closing_rank', label: 'Closing Rank / Score', type: 'number' },
              { key: 'metric_type', label: 'Metric Type', type: 'select', options: ['rank', 'percentile', 'marks'] },
              { key: 'metric_label', label: 'Metric Label' },
              { key: 'source_table', label: 'Source Table' },
            ]}
          />
          {(item.cutoffs || []).length > 0 && (
            <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-blue-900">
                Public Profile Preview — {item.section_headings?.cutoffs || `${item.popular_name || item.name} Cutoffs`} ({(item.cutoffs || []).length})
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#0b1f44] text-white">
                    <tr>
                      <th className="py-2 px-3">EXAM</th>
                      <th className="py-2 px-3">COURSE</th>
                      <th className="py-2 px-3">YEAR / ROUND</th>
                      <th className="py-2 px-3">CATEGORY</th>
                      <th className="py-2 px-3 text-right">OPENING / CLOSING</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(item.cutoffs || []).slice(0, 8).map((cf: any) => (
                      <tr key={cf.id}>
                        <td className="py-1.5 px-3 font-medium text-slate-900">{cf.exam}</td>
                        <td className="py-1.5 px-3 text-slate-600">{cf.course || '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{[cf.year, cf.round].filter(Boolean).join(' · ') || '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{cf.category || 'General'}</td>
                        <td className="py-1.5 px-3 text-right font-semibold text-teal-700">{cf.opening_rank ?? '—'} / {cf.closing_rank ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'placements' && kind === 'college' && (
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Public Placements Section Heading (Optional Override)</label>
              <input
                value={item.section_headings?.placements || ''}
                onChange={(e) => onChange({ ...item, section_headings: { ...(item.section_headings || {}), placements: e.target.value } })}
                placeholder={`${item.popular_name || item.name} Placements & Recruiters`}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
              />
            </div>
            <button type="button" onClick={onSaveBasic as any} className="btn text-xs py-1.5 px-3">Save Heading</button>
          </div>
          <form onSubmit={onSaveBasic} className="bg-white shadow-sm border border-blue-100 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Highest Package (LPA)</label>
              <input value={item.highest_package_lpa || ''} onChange={(e) => onChange({ ...item, highest_package_lpa: e.target.value })} placeholder="Highest Package (LPA)" className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Average Package (LPA)</label>
              <input value={item.average_package_lpa || ''} onChange={(e) => onChange({ ...item, average_package_lpa: e.target.value })} placeholder="Average Package (LPA)" className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Median Package (LPA)</label>
              <input value={item.median_package_lpa || ''} onChange={(e) => onChange({ ...item, median_package_lpa: e.target.value })} placeholder="Median Package (LPA)" className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Placement %</label>
              <input value={item.placement_percent || ''} onChange={(e) => onChange({ ...item, placement_percent: e.target.value })} placeholder="Placement %" className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="md:col-span-4 flex justify-end">
              <button type="submit" className="btn text-xs">Save KPI Summary</button>
            </div>
          </form>
          <ChildRepeater
            title="Year & Course-wise Placements"
            endpoint="/placements/"
            fkField="college"
            parentId={item.id}
            rows={item.placements || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'year', label: 'Year (2025)' },
              { key: 'course', label: 'Course (Overall)' },
              { key: 'highest_package_lpa', label: 'Highest LPA', type: 'number' },
              { key: 'average_package_lpa', label: 'Average LPA', type: 'number' },
              { key: 'median_package_lpa', label: 'Median LPA', type: 'number' },
              { key: 'placement_percent', label: 'Placed %', type: 'number' },
              { key: 'students_placed', label: 'Students Placed', type: 'number' },
              { key: 'recruiters_count', label: 'Recruiters Count', type: 'number' },
            ]}
          />
          <ChildRepeater
            title="Top Recruiters"
            endpoint="/recruiters/"
            fkField="college"
            parentId={item.id}
            rows={item.recruiters || []}
            onRefresh={onRefresh}
            fields={[{ key: 'company_name', label: 'Company Name (e.g. Google, Microsoft)' }]}
          />
        </div>
      )}

      {tab === 'rankings' && (
        <div className="space-y-4">
          {kind === 'college' ? (
            <>
              <ChildRepeater
                title="Rankings"
                endpoint="/rankings/"
                fkField="college"
                parentId={item.id}
                rows={item.rankings || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'agency', label: 'Agency (NIRF, IIRF)' },
                  { key: 'year', label: 'Year', type: 'number' },
                  { key: 'category', label: 'Category (Overall, Engineering)' },
                  { key: 'rank', label: 'Rank', type: 'number' },
                ]}
              />
              <ChildRepeater
                title="Scholarships"
                endpoint="/scholarships/"
                fkField="college"
                parentId={item.id}
                rows={item.scholarships || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'name', label: 'Scholarship Name' },
                  { key: 'amount_raw', label: 'Amount (e.g. Rs 50,000)' },
                  { key: 'eligibility', label: 'Eligibility', type: 'textarea' },
                  { key: 'details', label: 'Full Details', type: 'textarea' },
                ]}
              />
              <ChildRepeater
                title="FAQs"
                endpoint="/faqs/"
                fkField="college"
                parentId={item.id}
                rows={item.faqs || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'question', label: 'Question' },
                  { key: 'answer', label: 'Answer', type: 'textarea' },
                ]}
              />
            </>
          ) : (
            <>
              <ChildRepeater
                title="Social Links"
                endpoint="/boarding-school-social-links/"
                fkField="school"
                parentId={item.id}
                rows={item.social_links || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'platform', label: 'Platform (instagram, linkedin)' },
                  { key: 'url', label: 'URL' },
                ]}
              />
              <ChildRepeater
                title="FAQs"
                endpoint="/boarding-school-faqs/"
                fkField="school"
                parentId={item.id}
                rows={item.faqs || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'question', label: 'Question' },
                  { key: 'answer', label: 'Answer', type: 'textarea' },
                ]}
              />
              <ChildRepeater
                title="Gallery Images"
                endpoint="/boarding-school-images/"
                fkField="school"
                parentId={item.id}
                rows={item.images || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'kind', label: 'Kind', type: 'select', options: ['gallery', 'campus', 'hostel', 'sports', 'cover'] },
                  { key: 'url', label: 'Image URL' },
                ]}
              />
            </>
          )}
        </div>
      )}

      {tab === 'campus' && (
        <div className="space-y-4">
          <ChildRepeater
            title="Facilities"
            endpoint={kind === 'college' ? '/facilities/' : '/boarding-school-facilities/'}
            fkField={kind === 'college' ? 'college' : 'school'}
            parentId={item.id}
            rows={item.facilities || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'facility', label: 'Facility Name (e.g. Library, Hostel)' },
              { key: 'description', label: 'Description (optional)' },
            ]}
          />
          <ChildRepeater
            title="Contacts"
            endpoint={kind === 'college' ? '/contacts/' : '/boarding-school-contacts/'}
            fkField={kind === 'college' ? 'college' : 'school'}
            parentId={item.id}
            rows={item.contacts || []}
            onRefresh={onRefresh}
            fields={
              kind === 'college'
                ? [
                    { key: 'type', label: 'Type', type: 'select', options: ['phone', 'email'] },
                    { key: 'value', label: 'Value' },
                    { key: 'role', label: 'Role (general, admissions, placement)' },
                    { key: 'source', label: 'Source' },
                  ]
                : [
                    { key: 'type', label: 'Type', type: 'select', options: ['phone', 'email'] },
                    { key: 'value', label: 'Value' },
                    { key: 'role', label: 'Role (admissions, principal, general)' },
                  ]
            }
          />
          {kind === 'college' && (
            <>
              <ChildRepeater
                title="Social Links"
                endpoint="/social-links/"
                fkField="college"
                parentId={item.id}
                rows={item.social_links || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'platform', label: 'Platform (instagram, linkedin, youtube, twitter)' },
                  { key: 'url', label: 'URL' },
                ]}
              />
              <ChildRepeater
                title="Documents / Brochures"
                endpoint="/documents/"
                fkField="college"
                parentId={item.id}
                rows={item.documents || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'title', label: 'Title (Brochure PDF)' },
                  { key: 'url', label: 'PDF URL' },
                ]}
              />
              <ChildRepeater
                title="Gallery Images"
                endpoint="/images/"
                fkField="college"
                parentId={item.id}
                rows={item.images || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'kind', label: 'Kind', type: 'select', options: ['gallery', 'cover', 'logo'] },
                  { key: 'url', label: 'Gallery Image (JPG/PNG/WebP)', type: 'image' },
                ]}
              />
              <ChildRepeater
                title="Sources (Admin Audit)"
                endpoint="/college-sources/"
                fkField="college"
                parentId={item.id}
                rows={item.sources || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'source_name', label: 'Source Name' },
                  { key: 'source_url', label: 'Source URL' },
                ]}
              />
            </>
          )}
        </div>
      )}

      {tab === 'seo' && (
        <form onSubmit={onSaveBasic} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Publishing Status</label>
              <select value={item.status || 'published'} onChange={(e) => onChange({ ...item, status: e.target.value })} className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="published">Status: Published</option>
                <option value="draft">Status: Draft</option>
                <option value="archived">Status: Archived</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm px-2 pt-5">
              <input type="checkbox" checked={Boolean(item.is_verified)} onChange={(e) => onChange({ ...item, is_verified: e.target.checked })} />
              Verified Institution
            </label>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">SEO Title Override (&le; 65 chars)</label>
              <input value={item.seo_title || ''} onChange={(e) => onChange({ ...item, seo_title: e.target.value })} placeholder="SEO Title Override (<= 65 chars)" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Focus Keyword</label>
              <input value={item.focus_keyword || ''} onChange={(e) => onChange({ ...item, focus_keyword: e.target.value })} placeholder="Focus Keyword" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Image Alt Text</label>
              <input value={item.image_alt_text || ''} onChange={(e) => onChange({ ...item, image_alt_text: e.target.value })} placeholder="Image Alt Text" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Meta Description Override (&le; 155 chars)</label>
              <textarea value={item.seo_description || ''} onChange={(e) => onChange({ ...item, seo_description: e.target.value })} placeholder="Meta Description Override (<= 155 chars)" className="w-full bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm h-16" />
            </div>
          </div>

          {kind === 'college' && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Custom Profile Navigation Tabs</h4>
                  <p className="text-[11px] text-slate-500">Add extra tabs to the public profile navigation bar (e.g. Hostel Life, Research, Alumni).</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const prev = Array.isArray(item.custom_tabs) ? item.custom_tabs : [];
                    onChange({
                      ...item,
                      custom_tabs: [...prev, { key: `tab_${prev.length + 1}`, label: 'New Tab', title: 'Section Title', content: '' }],
                    });
                  }}
                  className="text-xs text-blue-600 font-semibold hover:underline"
                >
                  + Add Custom Profile Tab
                </button>
              </div>
              {(Array.isArray(item.custom_tabs) ? item.custom_tabs : []).map((ct: any, idx: number) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-lg p-3 grid grid-cols-1 md:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Nav Tab Label</label>
                    <input
                      value={ct.label || ''}
                      onChange={(e) => {
                        const next = [...(item.custom_tabs || [])];
                        next[idx] = { ...ct, label: e.target.value };
                        onChange({ ...item, custom_tabs: next });
                      }}
                      placeholder="e.g. Hostel Life"
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Section Heading</label>
                    <input
                      value={ct.title || ''}
                      onChange={(e) => {
                        const next = [...(item.custom_tabs || [])];
                        next[idx] = { ...ct, title: e.target.value };
                        onChange({ ...item, custom_tabs: next });
                      }}
                      placeholder="e.g. Hostel & Mess Facilities"
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs"
                    />
                  </div>
                  <div className="flex items-end justify-end">
                    <button
                      type="button"
                      onClick={() => onChange({ ...item, custom_tabs: (item.custom_tabs || []).filter((_: any, i: number) => i !== idx) })}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove Tab
                    </button>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Content</label>
                    <textarea
                      value={ct.content || ''}
                      onChange={(e) => {
                        const next = [...(item.custom_tabs || [])];
                        next[idx] = { ...ct, content: e.target.value };
                        onChange({ ...item, custom_tabs: next });
                      }}
                      placeholder="Write details for this custom tab..."
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs h-16"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {kind === 'college' && (item.data_warnings || []).length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase text-amber-700">Data Warnings (Read-Only)</div>
              {item.data_warnings.map((w: any, idx: number) => (
                <div key={idx} className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900">
                  {typeof w === 'string' ? w : JSON.stringify(w)}
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end">
            <button type="submit" className="btn">Save Workflow, Tabs &amp; SEO</button>
          </div>
        </form>
      )}

      {tab === 'show-data' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div>
              <h4 className="text-sm font-semibold text-blue-900">
                Structured Public Tables Preview — {item.popular_name || item.name}
              </h4>
              <p className="text-xs text-blue-700 mt-0.5">
                Each degree, hostel &amp; mess room type, and additional cost is separated into its own table exactly as shown on the public profile.
              </p>
            </div>
            <div className="flex gap-2">
              {kind === 'college' && (
                <button type="button" onClick={() => setTab('courses')} className="btn o text-xs py-1.5 px-3">
                  Edit Courses
                </button>
              )}
              <button type="button" onClick={() => setTab('fees')} className="btn text-xs py-1.5 px-3">
                Edit Fees
              </button>
            </div>
          </div>

          {/* Degree-wise Courses Tables */}
          {kind === 'college' && (item.courses || []).length > 0 && (() => {
            const byDeg: Record<string, any[]> = {};
            for (const c of item.courses || []) {
              const k = extractDegreeKey(c.degree || c.display_name || 'Other Programmes');
              if (!byDeg[k]) byDeg[k] = [];
              byDeg[k].push(c);
            }
            return Object.entries(byDeg).sort(([a], [b]) => a.localeCompare(b)).map(([deg, rows]) => (
              <div key={`c-${deg}`} className="bg-white border border-blue-200 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h5 className="text-sm font-semibold text-slate-900">{deg} Programmes ({rows.length})</h5>
                  <button type="button" onClick={() => setTab('courses')} className="text-xs text-blue-600 hover:underline">
                    Manage in Courses Tab →
                  </button>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Programme / Specialization</th>
                        <th className="py-2 px-3">Level</th>
                        <th className="py-2 px-3">Duration</th>
                        <th className="py-2 px-3">Seats</th>
                        <th className="py-2 px-3">Exams</th>
                        <th className="py-2 px-3 text-right">Tuition Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {rows.map((c: any) => (
                        <tr key={c.id}>
                          <td className="py-2 px-3 font-medium text-slate-900">{c.display_name || c.degree}</td>
                          <td className="py-2 px-3 text-slate-600">{c.level || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{c.duration || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{c.seats || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{Array.isArray(c.exams_accepted) ? c.exams_accepted.join(', ') : (c.exams_accepted || '—')}</td>
                          <td className="py-2 px-3 text-right font-semibold text-blue-700">{c.fee_raw_text || inr(c.fee_min_inr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ));
          })()}

          {/* Fee Structure Tables */}
          {(item.fees || []).length > 0 && (() => {
            const fees = item.fees || [];
            const degreeTuition: Record<string, any[]> = {};
            const hostelRows: any[] = [];
            const messRows: any[] = [];
            const additionalCosts: any[] = [];

            for (const f of fees) {
              const ft = String(f.fee_type || 'other').toLowerCase();
              if (ft === 'tuition' || ft === 'boarding') {
                const k = extractDegreeKey(f.label || f.grade_group || 'Other Programmes');
                if (!degreeTuition[k]) degreeTuition[k] = [];
                degreeTuition[k].push(f);
              } else if (ft === 'hostel') {
                hostelRows.push(f);
              } else if (ft === 'mess') {
                messRows.push(f);
              } else {
                additionalCosts.push(f);
              }
            }

            const roomRegex = /\b(single|double|triple|four|shared|sharing|dorm|ac|non-ac)\b/i;
            const roomMap: Record<string, { roomType: string; hostelMin: number | null; hostelRaw: string; messMin: number | null; messRaw: string }> = {};
            const generalHostelMess: any[] = [];

            for (const r of hostelRows) {
              const label = String(r.label || '').trim();
              if (roomRegex.test(label)) {
                const k = label.toLowerCase();
                if (!roomMap[k]) roomMap[k] = { roomType: label, hostelMin: null, hostelRaw: '', messMin: null, messRaw: '' };
                roomMap[k].hostelMin = r.annual_fee_min_inr || r.amount_min_inr || null;
                roomMap[k].hostelRaw = r.raw_text || inr(r.annual_fee_min_inr || r.amount_min_inr);
              } else {
                generalHostelMess.push(r);
              }
            }
            for (const r of messRows) {
              const label = String(r.label || '').trim();
              if (roomRegex.test(label)) {
                const k = label.toLowerCase();
                if (!roomMap[k]) roomMap[k] = { roomType: label, hostelMin: null, hostelRaw: '', messMin: null, messRaw: '' };
                roomMap[k].messMin = r.annual_fee_min_inr || r.amount_min_inr || null;
                roomMap[k].messRaw = r.raw_text || inr(r.annual_fee_min_inr || r.amount_min_inr);
              } else {
                generalHostelMess.push(r);
              }
            }
            const roomSharingRows = Object.values(roomMap);

            return (
              <div className="space-y-4">
                {Object.entries(degreeTuition).sort(([a], [b]) => a.localeCompare(b)).map(([deg, rows]) => (
                  <div key={`f-${deg}`} className="bg-white border border-blue-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-semibold text-slate-900">
                        {item.popular_name || item.name} {deg} Fee Structure ({rows.length})
                      </h5>
                      <button type="button" onClick={() => setTab('fees')} className="text-xs text-blue-600 hover:underline">
                        Edit / Add in Fees Tab →
                      </button>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3">Programme / Label</th>
                            <th className="py-2 px-3">Category</th>
                            <th className="py-2 px-3">Duration / Period</th>
                            <th className="py-2 px-3 text-right">Annual Fee (INR)</th>
                            <th className="py-2 px-3 text-right">Total / Published Fee</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {rows.map((f: any) => (
                            <tr key={f.id}>
                              <td className="py-2 px-3 font-medium text-slate-900">{f.label || f.grade_group}</td>
                              <td className="py-2 px-3 text-slate-600">{f.category || 'All'}</td>
                              <td className="py-2 px-3 text-slate-600">
                                {[f.duration_years ? `${f.duration_years} yrs` : null, f.period?.replace(/_/g, ' ')].filter(Boolean).join(' · ') || '—'}
                              </td>
                              <td className="py-2 px-3 text-right text-slate-900">{inr(f.annual_fee_min_inr || f.amount_min_inr)}</td>
                              <td className="py-2 px-3 text-right font-semibold text-blue-700">{f.raw_text || inr(f.total_fee_min_inr || f.amount_max_inr)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {(roomSharingRows.length > 0 || generalHostelMess.length > 0) && (
                  <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-semibold text-slate-900">
                        {item.popular_name || item.name} Fee Structure — Hostel &amp; Mess Fees
                      </h5>
                      <button type="button" onClick={() => setTab('fees')} className="text-xs text-blue-600 hover:underline">
                        Edit / Add in Fees Tab →
                      </button>
                    </div>
                    {roomSharingRows.length > 0 && (
                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="py-2 px-3">Room Type</th>
                              <th className="py-2 px-3 text-right">Hostel Fees (INR)</th>
                              <th className="py-2 px-3 text-right">Mess Fees (INR)</th>
                              <th className="py-2 px-3 text-right">Total Annual Cost (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {roomSharingRows.map((r) => (
                              <tr key={r.roomType}>
                                <td className="py-2 px-3 font-medium text-slate-900">{r.roomType}</td>
                                <td className="py-2 px-3 text-right text-slate-700">{r.hostelRaw || '—'}</td>
                                <td className="py-2 px-3 text-right text-slate-700">{r.messRaw || '—'}</td>
                                <td className="py-2 px-3 text-right font-semibold text-blue-700">
                                  {r.hostelMin && r.messMin ? inr(r.hostelMin + r.messMin) : inr(r.hostelMin || r.messMin)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {generalHostelMess.length > 0 && (
                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="py-2 px-3">Hostel / Mess Component</th>
                              <th className="py-2 px-3">Type</th>
                              <th className="py-2 px-3 text-right">Estimated Amount (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {generalHostelMess.map((f: any) => (
                              <tr key={f.id}>
                                <td className="py-2 px-3 font-medium text-slate-900">{f.label}</td>
                                <td className="py-2 px-3 text-slate-600 capitalize">{f.fee_type}</td>
                                <td className="py-2 px-3 text-right font-semibold text-blue-700">{f.raw_text || inr(f.amount_min_inr)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {additionalCosts.length > 0 && (
                  <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-semibold text-slate-900">
                        {item.popular_name || item.name} Fee Structure — Additional Costs
                      </h5>
                      <button type="button" onClick={() => setTab('fees')} className="text-xs text-blue-600 hover:underline">
                        Edit / Add in Fees Tab →
                      </button>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3">Cost Type</th>
                            <th className="py-2 px-3">Category / Period</th>
                            <th className="py-2 px-3 text-right">Estimated Amount (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {additionalCosts.map((f: any) => (
                            <tr key={f.id}>
                              <td className="py-2 px-3 font-medium text-slate-900">{f.label || f.fee_type}</td>
                              <td className="py-2 px-3 text-slate-600">
                                {[f.category && f.category !== 'All' ? f.category : null, f.period?.replace(/_/g, ' ')].filter(Boolean).join(' · ') || 'Standard'}
                              </td>
                              <td className="py-2 px-3 text-right font-semibold text-blue-700">{f.raw_text || inr(f.amount_min_inr)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

