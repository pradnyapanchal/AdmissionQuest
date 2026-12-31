'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getStoredUser, PortalUser, setAuthSession } from '@/lib/api';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import { DataActionsBar } from '@/components/DataActionsBar';
import { ImportantDatesPanel } from '@/components/student/ImportantDatesPanel';
import { pushPanelNotification } from '@/components/NotificationBell';
import { AccountSecurityCard } from '@/components/shared/AccountSecurityCard';

export type StudentSection =
  | 'overview'
  | 'profile'
  | 'children'
  | 'saved'
  | 'compare'
  | 'basket'
  | 'apply'
  | 'applications'
  | 'offers'
  | 'visits'
  | 'documents'
  | 'counselling'
  | 'enquiries'
  | 'calendar'
  | 'reviews'
  | 'notifications'
  | 'support'
  | 'appearance';

export function StudentWorkspace({ section }: { section: StudentSection }) {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [saved, setSaved] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (msg) {
      pushPanelNotification('Student Portal', msg);
      setMsg('');
    }
  }, [msg]);

  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'enquiry', message: '' });
  const [applyForm, setApplyForm] = useState({ kind: 'college' as 'college' | 'boarding_school', institutionId: '', institution_name: '', course_or_grade: '', applicant_name: '', applicant_phone: '' });
  const [applySearch, setApplySearch] = useState('');
  const [applyInstResults, setApplyInstResults] = useState<Array<{ id: number; name: string; city?: string; state?: string }>>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [visitForm, setVisitForm] = useState({ kind: 'college' as 'college' | 'boarding_school', institutionId: '', visit_date: '', notes: '' });
  const [docsStore, setDocsStore] = useState<{ checklist: Record<string, boolean>; files: any[] }>({ checklist: {}, files: [] });
  const [docUploadForm, setDocUploadForm] = useState({ doc_type: 'Marksheet / Report Card', title: '', file_url: '' });
  const [docBusy, setDocBusy] = useState(false);
  const [followupDrafts, setFollowupDrafts] = useState<Record<number, string>>({});
  const [followupBusyId, setFollowupBusyId] = useState<number | null>(null);
  const [reviewForm, setReviewForm] = useState({
    kind: 'college' as 'college' | 'boarding_school',
    institutionId: '',
    institutionName: '',
    title: '',
    rating: 5,
    comment: '',
  });
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewInstResults, setReviewInstResults] = useState<Array<{ id: number; name: string; city?: string; state?: string }>>([]);
  const [reviewErr, setReviewErr] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  useEffect(() => {
    if (section !== 'reviews' && section !== 'apply') return;
    const isApply = section === 'apply';
    const targetKind = isApply ? applyForm.kind : reviewForm.kind;
    const queryTxt = isApply ? applySearch : reviewSearch;
    const t = setTimeout(async () => {
      try {
        const ep = targetKind === 'boarding_school' ? '/boarding-schools/' : '/colleges/';
        const q = queryTxt.trim() ? `&search=${encodeURIComponent(queryTxt.trim())}` : '';
        const res = await api.get(`${ep}?page_size=12${q}`);
        const list = (Array.isArray(res.data) ? res.data : res.data?.results || []).map((x: any) => ({
          id: x.id,
          name: x.name,
          city: x.city,
          state: x.state,
        }));
        if (isApply) setApplyInstResults(list);
        else setReviewInstResults(list);
      } catch {
        if (isApply) setApplyInstResults([]);
        else setReviewInstResults([]);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [section, reviewForm.kind, reviewSearch, applyForm.kind, applySearch]);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    city: '',
    state: '',
    target_category: 'engineering',
    current_school: '',
    current_class: '',
    current_board: '',
    academic_score: '',
    preferred_class: '',
    preferred_board: '',
    preferred_location: '',
    admission_requirements: '',
    comm_email: true,
    comm_sms: true,
    comm_whatsapp: true,
  });
  const [themeAccent, setThemeAccent] = useState('aq-navy-royal');
  const [children, setChildren] = useState<any[]>([]);
  const [eligibility, setEligibility] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [childForm, setChildForm] = useState({ name: '', age: '', gender: 'male', current_class: 'Class 12', stream: 'engineering', target_board_or_exam: '', percentage_or_score: '' });
  const [editingChildId, setEditingChildId] = useState<number | null>(null);
  const [selectedBasketIds, setSelectedBasketIds] = useState<number[]>([]);

  const STUDENT_THEME_PRESETS = [
    { id: 'aq-navy-royal', name: 'AdmissionQuest Navy & Royal Blue', accent: '#2563eb', bg: '#050e24', card: '#071633', font: '#f8fafc' },
    { id: 'gurukul-heritage', name: 'Gurukul Heritage & Gold', accent: '#d97706', bg: '#16110a', card: '#221a10', font: '#fef3c7' },
    { id: 'tuscan-sandalwood', name: 'Tuscan Brown & Sandalwood', accent: '#b45309', bg: '#1c1512', card: '#29201b', font: '#fde68a' },
    { id: 'emerald-ivy', name: 'Emerald Ivy League', accent: '#10b981', bg: '#041a14', card: '#07271e', font: '#ecfdf5' },
    { id: 'super-light-purple', name: 'Super Light Purple', accent: '#7c3aed', bg: '#16102b', card: '#211842', font: '#f5f3ff' },
    { id: 'midnight-slate', name: 'Midnight Slate', accent: '#38bdf8', bg: '#0f172a', card: '#1e293b', font: '#f1f5f9' },
  ];

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || d?.items || []);
  const CACHE_KEY = 'aq_student_cache_v1';

  async function loadAll() {
    try {
      const [sRes, aRes, lRes, rRes, tRes, nRes, cRes, eRes, oRes, vRes, dRes] = await Promise.all([
        api.get('/saved/').catch(() => ({ data: [] })),
        api.get('/applications/').catch(() => ({ data: [] })),
        api.get('/leads/').catch(() => ({ data: [] })),
        api.get('/reviews/').catch(() => ({ data: [] })),
        api.get('/auth/tickets/').catch(() => ({ data: [] })),
        api.get('/auth/notifications/').catch(() => ({ data: [] })),
        api.get('/parent/children/').catch(() => ({ data: { items: [] } })),
        api.get('/parent/eligibility-check/').catch(() => ({ data: { results: [] } })),
        api.get('/parent/offers/').catch(() => ({ data: { items: [] } })),
        api.get('/visits/').catch(() => ({ data: [] })),
        api.get('/parent/documents/').catch(() => ({ data: { checklist: {}, files: [] } })),
      ]);
      const nextSaved = pick(sRes.data);
      const nextApps = pick(aRes.data);
      const nextLeads = pick(lRes.data);
      const nextReviews = pick(rRes.data);
      const nextTickets = pick(tRes.data);
      const nextNotifs = pick(nRes.data);
      const nextChildren = pick(cRes.data);
      const nextElig = eRes.data?.results || [];
      const nextOffers = pick(oRes.data);
      setVisits(pick(vRes.data));
      if (dRes?.data) setDocsStore({ checklist: dRes.data.checklist || {}, files: dRes.data.files || [] });

      setSaved(nextSaved);
      setApps(nextApps);
      setLeads(nextLeads);
      setReviews(nextReviews);
      setTickets(nextTickets);
      setNotifications(nextNotifs);
      setChildren(nextChildren);
      setEligibility(nextElig);
      setOffers(nextOffers);

      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            saved: nextSaved,
            apps: nextApps,
            leads: nextLeads,
            reviews: nextReviews,
            tickets: nextTickets,
            notifications: nextNotifs,
            children: nextChildren,
            eligibility: nextElig,
            offers: nextOffers,
          })
        );
      } catch { /* ignore quota */ }
    } catch { /* ignore */ }
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (Array.isArray(cached.saved)) setSaved(cached.saved);
        if (Array.isArray(cached.apps)) setApps(cached.apps);
        if (Array.isArray(cached.leads)) setLeads(cached.leads);
        if (Array.isArray(cached.reviews)) setReviews(cached.reviews);
        if (Array.isArray(cached.tickets)) setTickets(cached.tickets);
        if (Array.isArray(cached.notifications)) setNotifications(cached.notifications);
        if (Array.isArray(cached.children)) setChildren(cached.children);
        if (Array.isArray(cached.eligibility)) setEligibility(cached.eligibility);
        if (Array.isArray(cached.offers)) setOffers(cached.offers);
      }
    } catch { /* ignore */ }
    const u = getStoredUser();
    setUser(u);
    if (u) {
      const sp = u.student_profile || {};
      setProfileForm({
        name: u.name || '',
        phone: u.phone || '',
        city: u.city || '',
        state: u.state || '',
        target_category: u.target_category || 'engineering',
        current_school: sp.current_school || '',
        current_class: sp.current_class || '',
        current_board: sp.current_board || '',
        academic_score: sp.academic_score || '',
        preferred_class: sp.preferred_class || '',
        preferred_board: sp.preferred_board || '',
        preferred_location: sp.preferred_location || u.city || '',
        admission_requirements: sp.admission_requirements || '',
        comm_email: sp.comm_email !== undefined ? Boolean(sp.comm_email) : true,
        comm_sms: sp.comm_sms !== undefined ? Boolean(sp.comm_sms) : true,
        comm_whatsapp: sp.comm_whatsapp !== undefined ? Boolean(sp.comm_whatsapp) : true,
      });
      setApplyForm((prev) => ({
        ...prev,
        applicant_name: u.name || '',
        applicant_phone: u.phone || '',
      }));
    }
    loadAll();
    api
      .get('/auth/security-account/')
      .then((r) => {
        const preset = r.data?.appearance_prefs?.student_preset;
        if (preset) setThemeAccent(preset);
      })
      .catch(() => null);
    const id = setInterval(loadAll, 15000);
    window.addEventListener('focus', loadAll);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', loadAll);
    };
  }, [section]);

  async function handleDelete(endpoint: string, id: number, label: string) {
    if (!confirm(`Delete ${label} #${id}?`)) return;
    await api.delete(`${endpoint}${id}/`);
    setMsg(`${label} deleted.`);
    loadAll();
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await api.patch('/auth/profile/', profileForm);
    if (res.data) {
      const token = localStorage.getItem('aq_access_token') || '';
      setAuthSession({ access: token, user: res.data });
      setUser(res.data);
    }
    setMsg('Profile saved.');
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/auth/tickets/', ticketForm);
    setTicketForm({ subject: '', category: 'enquiry', message: '' });
    setMsg('Enquiry ticket sent straight to Super Admin!');
    loadAll();
  }

  async function handleApplySubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, any> = {
      course_or_grade: applyForm.course_or_grade,
      applicant_name: applyForm.applicant_name,
      applicant_phone: applyForm.applicant_phone,
    };
    if (applyForm.institutionId) {
      payload[applyForm.kind === 'boarding_school' ? 'boarding_school' : 'college'] = Number(applyForm.institutionId);
    } else if (applyForm.institution_name.trim()) {
      payload.institution_name = applyForm.institution_name.trim();
    }
    await api.post('/applications/', payload);
    setApplyForm((prev) => ({ ...prev, institutionId: '', institution_name: '', course_or_grade: '' }));
    setApplySearch('');
    setMsg('Application submitted and linked to institution!');
    loadAll();
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewErr('');
    if (!reviewForm.comment.trim()) {
      setReviewErr('Please write your review comment.');
      return;
    }
    setReviewBusy(true);
    try {
      const activeU = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('aq_user') || 'null') : null;
      const reviewerName = activeU?.name || activeU?.username || activeU?.email || 'Verified Student';
      const payload: Record<string, any> = {
        reviewer_name: reviewerName,
        reviewer_role: 'Current Student',
        title: reviewForm.title.trim() || (reviewForm.institutionName ? `Review of ${reviewForm.institutionName}` : 'Student Review'),
        rating: Number(reviewForm.rating) || 5,
        comment: reviewForm.comment.trim(),
      };
      if (reviewForm.institutionId) {
        payload[reviewForm.kind === 'boarding_school' ? 'boarding_school' : 'college'] = Number(reviewForm.institutionId);
      }
      await api.post('/reviews/', payload);
      setReviewForm((prev) => ({ ...prev, institutionId: '', institutionName: '', title: '', rating: 5, comment: '' }));
      setReviewSearch('');
      setMsg('Review submitted! It is now visible below (pending Super Admin moderation).');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('aq:notify', { detail: { title: 'Review Submitted', body: payload.title, link: '/account/reviews' } }));
        window.dispatchEvent(new Event('aq:history-updated'));
      }
      loadAll();
    } catch (err: any) {
      const d = err?.response?.data;
      const firstErr = d && typeof d === 'object' ? Object.values(d).flat().find((v) => typeof v === 'string') : '';
      setReviewErr(d?.error || d?.detail || (firstErr as string) || 'Could not submit review. Please try again.');
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline text-[11px]">Dismiss</button>
        </div>
      )}

      {section === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Enquiries Submitted', val: leads.filter((l) => l.college || l.boarding_school || l.source === 'enquiry_page').length || leads.length, color: 'text-amber-400', href: '/account/enquiries' },
              { label: 'Counselling Requests', val: leads.length, color: 'text-violet-400', href: '/account/counselling' },
              { label: 'Saved Favourites', val: saved.length, color: 'text-cyan-400', href: '/account/saved' },
              { label: 'Applications', val: apps.length, color: 'text-emerald-400', href: '/account/applications' },
              { label: 'Unread Alerts', val: notifications.filter((n) => !n.is_read).length, color: 'text-rose-400', href: '/account/notifications' },
            ].map((k) => (
              <Link key={k.label} href={k.href} className="bg-[#071633] border border-blue-400/20 hover:border-cyan-400/50 rounded-xl p-4 transition block">
                <div className="text-[11px] text-slate-400">{k.label}</div>
                <div className={`text-xl font-bold mt-1 ${k.color}`}>{k.val}</div>
              </Link>
            ))}
          </div>

          <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4">
            <h2 className="text-xs font-bold text-white mb-2">Quick Actions</h2>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <Link href="/enquire" className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white font-bold">+ Submit School / College Enquiry</Link>
              <Link href="/engineering-colleges" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200">Engineering Colleges</Link>
              <Link href="/management-colleges" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200">Management Colleges</Link>
              <Link href="/boarding-schools" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200">Boarding Schools</Link>
              <Link href="/compare" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold">Compare Institutions</Link>
              <Link href="/account/apply" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">+ Apply Now</Link>
            </div>
          </div>

          {/* Recent Enquiry Activity & Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-white">Recent Enquiry Activity &amp; Status Updates</h2>
                <Link href="/account/enquiries" className="text-[11px] text-cyan-300 hover:underline font-semibold">View All &rarr;</Link>
              </div>
              {leads.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No enquiries submitted yet. <Link href="/enquire" className="text-cyan-300 underline">Submit an enquiry now &rarr;</Link>
                </p>
              ) : (
                leads.slice(0, 4).map((l) => (
                  <div key={l.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{l.college_name || l.boarding_school_name || l.stream_interest || 'Counselling Request'}</div>
                      <div className="text-[10px] text-slate-400">{l.created_at ? new Date(l.created_at).toLocaleDateString() : ''} · {l.city_preference || 'India'}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase shrink-0">{l.stage === 'new' ? 'Submitted' : l.stage}</span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-white">Notifications &amp; Admission Alerts</h2>
                <Link href="/account/notifications" className="text-[11px] text-cyan-300 hover:underline font-semibold">All Alerts &rarr;</Link>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400">All caught up! Updates on your enquiries and counselling requests appear here.</p>
              ) : (
                notifications.slice(0, 4).map((n) => (
                  <Link key={n.id} href={n.link || '/account/notifications'} className="block p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-cyan-500/40 text-xs">
                    <div className="font-semibold text-white flex items-center justify-between gap-2">
                      <span className="truncate">{n.title}</span>
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{n.body}</p>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Live Segregated Important Dates from ALL Schools & Colleges */}
          <ImportantDatesPanel compact maxItems={6} />
        </div>
      )}

      {(section === 'saved' || section === 'compare' || section === 'basket') && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">
              {section === 'compare' ? 'Compare Shortlisted Institutions' : section === 'basket' ? 'Application Basket & Batch Submit' : 'Saved Shortlist'} ({saved.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {section === 'basket' && saved.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    const ids = selectedBasketIds.length ? selectedBasketIds : saved.map((s) => s.id);
                    const res = await api.post('/parent/applications/batch-submit/', { saved_ids: ids });
                    setMsg(`Batch submitted ${res.data?.submitted_count || ids.length} application(s)!`);
                    setSelectedBasketIds([]);
                    loadAll();
                  }}
                  className="px-3 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Batch Submit ({selectedBasketIds.length || saved.length})
                </button>
              )}
              <DataActionsBar rows={saved} filename={`student_${section}`} title={section} onRefresh={loadAll} dark />
            </div>
          </div>
          {saved.length === 0 ? (
            <p className="text-xs text-slate-400">No institutions saved yet. Browse Engineering, Management, or Boarding Schools to shortlist.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {saved
                .filter((x) => (section === 'compare' ? x.in_compare : true))
                .map((item) => {
                  const elig = eligibility.find((e) => e.saved_id === item.id);
                  return (
                    <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-semibold text-white">{item.institution_name || 'Institution'}</div>
                          {section === 'basket' && (
                            <input
                              type="checkbox"
                              checked={selectedBasketIds.includes(item.id)}
                              onChange={(e) => setSelectedBasketIds((prev) => (e.target.checked ? [...prev, item.id] : prev.filter((id) => id !== item.id)))}
                            />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">{item.institution_city || 'India'}</div>
                        {elig && (
                          <div className={`mt-1.5 text-[10px] px-2 py-1 rounded ${elig.eligible ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                            {elig.eligible ? '✓ Eligible' : '⚠ Check Eligibility'}: {(elig.reasons || [])[0]}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <Link
                          href={`/enquire?type=${item.institution_kind || (item.boarding_school ? 'boarding_school' : 'college')}&slug=${encodeURIComponent(item.institution_slug || '')}&id=${item.college || item.boarding_school || ''}`}
                          className="px-2.5 py-1 rounded text-[10px] font-bold bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white"
                        >
                          Enquire &rarr;
                        </Link>
                        {item.institution_slug && (
                          <Link
                            href={getInstitutionProfilePath({
                              kind: item.institution_kind || (item.boarding_school ? 'boarding_school' : 'college'),
                              sections: item.sections || item.section,
                              slug: item.institution_slug,
                            })}
                            className="px-2 py-1 rounded text-[10px] bg-slate-800 text-slate-200 hover:text-white"
                          >
                            View
                          </Link>
                        )}
                        <button
                          onClick={async () => {
                            await api.patch(`/saved/${item.id}/`, { in_compare: !item.in_compare });
                            loadAll();
                          }}
                          className="px-2 py-1 rounded text-[10px] bg-slate-800 text-cyan-300 cursor-pointer"
                        >
                          {item.in_compare ? 'In Compare' : '+ Compare'}
                        </button>
                        <button onClick={() => handleDelete('/saved/', item.id, 'Saved Item')} className="px-2 py-1 rounded text-[10px] bg-rose-600/20 text-rose-300 cursor-pointer">
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {section === 'apply' && (
        <form onSubmit={handleApplySubmit} className="max-w-xl bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
          <h2 className="text-xs font-bold text-white">Submit Direct Application</h2>
          <div className="flex gap-1.5">
            {(['college', 'boarding_school'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setApplyForm((prev) => ({ ...prev, kind: k, institutionId: '', institution_name: '' }))}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  applyForm.kind === k
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                {k === 'college' ? 'College' : 'Boarding School'}
              </button>
            ))}
          </div>
          {applyForm.institution_name ? (
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-blue-950/60 border border-blue-500/40 text-xs text-cyan-200">
              <span className="truncate font-semibold">{applyForm.institution_name}</span>
              <button
                type="button"
                onClick={() => setApplyForm((prev) => ({ ...prev, institutionId: '', institution_name: '' }))}
                className="text-[11px] underline text-slate-300 ml-2 shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <input
                type="text"
                value={applySearch}
                onChange={(e) => setApplySearch(e.target.value)}
                placeholder={`Search ${applyForm.kind === 'boarding_school' ? 'boarding school' : 'college'} name...`}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
              {applyInstResults.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-700 bg-slate-950 divide-y divide-slate-800">
                  {applyInstResults.map((inst) => (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => setApplyForm((prev) => ({ ...prev, institutionId: String(inst.id), institution_name: inst.name }))}
                      className="w-full text-left px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-blue-600/25 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="truncate font-medium">{inst.name}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{inst.city || ''}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <input type="text" required value={applyForm.course_or_grade} onChange={(e) => setApplyForm({ ...applyForm, course_or_grade: e.target.value })} placeholder="Program / Grade (e.g. B.Tech CSE / MBA / Grade 9)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required value={applyForm.applicant_name} onChange={(e) => setApplyForm({ ...applyForm, applicant_name: e.target.value })} placeholder="Student Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <input type="tel" required value={applyForm.applicant_phone} onChange={(e) => setApplyForm({ ...applyForm, applicant_phone: e.target.value })} placeholder="Phone" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
          <button type="submit" disabled={!applyForm.institutionId && !applySearch.trim()} className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-semibold cursor-pointer disabled:opacity-50">
            Submit Application
          </button>
        </form>
      )}

      {section === 'applications' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">My Applications ({apps.length})</h2>
            <DataActionsBar rows={apps} filename="student_applications" title="My Applications" onRefresh={loadAll} dark />
          </div>
          {apps.length === 0 ? (
            <p className="text-xs text-slate-400">No applications yet.</p>
          ) : (
            <div className="space-y-2">
              {apps.map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">{a.institution_name}</div>
                    <div className="text-[11px] text-slate-400">{a.course_or_grade || a.program_name} &bull; {a.offer_note || 'In progress'}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase">{a.status}</span>
                    {a.status !== 'withdrawn' && (
                      <button
                        onClick={async () => {
                          await api.post(`/parent/applications/${a.id}/withdraw/`);
                          setMsg(`Application #${a.id} withdrawn.`);
                          loadAll();
                        }}
                        className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] cursor-pointer"
                      >
                        Withdraw
                      </button>
                    )}
                    <button onClick={() => handleDelete('/applications/', a.id, 'Application')} className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'offers' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">Admission Offers ({offers.length})</h2>
            <DataActionsBar rows={offers} filename="student_offers" title="Admission Offers" onRefresh={loadAll} dark />
          </div>
          {offers.length === 0 ? (
            <p className="text-xs text-slate-400">No admission offers received yet. Accepted or issued offers from Colleges &amp; Boarding Schools appear here.</p>
          ) : (
            <div className="space-y-2">
              {offers.map((o) => (
                <div key={o.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-white">{o.institution_name}</div>
                    <div className="text-[11px] text-slate-400">
                      {o.program_or_grade}
                      {o.fee_summary ? ` · Fees: ${o.fee_summary}` : ''}
                      {o.scholarship_note ? ` · ${o.scholarship_note}` : ''}
                      {o.expires_at ? ` · Respond by ${new Date(o.expires_at).toLocaleDateString('en-IN')}` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase ${o.status === 'accepted' ? 'bg-emerald-500/20 text-emerald-300' : o.status === 'declined' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {o.status}
                    </span>
                    {o.status === 'pending' && (
                      <>
                        <button
                          onClick={async () => {
                            await api.post(`/parent/offers/${o.id}/decide/`, { decision: 'accepted' });
                            setMsg(`Accepted offer from ${o.institution_name}!`);
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          onClick={async () => {
                            await api.post(`/parent/offers/${o.id}/decide/`, { decision: 'request_time' });
                            setMsg(`Extended offer deadline from ${o.institution_name} by 3 days.`);
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded bg-blue-600/30 text-cyan-200 text-[10px] font-semibold cursor-pointer"
                        >
                          +3 Days
                        </button>
                        <button
                          onClick={async () => {
                            await api.post(`/parent/offers/${o.id}/decide/`, { decision: 'declined' });
                            setMsg(`Declined offer from ${o.institution_name}.`);
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded bg-rose-600/30 text-rose-200 text-[10px] font-semibold cursor-pointer"
                        >
                          Decline
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'visits' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!visitForm.institutionId || !visitForm.visit_date) return;
              const payload: Record<string, any> = {
                visit_date: visitForm.visit_date,
                notes: visitForm.notes,
              };
              const item = saved.find((s) => String(s.college || s.boarding_school) === visitForm.institutionId);
              if (item?.boarding_school) payload.boarding_school = item.boarding_school;
              else if (item?.college) payload.college = item.college;
              else payload.college = Number(visitForm.institutionId);
              await api.post('/visits/', payload);
              setVisitForm((prev) => ({ ...prev, visit_date: '', notes: '' }));
              setMsg('Campus visit requested! Institution team notified.');
              loadAll();
            }}
            className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3 h-fit"
          >
            <h2 className="text-xs font-bold text-white">Book Campus Visit</h2>
            {saved.length === 0 ? (
              <p className="text-xs text-slate-400">
                Save an institution first from <Link href="/colleges" className="text-cyan-300 underline">Colleges</Link> or <Link href="/boarding-schools" className="text-cyan-300 underline">Boarding Schools</Link> to schedule a visit.
              </p>
            ) : (
              <>
                <select
                  required
                  value={visitForm.institutionId}
                  onChange={(e) => setVisitForm({ ...visitForm, institutionId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                >
                  <option value="">Select saved institution...</option>
                  {saved.map((s) => (
                    <option key={s.id} value={String(s.college || s.boarding_school)}>
                      {s.institution_name} ({s.city || 'India'})
                    </option>
                  ))}
                </select>
                <input
                  type="datetime-local"
                  required
                  value={visitForm.visit_date}
                  onChange={(e) => setVisitForm({ ...visitForm, visit_date: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
                <textarea
                  rows={2}
                  value={visitForm.notes}
                  onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })}
                  placeholder="Hostel tour / counselling notes..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
                <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer">
                  Schedule Campus Tour
                </button>
              </>
            )}
          </form>
          <div className="lg:col-span-2 bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-white">Scheduled Campus Visits ({visits.length})</h2>
              <DataActionsBar rows={visits} filename="student_visits" title="Campus Visits" onRefresh={loadAll} dark />
            </div>
            {visits.length === 0 ? (
              <p className="text-xs text-slate-400">No campus visits booked yet.</p>
            ) : (
              visits.map((v) => (
                <div key={v.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-white">{v.institution_name || 'Institution Visit'}</div>
                    <div className="text-[11px] text-slate-400">
                      {v.visit_date ? new Date(v.visit_date).toLocaleString('en-IN') : 'TBD'} {v.notes ? `· ${v.notes}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] uppercase bg-blue-500/20 text-blue-300">{v.status}</span>
                    {v.status !== 'cancelled' && v.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/visits/${v.id}/`, { status: 'cancelled' });
                          setMsg('Campus visit cancelled.');
                          loadAll();
                        }}
                        className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {section === 'documents' && (
        <div className="space-y-4">
          <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
            <h2 className="text-xs font-bold text-white">Admission Document Readiness Checklist (Saved in Account)</h2>
            <div className="divide-y divide-slate-800 text-xs">
              {[
                { key: 'id_proof', label: 'Aadhaar / Student Photo ID & Birth Certificate' },
                { key: 'marksheet', label: 'Latest Academic Marksheet / Transcript / Entrance Scorecard' },
                { key: 'transfer_cert', label: 'Transfer / Migration Certificate (TC)' },
                { key: 'photos', label: 'Passport-Size Student & Guardian Photographs' },
                { key: 'medical', label: 'Medical & Fitness Certificate (Boarding / Hostel)' },
              ].map((doc) => {
                const checked = Boolean(docsStore.checklist?.[doc.key]);
                return (
                  <label key={doc.key} className="flex items-center gap-3 py-2.5 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={async () => {
                        const res = await api.post('/parent/documents/', { toggle_key: doc.key });
                        if (res.data) setDocsStore({ checklist: res.data.checklist || {}, files: res.data.files || [] });
                      }}
                    />
                    <span className={checked ? 'line-through text-slate-500' : ''}>{doc.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
            <h2 className="text-xs font-bold text-white">Uploaded Document Vault ({docsStore.files.length})</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!docUploadForm.file_url.trim()) return;
                setDocBusy(true);
                try {
                  const res = await api.post('/parent/documents/', docUploadForm);
                  if (res.data) setDocsStore({ checklist: res.data.checklist || {}, files: res.data.files || [] });
                  setDocUploadForm({ doc_type: 'Marksheet / Report Card', title: '', file_url: '' });
                  setMsg('Document saved to your vault.');
                } finally {
                  setDocBusy(false);
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              <select
                value={docUploadForm.doc_type}
                onChange={(e) => setDocUploadForm({ ...docUploadForm, doc_type: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              >
                <option>Marksheet / Report Card</option>
                <option>ID / Birth Certificate</option>
                <option>Entrance Scorecard</option>
                <option>Transfer Certificate</option>
                <option>Photo / Other</option>
              </select>
              <input
                type="text"
                value={docUploadForm.title}
                onChange={(e) => setDocUploadForm({ ...docUploadForm, title: e.target.value })}
                placeholder="Document title (e.g. Class 12 CBSE Marksheet)"
                className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
              <div className="flex gap-2">
                <input
                  type="url"
                  required
                  value={docUploadForm.file_url}
                  onChange={(e) => setDocUploadForm({ ...docUploadForm, file_url: e.target.value })}
                  placeholder="Document URL or upload..."
                  className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
                <button type="submit" disabled={docBusy} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold shrink-0 cursor-pointer">
                  {docBusy ? '...' : 'Save'}
                </button>
              </div>
            </form>
            <div className="space-y-2">
              {docsStore.files.map((f) => (
                <div key={f.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{f.title} <span className="text-[10px] text-cyan-300">[{f.doc_type}]</span></div>
                    <a href={f.file_url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-cyan-400 hover:underline truncate block">{f.file_url}</a>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await api.delete(`/parent/documents/?id=${encodeURIComponent(f.id)}`);
                      if (res.data) setDocsStore({ checklist: res.data.checklist || {}, files: res.data.files || [] });
                    }}
                    className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px] cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {(section === 'counselling' || section === 'enquiries') && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">
                {section === 'enquiries' ? `My Enquiries — Lead Tracking (${leads.length})` : `Counselling Requests & Updates (${leads.length})`}
              </h2>
              <p className="text-[11px] text-slate-400">
                Track submission date, live status updates, and official responses from schools &amp; counsellors.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <DataActionsBar rows={leads} filename={`student_${section}`} title={section} onRefresh={loadAll} dark />
              <Link href="/enquire" className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-[11px] font-bold">+ Submit School Enquiry</Link>
              <Link href="/counselling" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-semibold">+ Book Counselling</Link>
            </div>
          </div>
          {leads.length === 0 ? (
            <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
              <p className="text-xs text-slate-300 font-semibold">No {section === 'enquiries' ? 'enquiries' : 'counselling requests'} submitted yet.</p>
              <Link href={section === 'enquiries' ? '/enquire' : '/counselling'} className="inline-block px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold">
                {section === 'enquiries' ? 'Submit Your First Enquiry →' : 'Request Free Counselling →'}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {leads.map((l) => {
                const instName = l.college_name || l.boarding_school_name || l.stream_interest || 'General Counselling';
                const instHref = l.boarding_school_slug
                  ? `/boarding-school/${l.boarding_school_slug}`
                  : l.college_slug
                  ? getInstitutionProfilePath({ kind: 'college', sections: l.sections || l.stream_interest, slug: l.college_slug })
                  : null;
                const stageKey = String(l.stage || 'new').toLowerCase();
                const stageSteps = [
                  { k: 'new', label: 'Submitted' },
                  { k: 'contacted', label: 'Contacted' },
                  { k: 'counselled', label: 'In Progress' },
                  { k: 'applied', label: 'Applied' },
                  { k: 'enrolled', label: 'Resolved' },
                ];
                const stepIdx =
                  stageKey === 'enrolled' || stageKey === 'resolved' ? 4 :
                  stageKey === 'applied' ? 3 :
                  stageKey === 'counselled' || stageKey === 'in_progress' || stageKey === 'qualified' ? 2 :
                  stageKey === 'contacted' ? 1 : 0;
                const statusLabel =
                  stageKey === 'new' ? 'Submitted' :
                  stageKey === 'contacted' ? 'Contacted' :
                  stageKey === 'counselled' || stageKey === 'in_progress' ? 'In Progress' :
                  stageKey === 'enrolled' || stageKey === 'resolved' ? 'Resolved' :
                  stageKey.replace('_', ' ');
                return (
                  <div key={l.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white text-sm">{instName}</span>
                          {instHref && (
                            <Link href={instHref} className="text-[11px] text-cyan-300 hover:underline">
                              View Profile &rarr;
                            </Link>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Submitted {l.created_at ? new Date(l.created_at).toLocaleString() : 'Recently'} &bull; {l.stream_interest} &bull; {l.city_preference || 'India'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 border border-blue-400/30 text-blue-200 uppercase">
                          {statusLabel}
                        </span>
                        <button onClick={() => handleDelete('/leads/', l.id, 'Enquiry')} className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px] cursor-pointer">
                          Delete
                        </button>
                      </div>
                    </div>

                    {/* 5-Stage Visual Progress */}
                    <div className="grid grid-cols-5 gap-1.5 text-center">
                      {stageSteps.map((st, idx) => (
                        <div key={st.k} className="space-y-1">
                          <div className={`h-1.5 rounded-full ${idx <= stepIdx ? 'bg-cyan-400' : 'bg-slate-800'}`} />
                          <div className={`text-[9px] font-semibold ${idx <= stepIdx ? 'text-cyan-200' : 'text-slate-500'}`}>{st.label}</div>
                        </div>
                      ))}
                    </div>

                    {l.message && (
                      <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300">
                        <span className="font-bold text-slate-200">Your Enquiry: </span>
                        {l.message}
                      </div>
                    )}

                    {l.notes && (
                      <div className="p-2.5 rounded-lg bg-blue-950/60 border border-blue-500/30 text-[11px] text-blue-100">
                        <span className="font-bold text-cyan-300">School / Counsellor Response: </span>
                        {l.notes}
                      </div>
                    )}

                    {Array.isArray(l.events) && l.events.length > 0 && (
                      <div className="border-t border-slate-800/80 pt-2 space-y-1">
                        <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Activity Timeline ({l.events.length})</div>
                        {l.events.slice(0, 4).map((ev: any) => (
                          <div key={ev.id} className="text-[11px] text-slate-300 flex items-center justify-between gap-2">
                            <span>• {ev.message || ev.event_type}</span>
                            <span className="text-[10px] text-slate-500 shrink-0">{ev.created_at ? new Date(ev.created_at).toLocaleDateString() : ''}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2 pt-1 border-t border-slate-800/80">
                      <input
                        type="text"
                        value={followupDrafts[l.id] || ''}
                        onChange={(e) => setFollowupDrafts((prev) => ({ ...prev, [l.id]: e.target.value }))}
                        placeholder="Send a follow-up message to school / counsellor..."
                        className="flex-1 px-2.5 py-1.5 text-[11px] rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                      <button
                        type="button"
                        disabled={followupBusyId === l.id || !(followupDrafts[l.id] || '').trim()}
                        onClick={async () => {
                          const text = (followupDrafts[l.id] || '').trim();
                          if (!text) return;
                          setFollowupBusyId(l.id);
                          try {
                            await api.post(`/leads/${l.id}/follow-up/`, { message: text });
                            setFollowupDrafts((prev) => ({ ...prev, [l.id]: '' }));
                            setMsg('Follow-up sent to institution!');
                            loadAll();
                          } finally {
                            setFollowupBusyId(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        {followupBusyId === l.id ? '...' : 'Reply'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {section === 'calendar' && <ImportantDatesPanel />}

      {section === 'reviews' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleReviewSubmit} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Write a Verified Review</h2>
            {reviewErr && (
              <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px]">
                {reviewErr}
              </div>
            )}
            <div className="flex gap-1.5">
              {(['college', 'boarding_school'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setReviewForm((prev) => ({ ...prev, kind: k, institutionId: '', institutionName: '' }))}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                    reviewForm.kind === k
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {k === 'college' ? 'College' : 'Boarding School'}
                </button>
              ))}
            </div>
            <div>
              {reviewForm.institutionName ? (
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-blue-950/60 border border-blue-500/40 text-xs text-cyan-200">
                  <span className="truncate font-semibold">{reviewForm.institutionName}</span>
                  <button
                    type="button"
                    onClick={() => setReviewForm((prev) => ({ ...prev, institutionId: '', institutionName: '' }))}
                    className="text-[11px] underline text-slate-300 ml-2 shrink-0"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                    placeholder={`Search ${reviewForm.kind === 'boarding_school' ? 'boarding school' : 'college'} name...`}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                  {reviewInstResults.length > 0 && (
                    <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-700 bg-slate-950 divide-y divide-slate-800">
                      {reviewInstResults.map((inst) => (
                        <button
                          key={inst.id}
                          type="button"
                          onClick={() => setReviewForm((prev) => ({ ...prev, institutionId: String(inst.id), institutionName: inst.name }))}
                          className="w-full text-left px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-blue-600/25 flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-medium">{inst.name}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">{inst.city || ''}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <input type="text" required value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} placeholder="Review headline" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <textarea rows={3} required value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} placeholder="Share your experience..." className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <button type="submit" disabled={reviewBusy} className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold">
              {reviewBusy ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
          <div className="md:col-span-2 bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-white">My Reviews ({reviews.length})</h2>
              <DataActionsBar rows={reviews} filename="student_reviews" title="My Reviews" onRefresh={loadAll} dark />
            </div>
            {reviews.map((r) => (
              <div key={r.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">{r.title} ({r.rating}&#9733;)</div>
                  <div className="text-[11px] text-slate-400">{r.comment}</div>
                </div>
                <button onClick={() => handleDelete('/reviews/', r.id, 'Review')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'notifications' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-white">Notifications ({notifications.length})</h2>
            <button
              onClick={async () => {
                setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
                await api.post('/auth/notifications/mark-all-read/');
                loadAll();
                pushPanelNotification('Notifications', 'All notifications marked as read');
              }}
              className="text-[11px] text-cyan-300 underline cursor-pointer"
            >
              Mark all read
            </button>
          </div>
          {notifications.map((n) => (
            <div key={n.id} className={`p-3 rounded-lg border text-xs flex items-start justify-between gap-2 ${n.is_read ? 'bg-slate-950 border-slate-800' : 'bg-blue-950/60 border-blue-500/40'}`}>
              <div className="min-w-0">
                <div className="font-semibold text-white">{n.title}</div>
                <div className="text-[11px] text-slate-400">{n.body}</div>
                {n.link && (
                  <Link href={n.link} className="inline-block mt-1 text-[11px] text-cyan-300 hover:underline">
                    Open details →
                  </Link>
                )}
              </div>
              {!n.is_read && (
                <button
                  type="button"
                  onClick={async () => {
                    setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
                    await api.post(`/auth/notifications/${n.id}/mark-read/`).catch(() => null);
                  }}
                  className="shrink-0 rounded border border-cyan-500/40 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/10 cursor-pointer"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {section === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleCreateTicket} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Enquiry Ticket (Direct to Super Admin)</h2>
            <input type="text" required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Subject" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <select value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
              <option value="enquiry">Admission Enquiry</option>
              <option value="fees">Fees &amp; Scholarship</option>
              <option value="technical">Account / Technical</option>
            </select>
            <textarea rows={3} required value={ticketForm.message} onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} placeholder="Your question goes directly to Super Admin..." className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <button type="submit" className="w-full py-2 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-semibold">
              Send Enquiry Ticket
            </button>
          </form>
          <div className="md:col-span-2 bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-white">My Enquiry Tickets ({tickets.length})</h2>
              <DataActionsBar rows={tickets} filename="student_tickets" title="Enquiry Tickets" onRefresh={loadAll} dark />
            </div>
            {tickets.map((t) => (
              <div key={t.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{t.subject}</span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-cyan-300 uppercase">{t.status}</span>
                    <button onClick={() => handleDelete('/auth/tickets/', t.id, 'Ticket')} className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">{t.message}</p>
                {t.admin_reply && <div className="p-2 rounded bg-blue-950/60 border border-blue-700/40 text-[11px] text-blue-200">Super Admin Reply: {t.admin_reply}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'profile' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveProfile} className="max-w-2xl bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white">Student Profile, Academics &amp; Preferences</h2>
              <p className="text-[11px] text-slate-400">All updates are saved permanently to your account and auto-fill enquiries.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Full Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Mobile Number" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} placeholder="City" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} placeholder="State" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <select value={profileForm.target_category} onChange={(e) => setProfileForm({ ...profileForm, target_category: e.target.value })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                <option value="engineering">Engineering Colleges</option>
                <option value="management">Management Colleges</option>
                <option value="boarding_school">Boarding Schools</option>
              </select>
              <input type="text" value={profileForm.current_school} onChange={(e) => setProfileForm({ ...profileForm, current_school: e.target.value })} placeholder="Current School / College" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.current_class} onChange={(e) => setProfileForm({ ...profileForm, current_class: e.target.value })} placeholder="Current Class / Qualification (e.g. Class 12)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.current_board} onChange={(e) => setProfileForm({ ...profileForm, current_board: e.target.value })} placeholder="Current Board / University (e.g. CBSE)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.academic_score} onChange={(e) => setProfileForm({ ...profileForm, academic_score: e.target.value })} placeholder="Score / Percentage / Exam Percentile" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.preferred_class} onChange={(e) => setProfileForm({ ...profileForm, preferred_class: e.target.value })} placeholder="Preferred Class / Course (e.g. B.Tech / Class 9)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.preferred_board} onChange={(e) => setProfileForm({ ...profileForm, preferred_board: e.target.value })} placeholder="Preferred Board / Stream" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={profileForm.preferred_location} onChange={(e) => setProfileForm({ ...profileForm, preferred_location: e.target.value })} placeholder="Preferred Location(s)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            </div>
            <textarea rows={2} value={profileForm.admission_requirements} onChange={(e) => setProfileForm({ ...profileForm, admission_requirements: e.target.value })} placeholder="Admission requirements, hostel/scholarship preferences, target session..." className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs text-slate-300">
              <div className="text-[11px] font-bold text-white">Communication Preferences</div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={profileForm.comm_email} onChange={(e) => setProfileForm({ ...profileForm, comm_email: e.target.checked })} />
                <span>Email notifications for enquiries, school responses &amp; admission deadlines</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={profileForm.comm_sms} onChange={(e) => setProfileForm({ ...profileForm, comm_sms: e.target.checked })} />
                <span>SMS / phone call updates from verified admissions officers</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={profileForm.comm_whatsapp} onChange={(e) => setProfileForm({ ...profileForm, comm_whatsapp: e.target.checked })} />
                <span>WhatsApp deadline alerts &amp; counselling reminders</span>
              </label>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">Save All Profile Changes</button>
              <button
                type="button"
                onClick={async () => {
                  const res = await api.get('/parent/privacy-download/');
                  const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `admissionquest-personal-data.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-4 py-2 rounded-lg border border-cyan-400/40 text-cyan-300 text-xs font-semibold cursor-pointer"
              >
                Download My Personal Data (JSON)
              </button>
            </div>
          </form>
          <div className="max-w-2xl">
            <AccountSecurityCard
              variant="dark"
              email={user?.email || ''}
              onEmailUpdated={(em) => setUser((prev) => (prev ? { ...prev, email: em } : prev))}
            />
          </div>
        </div>
      )}

      {section === 'children' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (editingChildId) {
                  await api.patch(`/parent/children/${editingChildId}/`, childForm);
                  setEditingChildId(null);
                  setMsg('Child / Student profile updated!');
                } else {
                  await api.post('/parent/children/', childForm);
                  setMsg('Child / Student profile added & checked for eligibility!');
                }
                setChildForm({ name: '', age: '', gender: 'male', current_class: 'Class 12', stream: 'engineering', target_board_or_exam: '', percentage_or_score: '' });
                loadAll();
              }}
              className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-white">
                  {editingChildId ? 'Edit Child / Student Profile' : 'Add Child / Student Profile (Colleges & Boarding Schools)'}
                </h2>
                {editingChildId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingChildId(null);
                      setChildForm({ name: '', age: '', gender: 'male', current_class: 'Class 12', stream: 'engineering', target_board_or_exam: '', percentage_or_score: '' });
                    }}
                    className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input required value={childForm.name} onChange={(e) => setChildForm({ ...childForm, name: e.target.value })} placeholder="Student Name" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                <input type="number" value={childForm.age} onChange={(e) => setChildForm({ ...childForm, age: e.target.value })} placeholder="Age (e.g. 14 or 18)" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                <select value={childForm.gender} onChange={(e) => setChildForm({ ...childForm, gender: e.target.value })} className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                <input value={childForm.current_class} onChange={(e) => setChildForm({ ...childForm, current_class: e.target.value })} placeholder="Class (e.g. Class 9, Class 12, Graduate)" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                <select value={childForm.stream} onChange={(e) => setChildForm({ ...childForm, stream: e.target.value })} className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                  <option value="engineering">Engineering Colleges</option>
                  <option value="management">Management Colleges</option>
                  <option value="boarding">Boarding Schools</option>
                </select>
                <input type="text" value={childForm.target_board_or_exam} onChange={(e) => setChildForm({ ...childForm, target_board_or_exam: e.target.value })} placeholder="Target Board / Exam (e.g. CBSE, JEE)" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                <input type="number" step="0.1" value={childForm.percentage_or_score} onChange={(e) => setChildForm({ ...childForm, percentage_or_score: e.target.value })} placeholder="Score % (optional)" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white sm:col-span-2" />
              </div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                {editingChildId ? 'Save Changes' : '+ Add Child Profile'}
              </button>
            </form>

            <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-2.5">
              <h2 className="text-xs font-bold text-white">Saved Child Profiles ({children.length})</h2>
              {children.length === 0 ? (
                <p className="text-xs text-slate-400">Add a child profile to auto-check eligibility across your shortlisted Colleges &amp; Boarding Schools.</p>
              ) : (
                children.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-white">{c.name} {c.is_active && <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">Active</span>}</div>
                      <div className="text-[11px] text-slate-400">{c.current_class} · {c.stream} {c.age ? `· ${c.age} yrs` : ''}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingChildId(c.id);
                          setChildForm({
                            name: c.name || '',
                            age: c.age != null ? String(c.age) : '',
                            gender: c.gender || 'male',
                            current_class: c.current_class || 'Class 12',
                            stream: c.stream || 'engineering',
                            target_board_or_exam: c.target_board_or_exam || '',
                            percentage_or_score: c.percentage_or_score != null ? String(c.percentage_or_score) : '',
                          });
                        }}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] cursor-pointer"
                      >
                        Edit
                      </button>
                      {!c.is_active && (
                        <button
                          onClick={async () => {
                            await api.post('/parent/active-child/', { child_id: c.id });
                            setMsg(`Switched active profile to ${c.name}.`);
                            loadAll();
                          }}
                          className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] cursor-pointer"
                        >
                          Set Active
                        </button>
                      )}
                      <button
                        onClick={async () => {
                          await api.delete(`/parent/children/${c.id}/`);
                          loadAll();
                        }}
                        className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {eligibility.length > 0 && (
            <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-white">Automatic Eligibility Results for Basket Institutions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {eligibility.map((e, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs flex justify-between items-start gap-2">
                    <div>
                      <div className="font-semibold text-white">{e.institution_name}</div>
                      <div className="text-[11px] text-slate-400">{(e.reasons || []).join(' ')}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${e.eligible ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {e.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'appearance' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">Student &amp; Parent Portal Appearance Studio</h2>
            <p className="text-[11px] text-slate-400">Choose a rich theme preset — saved directly to your account.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {STUDENT_THEME_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={async () => {
                  setThemeAccent(p.id);
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('aq-student-theme-changed', { detail: p }));
                  }
                  await api.patch('/auth/security-account/', { appearance_prefs: { student_preset: p.id, ...p } }).catch(() => {});
                  setMsg(`Theme preset "${p.name}" saved.`);
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${themeAccent === p.id ? 'border-cyan-400 ring-2 ring-cyan-400/30' : 'border-slate-700 hover:border-slate-500'}`}
                style={{ backgroundColor: p.card, color: p.font }}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: p.accent }} />
                  <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: p.bg }} />
                  <span className="text-xs font-bold">{p.name}</span>
                </div>
                <div className="text-[10px] opacity-75">Accent {p.accent} · Surface {p.card}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
