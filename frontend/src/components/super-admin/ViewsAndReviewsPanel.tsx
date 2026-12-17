'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { ViewTrackingSettingsCard } from './ViewTrackingSettingsCard';

interface InstitutionRow {
  id: number;
  slug?: string;
  name: string;
  city: string;
  state: string;
  rating?: number;
  view_count?: number;
  reviews_count?: number;
  actual_views?: number;
  actual_reviews?: number;
  total_review_records?: number;
  is_featured?: boolean;
  views_mode?: 'dynamic' | 'manual';
  reviews_mode?: 'dynamic' | 'manual';
  manual_views?: number | null;
  manual_reviews?: number | null;
  displayed_views?: number;
  displayed_reviews?: number;
  featured_priority?: number;
  show_on_homepage?: boolean;
  show_badge?: boolean;
  badge_label?: string;
  kind: 'college' | 'boarding_school';
}

interface FeaturedCfgEntry {
  priority: number;
  show_on_homepage: boolean;
  show_badge: boolean;
  badge_label: string;
}

interface OverrideEntry {
  views: string;
  views_mode: 'dynamic' | 'manual';
  reviews_count: string;
  reviews_mode: 'dynamic' | 'manual';
}

interface ReviewItem {
  id: number;
  college?: number | null;
  boarding_school?: number | null;
  institution_name?: string;
  reviewer_name: string;
  reviewer_role?: string;
  rating: number;
  title?: string;
  comment: string;
  pros?: string;
  cons?: string;
  status: 'approved' | 'pending' | 'rejected';
  created_at?: string;
}

type SectionTab = 'featured' | 'counts' | 'reviews';
const PAGE_SIZE = 50;

function emitSync(title?: string, body?: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('aq:history-updated'));
  if (title) {
    window.dispatchEvent(
      new CustomEvent('aq:notify', {
        detail: { title, body: body || '', link: '/super-admin?tab=featured-views' },
      })
    );
  }
}

interface ViewsAndReviewsPanelProps {
  reviews?: any[];
  onRefresh?: () => Promise<void> | void;
  setMsg?: (msg: string) => void;
  initialSection?: SectionTab;
}

export function ViewsAndReviewsPanel({ onRefresh, setMsg: setParentMsg, initialSection = 'counts' }: ViewsAndReviewsPanelProps = {}) {
  const [section, setSection] = useState<SectionTab>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);
  const [colleges, setColleges] = useState<InstitutionRow[]>([]);
  const [schools, setSchools] = useState<InstitutionRow[]>([]);
  const [featuredCollegeIds, setFeaturedCollegeIds] = useState<Set<number>>(new Set());
  const [featuredSchoolIds, setFeaturedSchoolIds] = useState<Set<number>>(new Set());
  const [overrides, setOverrides] = useState<Record<string, OverrideEntry>>({});
  const [featuredCfg, setFeaturedCfg] = useState<Record<string, FeaturedCfgEntry>>({});
  const [savingFeaturedCfg, setSavingFeaturedCfg] = useState(false);

  const [kindFilter, setKindFilter] = useState<'all' | 'college' | 'boarding_school'>('all');
  const [scope, setScope] = useState<'featured' | 'all' | 'non_featured'>('featured');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showAllRows, setShowAllRows] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Section 3: Separate Review Content Management state
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewFilterKey, setReviewFilterKey] = useState('');
  const [reviewStatusFilter, setReviewStatusFilter] = useState('all');
  const [reviewSearch, setReviewSearch] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [rvBusy, setRvBusy] = useState(false);
  const [rvForm, setRvForm] = useState({
    targetKey: '',
    reviewer_name: '',
    reviewer_role: 'Student',
    rating: '5',
    title: '',
    comment: '',
    pros: '',
    status: 'approved' as 'approved' | 'pending' | 'rejected',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const res = await api.get(`/display-counts/?_t=${Date.now()}`);
      const d = res.data || {};
      const cols: InstitutionRow[] = (d.colleges || []).map((c: any) => ({ ...c, kind: 'college' as const }));
      const schs: InstitutionRow[] = (d.schools || []).map((s: any) => ({ ...s, kind: 'boarding_school' as const }));
      setColleges(cols);
      setSchools(schs);
      const fc = new Set<number>(d.featured_college_ids || []);
      cols.forEach((c) => {
        if (c.is_featured) fc.add(c.id);
      });
      const fs = new Set<number>(d.featured_school_ids || []);
      schs.forEach((s) => {
        if (s.is_featured) fs.add(s.id);
      });
      setFeaturedCollegeIds(fc);
      setFeaturedSchoolIds(fs);

      const mapped: Record<string, OverrideEntry> = {};
      for (const [k, v] of Object.entries((d.overrides || {}) as Record<string, any>)) {
        mapped[k] = {
          views: v?.views !== undefined && v?.views !== null ? String(v.views) : '',
          views_mode: v?.views_mode === 'manual' ? 'manual' : 'dynamic',
          reviews_count: v?.reviews_count !== undefined && v?.reviews_count !== null ? String(v.reviews_count) : '',
          reviews_mode: v?.reviews_mode === 'manual' ? 'manual' : 'dynamic',
        };
      }
      setOverrides(mapped);
      const rawFc = (d.featured_config?.items || {}) as Record<string, any>;
      const fcMapped: Record<string, FeaturedCfgEntry> = {};
      for (const item of [...cols, ...schs]) {
        const k = `${item.kind}:${item.id}`;
        const raw = rawFc[k] || {};
        fcMapped[k] = {
          priority: Number(raw.priority ?? item.featured_priority ?? 100),
          show_on_homepage: raw.show_on_homepage !== undefined ? Boolean(raw.show_on_homepage) : (item.show_on_homepage ?? true),
          show_badge: raw.show_badge !== undefined ? Boolean(raw.show_badge) : (item.show_badge ?? true),
          badge_label: String(raw.badge_label || item.badge_label || 'Featured'),
        };
      }
      setFeaturedCfg(fcMapped);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not load institutions and display counts.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true);
    try {
      const params: Record<string, string> = { page_size: '100', _t: String(Date.now()) };
      if (reviewFilterKey) {
        const [k, id] = reviewFilterKey.split(':');
        if (k === 'college') params.college = id;
        if (k === 'boarding_school') params.boarding_school = id;
      }
      const res = await api.get('/reviews/', { params });
      const list: ReviewItem[] = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setReviews(list);
    } catch {
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  }, [reviewFilterKey]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (section === 'reviews') {
      void loadReviews();
    }
  }, [section, loadReviews]);

  useEffect(() => {
    setPage(1);
  }, [kindFilter, scope, search, section]);

  const allItems = useMemo(() => [...colleges, ...schools], [colleges, schools]);

  const isFeatured = useCallback(
    (item: InstitutionRow) =>
      item.kind === 'boarding_school'
        ? Boolean(item.is_featured || featuredSchoolIds.has(item.id))
        : Boolean(item.is_featured || featuredCollegeIds.has(item.id)),
    [featuredCollegeIds, featuredSchoolIds]
  );

  const stats = useMemo(() => {
    let featured = 0;
    let manualViews = 0;
    let manualReviews = 0;
    allItems.forEach((item) => {
      const feat = isFeatured(item);
      if (feat) {
        featured += 1;
        const ov = overrides[`${item.kind}:${item.id}`];
        if (ov?.views_mode === 'manual' && ov.views !== '') manualViews += 1;
        if (ov?.reviews_mode === 'manual' && ov.reviews_count !== '') manualReviews += 1;
      }
    });
    return {
      total: allItems.length,
      colleges: colleges.length,
      schools: schools.length,
      featured,
      nonFeatured: allItems.length - featured,
      manualViews,
      manualReviews,
    };
  }, [allItems, colleges.length, schools.length, isFeatured, overrides]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      const feat = isFeatured(item);
      if (scope === 'featured' && !feat) return false;
      if (scope === 'non_featured' && feat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.city || '').toLowerCase().includes(q) ||
        (item.state || '').toLowerCase().includes(q) ||
        String(item.id) === q
      );
    });
  }, [allItems, kindFilter, scope, search, isFeatured]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = showAllRows ? filtered : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSelectKey = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((r) => selectedKeys.has(`${r.kind}:${r.id}`));

  const toggleSelectAllVisible = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleRows.forEach((r) => next.delete(`${r.kind}:${r.id}`));
      } else {
        visibleRows.forEach((r) => next.add(`${r.kind}:${r.id}`));
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedKeys(new Set(filtered.map((r) => `${r.kind}:${r.id}`)));
  };

  const clearSelection = () => setSelectedKeys(new Set());

  const bulkSetFeatured = async (nextState: boolean) => {
    if (selectedKeys.size === 0) return;
    setBulkBusy(true);
    setMsg('');
    setErr('');
    try {
      const items = Array.from(selectedKeys).map((k) => {
        const [kind, idStr] = k.split(':');
        return { kind, id: Number(idStr) };
      });
      await api.post('/display-counts/', {
        action: 'bulk_toggle_featured',
        is_featured: nextState,
        items,
      });
      await load();
      const note = `${items.length} institution${items.length === 1 ? '' : 's'} ${
        nextState ? 'marked as Featured' : 'removed from Featured'
      }.`;
      setMsg(note);
      setParentMsg?.(note);
      emitSync('Bulk Featured Update', note);
      setSelectedKeys(new Set());
      await onRefresh?.();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update selected institutions.');
    } finally {
      setBulkBusy(false);
    }
  };

  const filteredReviews = useMemo(() => {
    const q = reviewSearch.trim().toLowerCase();
    return reviews.filter((r) => {
      if (reviewStatusFilter !== 'all' && r.status !== reviewStatusFilter) return false;
      if (!q) return true;
      return (
        (r.reviewer_name || '').toLowerCase().includes(q) ||
        (r.institution_name || '').toLowerCase().includes(q) ||
        (r.title || '').toLowerCase().includes(q) ||
        (r.comment || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, reviewStatusFilter, reviewSearch]);

  const setField = (item: InstitutionRow, field: 'views' | 'reviews_count', val: string) => {
    const key = `${item.kind}:${item.id}`;
    const digitsOnly = val.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
    const modeField = field === 'views' ? 'views_mode' : 'reviews_mode';
    setOverrides((prev) => {
      const cur = prev[key] || { views: '', views_mode: 'dynamic', reviews_count: '', reviews_mode: 'dynamic' };
      return {
        ...prev,
        [key]: {
          ...cur,
          [field]: digitsOnly,
          // Keep Manual Mode active while typing/clearing; only clicking Dynamic switches mode back
          [modeField]: 'manual',
        },
      };
    });
  };

  const patchRowState = (
    item: InstitutionRow,
    updated?: {
      is_featured?: boolean;
      actual_views?: number;
      actual_reviews?: number;
      views_mode?: 'dynamic' | 'manual';
      reviews_mode?: 'dynamic' | 'manual';
      displayed_views?: number;
      displayed_reviews?: number;
    }
  ) => {
    if (!updated) return;
    const applyPatch = (list: InstitutionRow[]) =>
      list.map((row) =>
        row.id === item.id
          ? {
              ...row,
              is_featured: updated.is_featured ?? row.is_featured,
              view_count: updated.actual_views ?? row.view_count,
              reviews_count: updated.actual_reviews ?? row.reviews_count,
              actual_views: updated.actual_views ?? row.actual_views,
              actual_reviews: updated.actual_reviews ?? row.actual_reviews,
              views_mode: updated.views_mode ?? row.views_mode,
              reviews_mode: updated.reviews_mode ?? row.reviews_mode,
              displayed_views: updated.displayed_views ?? row.displayed_views,
              displayed_reviews: updated.displayed_reviews ?? row.displayed_reviews,
            }
          : row
      );
    if (item.kind === 'boarding_school') setSchools(applyPatch);
    else setColleges(applyPatch);
  };

  const persistSingle = async (item: InstitutionRow, nextOv: OverrideEntry, reason?: string) => {
    const key = `${item.kind}:${item.id}`;
    setSavingKey(key);
    setMsg('');
    setErr('');
    try {
      const feat = isFeatured(item);
      const payload: Record<string, any> = {
        action: 'update_institution_counts',
        kind: item.kind,
        id: item.id,
        views_mode: feat ? nextOv.views_mode : 'dynamic',
        reviews_mode: feat ? nextOv.reviews_mode : 'dynamic',
      };
      if (nextOv.views.trim() !== '') payload.views = Math.max(0, Number(nextOv.views) || 0);
      if (nextOv.reviews_count.trim() !== '') payload.reviews_count = Math.max(0, Number(nextOv.reviews_count) || 0);
      const res = await api.post('/display-counts/', payload);
      const updated = res.data?.item;
      const savedEntry = res.data?.entry;
      patchRowState(item, updated);
      if (savedEntry) {
        setOverrides((prev) => ({
          ...prev,
          [key]: {
            views: savedEntry.views !== undefined && savedEntry.views !== null ? String(savedEntry.views) : '',
            views_mode: savedEntry.views_mode === 'manual' ? 'manual' : 'dynamic',
            reviews_count:
              savedEntry.reviews_count !== undefined && savedEntry.reviews_count !== null
                ? String(savedEntry.reviews_count)
                : '',
            reviews_mode: savedEntry.reviews_mode === 'manual' ? 'manual' : 'dynamic',
          },
        }));
      }
      const note =
        reason ||
        `Saved ${item.name} — Views: ${payload.views_mode.toUpperCase()}, Reviews: ${payload.reviews_mode.toUpperCase()}.`;
      setMsg(note);
      setParentMsg?.(note);
      emitSync('Display Counts Updated', note);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not save institution counts.');
    } finally {
      setSavingKey(null);
    }
  };

  const setCountMode = (item: InstitutionRow, field: 'views_mode' | 'reviews_mode', nextMode: 'dynamic' | 'manual') => {
    if (nextMode === 'manual' && !isFeatured(item)) {
      setErr('Manual count controls are exclusively available for Featured institutions.');
      return;
    }
    const key = `${item.kind}:${item.id}`;
    const cur = overrides[key] || { views: '', views_mode: 'dynamic', reviews_count: '', reviews_mode: 'dynamic' };
    const next: OverrideEntry = { ...cur, [field]: nextMode };
    if (field === 'views_mode' && nextMode === 'manual' && cur.views === '') {
      const actual = item.actual_views ?? item.view_count ?? 0;
      next.views = actual > 0 ? String(actual) : '';
    }
    if (field === 'reviews_mode' && nextMode === 'manual' && cur.reviews_count === '') {
      const actual = item.actual_reviews ?? item.reviews_count ?? 0;
      next.reviews_count = actual > 0 ? String(actual) : '';
    }
    setOverrides((prev) => ({ ...prev, [key]: next }));
    // Switching back to Dynamic auto-saves immediately and pulls the latest real dynamic counts!
    if (nextMode === 'dynamic') {
      const label = field === 'views_mode' ? 'Views' : 'Reviews';
      void persistSingle(item, next, `${item.name} ${label} switched back to live Dynamic count.`);
    }
  };

  const toggleFeatured = async (item: InstitutionRow, nextState: boolean) => {
    const key = `${item.kind}:${item.id}`;
    setTogglingKey(key);
    setMsg('');
    setErr('');
    try {
      const res = await api.post('/display-counts/', {
        action: 'toggle_featured',
        kind: item.kind,
        id: item.id,
        is_featured: nextState,
      });
      if (item.kind === 'boarding_school') {
        setFeaturedSchoolIds((prev) => {
          const next = new Set(prev);
          if (nextState) next.add(item.id);
          else next.delete(item.id);
          return next;
        });
      } else {
        setFeaturedCollegeIds((prev) => {
          const next = new Set(prev);
          if (nextState) next.add(item.id);
          else next.delete(item.id);
          return next;
        });
      }
      patchRowState(
        item,
        res.data?.item || {
          is_featured: nextState,
          views_mode: nextState ? item.views_mode : 'dynamic',
          reviews_mode: nextState ? item.reviews_mode : 'dynamic',
        }
      );
      if (!nextState) {
        setOverrides((prev) => {
          const cur = prev[key];
          if (!cur) return prev;
          return { ...prev, [key]: { ...cur, views_mode: 'dynamic', reviews_mode: 'dynamic' } };
        });
      }
      const note = nextState
        ? `${item.name} marked as Featured — Manual Views & Reviews controls unlocked.`
        : `${item.name} removed from Featured — automatic Dynamic Views & Reviews restored.`;
      setMsg(note);
      setParentMsg?.(note);
      emitSync('Featured Status Updated', note);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update featured status.');
    } finally {
      setTogglingKey(null);
    }
  };

  const saveSingle = async (item: InstitutionRow) => {
    const key = `${item.kind}:${item.id}`;
    const ov = overrides[key] || { views: '', views_mode: 'dynamic', reviews_count: '', reviews_mode: 'dynamic' };
    await persistSingle(item, ov);
  };

  const updateFeaturedCfg = (key: string, patch: Partial<FeaturedCfgEntry>) => {
    setFeaturedCfg((prev) => ({
      ...prev,
      [key]: {
        priority: prev[key]?.priority ?? 100,
        show_on_homepage: prev[key]?.show_on_homepage ?? true,
        show_badge: prev[key]?.show_badge ?? true,
        badge_label: prev[key]?.badge_label ?? 'Featured',
        ...patch,
      },
    }));
  };

  const saveFeaturedConfig = async () => {
    setSavingFeaturedCfg(true);
    setMsg('');
    setErr('');
    try {
      const payloadItems: Record<string, FeaturedCfgEntry> = {};
      for (const item of [...colleges, ...schools]) {
        const key = `${item.kind}:${item.id}`;
        if (isFeatured(item) && featuredCfg[key]) {
          payloadItems[key] = featuredCfg[key];
        }
      }
      await api.post('/display-counts/', { action: 'save_featured_config', items: payloadItems });
      const text = '✓ Saved Featured ordering, priority & visibility settings! Recorded in History & Revert.';
      setMsg(text);
      if (setParentMsg) setParentMsg(text);
      emitSync('Featured Settings Updated', `Updated ordering & display settings for ${Object.keys(payloadItems).length} featured institutions.`);
      await load();
      if (onRefresh) await onRefresh();
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Failed to save featured settings.');
    } finally {
      setSavingFeaturedCfg(false);
    }
  };

  const saveAll = async () => {
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const payload: Record<string, any> = {};
      for (const [k, v] of Object.entries(overrides)) {
        const [kind, rawId] = k.split(':');
        const idNum = Number(rawId);
        const feat = kind === 'boarding_school' ? featuredSchoolIds.has(idNum) : featuredCollegeIds.has(idNum);
        const entry: Record<string, any> = {
          views_mode: feat && v.views_mode === 'manual' && v.views.trim() !== '' ? 'manual' : 'dynamic',
          reviews_mode: feat && v.reviews_mode === 'manual' && v.reviews_count.trim() !== '' ? 'manual' : 'dynamic',
        };
        if (v.views.trim() !== '' && !Number.isNaN(Number(v.views))) entry.views = Math.max(0, Number(v.views));
        if (v.reviews_count.trim() !== '' && !Number.isNaN(Number(v.reviews_count))) {
          entry.reviews_count = Math.max(0, Number(v.reviews_count));
        }
        payload[k] = entry;
      }
      const res = await api.put('/display-counts/', { overrides: payload });
      if (res.data?.overrides) {
        const mapped: Record<string, OverrideEntry> = {};
        for (const [k, v] of Object.entries(res.data.overrides as Record<string, any>)) {
          mapped[k] = {
            views: v?.views !== undefined && v?.views !== null ? String(v.views) : '',
            views_mode: v?.views_mode === 'manual' ? 'manual' : 'dynamic',
            reviews_count: v?.reviews_count !== undefined && v?.reviews_count !== null ? String(v.reviews_count) : '',
            reviews_mode: v?.reviews_mode === 'manual' ? 'manual' : 'dynamic',
          };
        }
        setOverrides(mapped);
      }
      const note = 'Saved all Featured Views & Reviews display counts. Real dynamic analytics keep tracking in background.';
      setMsg(note);
      setParentMsg?.(note);
      emitSync('Display Counts Saved', note);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Failed to save display counts.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRvBusy(true);
    setMsg('');
    setErr('');
    try {
      const payload: Record<string, any> = {
        reviewer_name: rvForm.reviewer_name.trim() || 'Verified Student',
        reviewer_role: rvForm.reviewer_role,
        rating: Math.max(1, Math.min(5, Number(rvForm.rating) || 5)),
        title: rvForm.title.trim(),
        comment: rvForm.comment.trim(),
        pros: rvForm.pros.trim(),
        status: rvForm.status,
      };
      if (editingReviewId) {
        await api.patch(`/reviews/${editingReviewId}/`, payload);
        setMsg(`Review #${editingReviewId} updated (actual dynamic review count synced).`);
        emitSync('Review Updated', `Updated review #${editingReviewId}.`);
      } else {
        if (!rvForm.targetKey) {
          setErr('Please select a College or Boarding School.');
          setRvBusy(false);
          return;
        }
        const [kind, idStr] = rvForm.targetKey.split(':');
        payload[kind === 'boarding_school' ? 'boarding_school' : 'college'] = Number(idStr);
        await api.post('/reviews/', payload);
        setMsg('New review record added (actual dynamic review count updated automatically).');
        emitSync('Review Added', `Added review by ${payload.reviewer_name}.`);
      }
      setShowReviewForm(false);
      setEditingReviewId(null);
      setRvForm({
        targetKey: reviewFilterKey || '',
        reviewer_name: '',
        reviewer_role: 'Student',
        rating: '5',
        title: '',
        comment: '',
        pros: '',
        status: 'approved',
      });
      await Promise.all([loadReviews(), load()]);
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.response?.data?.detail || 'Could not save review record.');
    } finally {
      setRvBusy(false);
    }
  };

  const handleReviewAction = async (rv: ReviewItem, action: 'approve' | 'reject' | 'delete') => {
    if (action === 'delete' && !confirm(`Delete review by "${rv.reviewer_name}" permanently?`)) return;
    try {
      if (action === 'delete') {
        await api.delete(`/reviews/${rv.id}/`);
        setMsg(`Deleted review #${rv.id}.`);
        emitSync('Review Deleted', `Deleted review #${rv.id}.`);
      } else {
        await api.post(`/reviews/${rv.id}/${action}/`);
        setMsg(`Review #${rv.id} ${action === 'approve' ? 'approved' : 'rejected'}.`);
        emitSync('Review Moderation', `Review #${rv.id} ${action}d.`);
      }
      await Promise.all([loadReviews(), load()]);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update review.');
    }
  };

  return (
    <div className="space-y-4">
      <ViewTrackingSettingsCard />

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Featured Institutions — Manual &amp; Dynamic Views, Reviews &amp; Content Center
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All {stats.total} colleges &amp; boarding schools record actual dynamic views and reviews continuously in the background. Manual count overrides are unlocked <b>exclusively for Featured institutions</b>.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
              Total DB: {stats.total} ({stats.colleges} Colleges · {stats.schools} Schools)
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-semibold">
              Featured: {stats.featured}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 font-semibold">
              Manual Views: {stats.manualViews}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-semibold">
              Manual Reviews: {stats.manualReviews}
            </span>
          </div>
        </div>

        {/* Segregated 3-Section Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setSection('featured');
              setScope('all');
            }}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              section === 'featured'
                ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs'
                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="text-xs font-bold">1. Featured Institutions Placement</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Toggle Featured status across all {stats.total} Colleges &amp; Boarding Schools
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSection('counts')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              section === 'counts'
                ? 'border-blue-600 bg-blue-50 text-blue-950 shadow-xs'
                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="text-xs font-bold">2. Manual vs. Dynamic Views &amp; Reviews Counts</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Featured-only manual counts with live actual dynamic counts shown separately
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSection('reviews')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              section === 'reviews'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs'
                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="text-xs font-bold">3. Separate Review Content Management</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              View, add, edit, approve, reject &amp; delete actual review records independently
            </div>
          </button>
        </div>

        {msg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {msg}
          </div>
        )}
        {err && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            {err}
          </div>
        )}
      </div>

      {/* SECTION 1 & 2 */}
      {(section === 'featured' || section === 'counts') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setScope('featured')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    scope === 'featured' ? 'bg-amber-500 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Featured Only ({stats.featured})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    scope === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All DB ({stats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('non_featured')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    scope === 'non_featured' ? 'bg-slate-700 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Non-Featured ({stats.nonFeatured})
                </button>
              </div>

              <select
                value={kindFilter}
                onChange={(e) => setKindFilter(e.target.value as 'all' | 'college' | 'boarding_school')}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
              >
                <option value="all">Colleges + Boarding Schools</option>
                <option value="college">Colleges Only ({stats.colleges})</option>
                <option value="boarding_school">Boarding Schools Only ({stats.schools})</option>
              </select>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, city, state, or ID..."
                className="w-60 sm:w-72 px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void load()}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                ↻ Refresh Live Counts
              </button>
              {section === 'featured' && (
                <button
                  type="button"
                  onClick={() => void saveFeaturedConfig()}
                  disabled={savingFeaturedCfg}
                  className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingFeaturedCfg ? 'Saving...' : 'Save Featured Order & Visibility'}
                </button>
              )}
              {section === 'counts' && (
                <button
                  type="button"
                  onClick={() => void saveAll()}
                  disabled={saving}
                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save All Display Counts'}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-3.5 py-2 text-xs text-blue-950">
            {section === 'featured'
              ? 'Removing Featured status immediately restores live Dynamic Views & Reviews counting on the public website and locks manual controls.'
              : 'Manual review display counts never alter, duplicate, or delete actual review records. Switching back to Dynamic automatically shows the latest genuine count.'}
          </div>

          {/* Bulk Select All / Particular Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {allVisibleSelected ? 'Deselect Page' : `Select Page (${visibleRows.length})`}
              </button>
              <button
                type="button"
                onClick={selectAllFiltered}
                className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Select All Filtered ({filtered.length})
              </button>
              {selectedKeys.size > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear ({selectedKeys.size})
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600">
                {selectedKeys.size} selected
              </span>
              <button
                type="button"
                disabled={bulkBusy || selectedKeys.size === 0}
                onClick={() => void bulkSetFeatured(true)}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer disabled:opacity-40"
              >
                {bulkBusy ? 'Updating...' : '★ Set Selected Featured'}
              </button>
              <button
                type="button"
                disabled={bulkBusy || selectedKeys.size === 0}
                onClick={() => void bulkSetFeatured(false)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-40"
              >
                {bulkBusy ? 'Updating...' : '✕ Remove Selected Featured'}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading entire database...</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 text-left">
                  <tr>
                    <th className="px-3 py-2.5 w-9">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAllVisible}
                        aria-label="Select all visible institutions"
                        className="rounded border-slate-300 cursor-pointer"
                      />
                    </th>
                    <th className="px-3 py-2.5">Institution</th>
                    <th className="px-3 py-2.5">Featured Status</th>
                    {section === 'counts' ? (
                      <>
                        <th className="px-3 py-2.5">Views (Active / Actual vs Manual)</th>
                        <th className="px-3 py-2.5">Reviews (Active / Actual vs Manual)</th>
                        <th className="px-3 py-2.5 text-right">Action</th>
                      </>
                    ) : (
                      <>
                        <th className="px-3 py-2.5">Order &amp; Priority</th>
                        <th className="px-3 py-2.5">Visibility &amp; Display Settings</th>
                        <th className="px-3 py-2.5">Live Counts &amp; Modes</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.map((item) => {
                    const key = `${item.kind}:${item.id}`;
                    const feat = isFeatured(item);
                    const ov = overrides[key] || { views: '', views_mode: 'dynamic', reviews_count: '', reviews_mode: 'dynamic' };
                    const actualViews = item.actual_views ?? item.view_count ?? 0;
                    const actualReviews = item.actual_reviews ?? item.reviews_count ?? 0;
                    const vMode: 'dynamic' | 'manual' = feat && ov.views_mode === 'manual' ? 'manual' : 'dynamic';
                    const rMode: 'dynamic' | 'manual' = feat && ov.reviews_mode === 'manual' ? 'manual' : 'dynamic';
                    const displayedViews = vMode === 'manual' ? (ov.views !== '' ? Number(ov.views) : actualViews) : actualViews;
                    const displayedReviews = rMode === 'manual' ? (ov.reviews_count !== '' ? Number(ov.reviews_count) : actualReviews) : actualReviews;

                    return (
                      <tr key={key} className={`hover:bg-slate-50/70 align-top ${selectedKeys.has(key) ? 'bg-amber-50/40' : ''}`}>
                        <td className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            checked={selectedKeys.has(key)}
                            onChange={() => toggleSelectKey(key)}
                            aria-label={`Select ${item.name}`}
                            className="rounded border-slate-300 cursor-pointer mt-1"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">{item.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {item.kind === 'boarding_school' ? 'Boarding School' : 'College'} #{item.id} · {item.city}, {item.state}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            disabled={togglingKey === key}
                            onClick={() => void toggleFeatured(item, !feat)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition disabled:opacity-50 ${
                              feat
                                ? 'bg-amber-500 text-white hover:bg-amber-600'
                                : 'bg-slate-100 text-slate-700 hover:bg-amber-100 hover:text-amber-900 border border-slate-200'
                            }`}
                          >
                            {togglingKey === key ? 'Updating...' : feat ? '★ Featured (Click to Remove)' : '☆ Mark Featured'}
                          </button>
                        </td>

                        {section === 'featured' ? (
                          <>
                            <td className="px-3 py-2.5">
                              {feat ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min={1}
                                    max={9999}
                                    value={featuredCfg[key]?.priority ?? 100}
                                    onChange={(e) => updateFeaturedCfg(key, { priority: Math.max(1, Number(e.target.value) || 1) })}
                                    className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono text-slate-900"
                                    title="Lower number = higher priority"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => updateFeaturedCfg(key, { priority: Math.max(1, (featuredCfg[key]?.priority ?? 100) - 1) })}
                                    className="px-1.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold cursor-pointer"
                                    title="Move higher priority"
                                  >↑</button>
                                  <button
                                    type="button"
                                    onClick={() => updateFeaturedCfg(key, { priority: (featuredCfg[key]?.priority ?? 100) + 1 })}
                                    className="px-1.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold cursor-pointer"
                                    title="Move lower priority"
                                  >↓</button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">Featured only</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              {feat ? (
                                <div className="space-y-1.5 min-w-[200px]">
                                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                                    <label className="inline-flex items-center gap-1 cursor-pointer font-medium text-slate-700">
                                      <input
                                        type="checkbox"
                                        checked={featuredCfg[key]?.show_on_homepage ?? true}
                                        onChange={(e) => updateFeaturedCfg(key, { show_on_homepage: e.target.checked })}
                                      />
                                      Homepage Visible
                                    </label>
                                    <label className="inline-flex items-center gap-1 cursor-pointer font-medium text-slate-700">
                                      <input
                                        type="checkbox"
                                        checked={featuredCfg[key]?.show_badge ?? true}
                                        onChange={(e) => updateFeaturedCfg(key, { show_badge: e.target.checked })}
                                      />
                                      Show Badge
                                    </label>
                                  </div>
                                  <input
                                    type="text"
                                    maxLength={40}
                                    value={featuredCfg[key]?.badge_label ?? 'Featured'}
                                    onChange={(e) => updateFeaturedCfg(key, { badge_label: e.target.value })}
                                    placeholder="Badge label (e.g. Featured)"
                                    className="w-full rounded-lg border border-slate-300 px-2 py-1 text-[11px] text-slate-800"
                                  />
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">Mark Featured to manage visibility</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap gap-1">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${vMode === 'manual' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                  Views: {vMode.toUpperCase()} ({displayedViews.toLocaleString('en-IN')} / real {actualViews.toLocaleString('en-IN')})
                                </span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${rMode === 'manual' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                  Reviews: {rMode.toUpperCase()} ({displayedReviews.toLocaleString('en-IN')} / real {actualReviews.toLocaleString('en-IN')})
                                </span>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-3 py-2.5 space-y-1.5 min-w-[230px]">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className={`px-1.5 py-0.5 rounded font-bold ${vMode === 'manual' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                  Active: {vMode.toUpperCase()} ({displayedViews.toLocaleString('en-IN')})
                                </span>
                                <span className="text-slate-500 font-mono">Actual: {actualViews.toLocaleString('en-IN')}</span>
                              </div>
                              {feat ? (
                                <div className="flex items-center gap-1.5">
                                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                                    <button
                                      type="button"
                                      onClick={() => setCountMode(item, 'views_mode', 'dynamic')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        ov.views_mode !== 'manual' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                                      }`}
                                    >
                                      Dynamic
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCountMode(item, 'views_mode', 'manual')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        ov.views_mode === 'manual' ? 'bg-blue-600 text-white' : 'text-slate-600'
                                      }`}
                                    >
                                      Manual
                                    </button>
                                  </div>
                                  {ov.views_mode === 'manual' && (
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      pattern="[0-9]*"
                                      value={ov.views}
                                      onFocus={(e) => e.currentTarget.select()}
                                      onChange={(e) => setField(item, 'views', e.target.value)}
                                      placeholder="Enter count"
                                      aria-label={`Manual views for ${item.name}`}
                                      className="w-28 px-2.5 py-1 rounded-lg border border-blue-400 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                                    />
                                  )}
                                </div>
                              ) : (
                                <div className="text-[11px] text-slate-400 italic">Locked to Dynamic (Featured only)</div>
                              )}
                            </td>

                            <td className="px-3 py-2.5 space-y-1.5 min-w-[230px]">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className={`px-1.5 py-0.5 rounded font-bold ${rMode === 'manual' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                  Active: {rMode.toUpperCase()} ({displayedReviews.toLocaleString('en-IN')})
                                </span>
                                <span className="text-slate-500 font-mono">Actual: {actualReviews.toLocaleString('en-IN')}</span>
                              </div>
                              {feat ? (
                                <div className="flex items-center gap-1.5">
                                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                                    <button
                                      type="button"
                                      onClick={() => setCountMode(item, 'reviews_mode', 'dynamic')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        ov.reviews_mode !== 'manual' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                                      }`}
                                    >
                                      Dynamic
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCountMode(item, 'reviews_mode', 'manual')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        ov.reviews_mode === 'manual' ? 'bg-blue-600 text-white' : 'text-slate-600'
                                      }`}
                                    >
                                      Manual
                                    </button>
                                  </div>
                                  {ov.reviews_mode === 'manual' && (
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      pattern="[0-9]*"
                                      value={ov.reviews_count}
                                      onFocus={(e) => e.currentTarget.select()}
                                      onChange={(e) => setField(item, 'reviews_count', e.target.value)}
                                      placeholder="Enter count"
                                      aria-label={`Manual reviews for ${item.name}`}
                                      className="w-28 px-2.5 py-1 rounded-lg border border-blue-400 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                                    />
                                  )}
                                </div>
                              ) : (
                                <div className="text-[11px] text-slate-400 italic">Locked to Dynamic (Featured only)</div>
                              )}
                            </td>

                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              {feat ? (
                                <button
                                  type="button"
                                  disabled={savingKey === key}
                                  onClick={() => void saveSingle(item)}
                                  className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                                >
                                  {savingKey === key ? 'Saving...' : 'Save'}
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">Dynamic</span>
                              )}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                  {visibleRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No institutions matched this filter. Switch to <b>All DB ({stats.total})</b> to browse every institution.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {filtered.length > PAGE_SIZE && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-slate-500">
                Showing {showAllRows ? filtered.length : visibleRows.length} of {filtered.length} matching institutions
              </span>
              <div className="flex items-center gap-2">
                {!showAllRows && (
                  <>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      Prev
                    </button>
                    <span className="font-semibold text-slate-700">
                      Page {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowAllRows((v) => !v)}
                  className="px-2.5 py-1 rounded-lg border border-blue-200 text-blue-700 font-semibold cursor-pointer"
                >
                  {showAllRows ? 'Paginate (50/page)' : `Show All (${filtered.length})`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: Separate Review Content Management */}
      {section === 'reviews' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Actual Review Records Manager (Decoupled from Display Counts)</h3>
              <p className="text-xs text-slate-500">
                Add, edit, approve, reject, or delete real student &amp; parent reviews. Display-count changes never modify these records.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadReviews()}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                ↻ Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingReviewId(null);
                  setRvForm({
                    targetKey: reviewFilterKey || (allItems[0] ? `${allItems[0].kind}:${allItems[0].id}` : ''),
                    reviewer_name: '',
                    reviewer_role: 'Student',
                    rating: '5',
                    title: '',
                    comment: '',
                    pros: '',
                    status: 'approved',
                  });
                  setShowReviewForm(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                + Add Review
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={reviewFilterKey}
              onChange={(e) => setReviewFilterKey(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white max-w-xs"
            >
              <option value="">All Institutions ({allItems.length})</option>
              {allItems.map((item) => (
                <option key={`${item.kind}:${item.id}`} value={`${item.kind}:${item.id}`}>
                  [{item.kind === 'boarding_school' ? 'School' : 'College'}] {item.name} ({item.city})
                </option>
              ))}
            </select>
            <select
              value={reviewStatusFilter}
              onChange={(e) => setReviewStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
            <input
              value={reviewSearch}
              onChange={(e) => setReviewSearch(e.target.value)}
              placeholder="Search reviewer, institution, comment..."
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
            />
          </div>

          {showReviewForm && (
            <form onSubmit={handleSaveReview} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-950">
                  {editingReviewId ? `Edit Review #${editingReviewId}` : 'Add New Review'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowReviewForm(false);
                    setEditingReviewId(null);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {!editingReviewId && (
                  <select
                    required
                    value={rvForm.targetKey}
                    onChange={(e) => setRvForm((p) => ({ ...p, targetKey: e.target.value }))}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                  >
                    <option value="">Select institution...</option>
                    {allItems.map((item) => (
                      <option key={`${item.kind}:${item.id}`} value={`${item.kind}:${item.id}`}>
                        [{item.kind === 'boarding_school' ? 'School' : 'College'}] {item.name}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  required
                  value={rvForm.reviewer_name}
                  onChange={(e) => setRvForm((p) => ({ ...p, reviewer_name: e.target.value }))}
                  placeholder="Reviewer Name"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <select
                  value={rvForm.reviewer_role}
                  onChange={(e) => setRvForm((p) => ({ ...p, reviewer_role: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  <option value="Current Student">Current Student</option>
                  <option value="Alumni">Alumni</option>
                  <option value="Parent">Parent</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step={0.5}
                  required
                  value={rvForm.rating}
                  onChange={(e) => setRvForm((p) => ({ ...p, rating: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <input
                  value={rvForm.title}
                  onChange={(e) => setRvForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Headline"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <select
                  value={rvForm.status}
                  onChange={(e) => setRvForm((p) => ({ ...p, status: e.target.value as 'approved' | 'pending' | 'rejected' }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <input
                value={rvForm.pros}
                onChange={(e) => setRvForm((p) => ({ ...p, pros: e.target.value }))}
                placeholder="Likes / Highlights (optional)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <textarea
                required
                rows={3}
                value={rvForm.comment}
                onChange={(e) => setRvForm((p) => ({ ...p, comment: e.target.value }))}
                placeholder="Review comment..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <button
                type="submit"
                disabled={rvBusy}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {rvBusy ? 'Saving...' : editingReviewId ? 'Update Review' : 'Save Review'}
              </button>
            </form>
          )}

          {reviewsLoading ? (
            <div className="py-10 text-center text-xs text-slate-500">Loading review records...</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 text-left">
                  <tr>
                    <th className="px-3 py-2.5">Institution &amp; Reviewer</th>
                    <th className="px-3 py-2.5">Rating</th>
                    <th className="px-3 py-2.5">Review Content</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReviews.map((rv) => (
                    <tr key={rv.id} className="hover:bg-slate-50/60 align-top">
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{rv.institution_name || 'Institution'}</div>
                        <div className="text-[11px] text-slate-500">
                          {rv.reviewer_name} · {rv.reviewer_role || 'Student'}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-bold text-amber-600 whitespace-nowrap">★ {rv.rating}</td>
                      <td className="px-3 py-2.5 max-w-md">
                        {rv.title && <div className="font-semibold text-slate-800">{rv.title}</div>}
                        <div className="text-slate-600 line-clamp-2">{rv.comment}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            rv.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rv.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {rv.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5">
                        {rv.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => void handleReviewAction(rv, 'approve')}
                            className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {rv.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => void handleReviewAction(rv, 'reject')}
                            className="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold cursor-pointer"
                          >
                            Hide
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReviewId(rv.id);
                            setRvForm({
                              targetKey: rv.boarding_school
                                ? `boarding_school:${rv.boarding_school}`
                                : rv.college
                                  ? `college:${rv.college}`
                                  : '',
                              reviewer_name: rv.reviewer_name || '',
                              reviewer_role: rv.reviewer_role || 'Student',
                              rating: String(rv.rating || 5),
                              title: rv.title || '',
                              comment: rv.comment || '',
                              pros: rv.pros || '',
                              status: rv.status,
                            });
                            setShowReviewForm(true);
                          }}
                          className="px-2 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReviewAction(rv, 'delete')}
                          className="px-2 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredReviews.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No review records found for this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
