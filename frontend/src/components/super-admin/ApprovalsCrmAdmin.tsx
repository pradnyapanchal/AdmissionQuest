'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';
import { ViewsAndReviewsPanel } from './ViewsAndReviewsPanel';
import { OtpChangeRequestsAdmin } from './OtpChangeRequestsAdmin';
import { pushPanelNotification } from '@/components/NotificationBell';

export const ApprovalsCrmAdmin: React.FC = () => {
  const [subTab, setSubTab] = useState<'registrations' | 'owner-changes' | 'history' | 'team' | 'reviews' | 'users' | 'tickets' | 'broadcasts' | 'audit'>('registrations');
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [ownerChanges, setOwnerChanges] = useState<any[]>([]);
  const [adminTeam, setAdminTeam] = useState<any[]>([]);
  const [permRequests, setPermRequests] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [inspectReg, setInspectReg] = useState<any | null>(null);
  const [inspectChange, setInspectChange] = useState<any | null>(null);
  const [changeDiff, setChangeDiff] = useState<any | null>(null);
  const [changeDiffLoading, setChangeDiffLoading] = useState(false);
  const [diffFilterMode, setDiffFilterMode] = useState<'changed' | 'all'>('changed');
  const [fieldDecisions, setFieldDecisions] = useState<Record<string, { status: 'approved' | 'rejected'; reason: string }>>({});
  const [savingDecisions, setSavingDecisions] = useState(false);
  const [rejectModal, setRejectModal] = useState<{ kind: 'reg' | 'change'; id: number; title: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Field-Level Approval Dashboard state
  const [fieldApprovals, setFieldApprovals] = useState<any[]>([]);
  const [fieldCounts, setFieldCounts] = useState<{ pending: number; approved: number; rejected: number; revision_requested: number; all: number }>({
    pending: 0,
    approved: 0,
    rejected: 0,
    revision_requested: 0,
    all: 0,
  });
  const [faTab, setFaTab] = useState<'pending' | 'approved' | 'rejected' | 'revision_requested' | 'all'>('pending');
  const [faSearch, setFaSearch] = useState('');
  const [faKind, setFaKind] = useState<'all' | 'boarding_school' | 'college'>('all');
  const [faSelectedIds, setFaSelectedIds] = useState<number[]>([]);
  const [faCollapsedGroups, setFaCollapsedGroups] = useState<Record<string, boolean>>({});
  const [faRemarksModal, setFaRemarksModal] = useState<{ ids: number[]; decision: 'rejected' | 'revision_requested'; title: string } | null>(null);
  const [faRemarksText, setFaRemarksText] = useState('');
  const [faBusy, setFaBusy] = useState(false);

  // Claim Request Additional Info modal
  const [infoModal, setInfoModal] = useState<{ id: number; title: string } | null>(null);
  const [infoMessage, setInfoMessage] = useState('');
  const [highlightClaimId, setHighlightClaimId] = useState<number | null>(null);

  const [staffForm, setStaffForm] = useState({ name: '', email: '', role_title: 'Content & SEO Editor', password: '', permissions: ['manage_seo', 'manage_blogs'] as string[] });
  const [bTitle, setBTitle] = useState('');
  const [bBody, setBBody] = useState('');
  const [bTarget, setBTarget] = useState('all');

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadAll() {
    try {
      const [reg, oc, fa, tm, pr, rev, usr, tkt, brd, aud] = await Promise.all([
        api.get('/auth/registrations/').catch(() => ({ data: [] })),
        api.get('/auth/owner-changes/').catch(() => ({ data: [] })),
        api.get('/auth/field-approvals/').catch(() => ({ data: { results: [], counts: {} } })),
        api.get('/auth/team-members/', { params: { scope: 'admin' } }).catch(() => ({ data: [] })),
        api.get('/auth/permission-requests/').catch(() => ({ data: [] })),
        api.get('/reviews/').catch(() => ({ data: [] })),
        api.get('/auth/users/').catch(() => ({ data: [] })),
        api.get('/auth/tickets/').catch(() => ({ data: [] })),
        api.get('/auth/broadcasts/').catch(() => ({ data: [] })),
        api.get('/auth/audit-logs/').catch(() => ({ data: [] })),
      ]);
      const regList = pick(reg.data);
      setRegistrations(regList);
      setOwnerChanges(pick(oc.data));
      setFieldApprovals(pick(fa.data));
      if (fa.data?.counts) {
        setFieldCounts({
          pending: Number(fa.data.counts.pending || 0),
          approved: Number(fa.data.counts.approved || 0),
          rejected: Number(fa.data.counts.rejected || 0),
          revision_requested: Number(fa.data.counts.revision_requested || 0),
          all: Number(fa.data.counts.all || 0),
        });
      }
      setAdminTeam(pick(tm.data));
      setPermRequests(pick(pr.data));
      setReviews(pick(rev.data));
      setUsers(pick(usr.data));
      setTickets(pick(tkt.data));
      setBroadcasts(pick(brd.data));
      setAuditLogs(pick(aud.data));
    } catch { /* ignore */ }
  }

  useEffect(() => {
    const applyDeepLink = (rawSearch: string) => {
      try {
        const sp = new URLSearchParams(rawSearch.includes('?') ? rawSearch.split('?')[1] : rawSearch);
        const sub = (sp.get('sub') || '').toLowerCase();
        const claimIdStr = sp.get('claimId') || sp.get('registrationId') || '';
        const instIdStr = sp.get('institutionId') || '';
        if (sub === 'changes' || sub === 'owner-changes' || sub === 'field-approvals' || instIdStr) {
          setSubTab('owner-changes');
          setFaTab('pending');
        } else if (sub === 'registrations' || claimIdStr) {
          setSubTab('registrations');
          const cid = Number(claimIdStr);
          if (cid > 0) setHighlightClaimId(cid);
        }
      } catch {}
    };

    if (typeof window !== 'undefined') {
      applyDeepLink(window.location.search);
    }

    const onAdminNav = (ev: Event) => {
      const link = (ev as CustomEvent<{ link?: string }>).detail?.link || '';
      if (link) {
        applyDeepLink(link);
        loadAll();
      }
    };

    loadAll();
    const id = setInterval(loadAll, 30000);
    window.addEventListener('focus', loadAll);
    window.addEventListener('aq-admin-navigate', onAdminNav);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', loadAll);
      window.removeEventListener('aq-admin-navigate', onAdminNav);
    };
  }, []);

  useEffect(() => {
    if (!highlightClaimId || registrations.length === 0) return;
    const match = registrations.find((r) => Number(r.id) === highlightClaimId);
    if (match) {
      setInspectReg(match);
      setHighlightClaimId(null);
    }
  }, [highlightClaimId, registrations]);

  async function handleRequestRegInfo(id: number, messageText: string) {
    if (!messageText.trim()) {
      setErr('Please enter what additional information is needed.');
      return;
    }
    setErr('');
    setMsg('');
    setActionBusyId(`reg-${id}`);
    try {
      await api.post(`/auth/registrations/${id}/request-info/`, {
        message: messageText.trim(),
        remarks: messageText.trim(),
      });
      setMsg(`Additional information requested from owner for Claim / Registration #${id}.`);
      setInfoModal(null);
      setInfoMessage('');
      loadAll();
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.response?.data?.detail || 'Could not send info request.');
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleDecideFields(ids: number[], decision: 'approved' | 'rejected' | 'revision_requested', remarks = '') {
    if (!ids.length) return;
    if ((decision === 'rejected' || decision === 'revision_requested') && !remarks.trim()) {
      setErr('Please provide admin remarks when rejecting or requesting revision.');
      return;
    }
    setFaBusy(true);
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/auth/field-approvals/decide/', {
        ids,
        decision,
        remarks: remarks.trim(),
      });
      const label = decision === 'approved' ? 'approved & saved permanently' : decision === 'rejected' ? 'rejected' : 'marked for revision';
      setMsg(`${res.data?.updated_count || ids.length} field(s) ${label}. Owner has been notified.`);
      setFaSelectedIds((prev) => prev.filter((x) => !ids.includes(x)));
      setFaRemarksModal(null);
      setFaRemarksText('');
      loadAll();
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.response?.data?.detail || 'Could not process field approval decision.');
    } finally {
      setFaBusy(false);
    }
  }

  async function handleDelete(endpoint: string, id: number, label: string) {
    if (!confirm(`Delete ${label} #${id}?`)) return;
    setErr('');
    setMsg('');
    try {
      await api.delete(`${endpoint}${id}/`);
      setMsg(`${label} #${id} deleted.`);
      loadAll();
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.response?.data?.detail || `Could not delete ${label} #${id}.`);
    }
  }

  async function handleClearAuditLogs() {
    if (!confirm('Clear ALL audit logs?')) return;
    await api.post('/auth/audit-logs/clear-all/');
    setMsg('Audit logs cleared.');
    loadAll();
  }

  async function handleApproveReg(id: number, action: 'approve' | 'reject' | 'revert', reasonText = '') {
    setErr('');
    setMsg('');
    setActionBusyId(`reg-${id}`);
    try {
      if (action === 'reject') {
        await api.post(`/auth/registrations/${id}/reject/`, { reason: reasonText.trim() });
        setMsg(`Registration #${id} rejected.${reasonText.trim() ? ` Reason: ${reasonText.trim()}` : ''}`);
      } else if (action === 'revert') {
        await api.post(`/auth/registrations/${id}/revert/`, {});
        setMsg(`Registration #${id} reverted to pending.`);
      } else {
        const res = await api.post(`/auth/registrations/${id}/approve/`);
        const er = res.data?.email_result;
        const emailNote = res.data?.email_notified || er?.sent
          ? ' Congratulations email sent via Brevo!'
          : er?.mode === 'dev_fallback'
            ? ' (BREVO_API_KEY is not set on Render server.)'
            : er?.error
              ? ` (Email error: ${er.error})`
              : ' (Email not sent.)';
        setMsg(`Registration #${id} approved!${emailNote}`);
      }
      loadAll();
    } catch (e: any) {
      const detail = e?.response?.data?.error || e?.response?.data?.detail || (e?.response?.data ? JSON.stringify(e.response.data) : e?.message);
      setErr(`Action "${action}" failed for Registration #${id}${e?.response?.status ? ` (HTTP ${e.response.status})` : ''}: ${detail || 'Unknown error'}`);
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleOwnerChange(id: number, action: 'approve' | 'reject' | 'revert', reasonText = '') {
    setErr('');
    setMsg('');
    setActionBusyId(`chg-${id}`);
    try {
      if (action === 'reject') {
        await api.post(`/auth/owner-changes/${id}/reject/`, { reason: reasonText.trim() });
        setMsg(`Owner change request #${id} rejected.`);
      } else if (action === 'revert') {
        await api.post(`/auth/owner-changes/${id}/revert/`, { note: 'Reverted by Super Admin' });
        setMsg(`Owner change request #${id} reverted to pending.`);
      } else {
        await api.post(`/auth/owner-changes/${id}/approve/`);
        setMsg(`Owner change request #${id} approved & published!`);
      }
      loadAll();
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.response?.data?.detail || `Action "${action}" failed for Change #${id}.`);
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleReviewAction(id: number, statusVal: string) {
    await api.patch(`/reviews/${id}/`, { status: statusVal });
    setMsg(`Review #${id} marked ${statusVal}.`);
    loadAll();
  }

  async function handleTicketReply(id: number) {
    const reply = prompt('Enter admin reply:');
    if (!reply) return;
    await api.patch(`/auth/tickets/${id}/`, { admin_reply: reply, status: 'resolved' });
    setMsg('Ticket resolved & replied.');
    loadAll();
  }

  async function handleSendBroadcast(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/auth/broadcasts/', { title: bTitle, body: bBody, target_role: bTarget });
    setBTitle('');
    setBBody('');
    setMsg('Broadcast sent to users.');
    loadAll();
  }

  async function openInspectChange(cr: any) {
    setInspectChange(cr);
    setChangeDiff(null);
    setFieldDecisions({});
    setDiffFilterMode('changed');
    setChangeDiffLoading(true);
    try {
      const res = await api.get(`/auth/owner-changes/${cr.id}/diff/`);
      setChangeDiff(res.data);
      const init: Record<string, { status: 'approved' | 'rejected'; reason: string }> = {};
      const existing = res.data?.field_decisions || {};
      for (const f of res.data?.field_diffs || []) {
        if (f.changed) {
          init[f.key] = existing[f.key] || { status: 'approved', reason: '' };
        }
      }
      for (const s of res.data?.section_diffs || []) {
        if (s.changed) {
          init[s.key] = existing[s.key] || { status: 'approved', reason: '' };
        }
      }
      setFieldDecisions(init);
    } catch {
      setChangeDiff(null);
    } finally {
      setChangeDiffLoading(false);
    }
  }

  function setSingleFieldDecision(key: string, status: 'approved' | 'rejected', reason?: string) {
    setFieldDecisions((prev) => ({
      ...prev,
      [key]: {
        status,
        reason: reason !== undefined ? reason : prev[key]?.reason || '',
      },
    }));
  }

  async function submitFieldDecisions() {
    if (!inspectChange) return;
    setSavingDecisions(true);
    setErr('');
    setMsg('');
    try {
      const res = await api.post(`/auth/owner-changes/${inspectChange.id}/review-fields/`, {
        decisions: fieldDecisions,
      });
      setMsg(
        `Review saved for "${inspectChange.title}": ${res.data?.approved_count || 0} approved, ${res.data?.rejected_count || 0} rejected.`
      );
      setInspectChange(null);
      loadAll();
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.response?.data?.detail || 'Failed to save field decisions.');
    } finally {
      setSavingDecisions(false);
    }
  }

  function formatScalarVal(v: any) {
    if (v === null || v === undefined || v === '') return <span className="text-slate-400 italic">—</span>;
    if (Array.isArray(v)) {
      if (v.length === 0) return <span className="text-slate-400 italic">—</span>;
      if (v.every((x) => typeof x !== 'object')) {
        return (
          <div className="flex flex-wrap gap-1">
            {v.map((x, idx) => (
              <span key={idx} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200">
                {String(x)}
              </span>
            ))}
          </div>
        );
      }
    }
    if (typeof v === 'object') {
      return (
        <div className="space-y-1">
          {Object.entries(v).filter(([, val]) => val !== null && val !== undefined && val !== '').map(([k, val]) => (
            <div key={k} className="text-[11px]">
              <span className="font-semibold text-slate-600">{k.replace(/_/g, ' ')}: </span>
              <span className="text-slate-800">{typeof val === 'object' ? JSON.stringify(val) : String(val)}</span>
            </div>
          ))}
        </div>
      );
    }
    const s = String(v);
    if (/^https?:\/\/.+\.(png|jpg|jpeg|webp|gif|svg)(\?.*)?$/i.test(s) || /^https?:\/\/res\.cloudinary\.com\//i.test(s)) {
      return (
        <div className="space-y-1">
          <img src={s} alt="Preview" className="h-12 w-20 object-cover rounded border border-slate-200 bg-white" />
          <a href={s} target="_blank" rel="noreferrer" className="text-[10px] text-blue-600 hover:underline break-all block">{s}</a>
        </div>
      );
    }
    return <span className="text-slate-800 whitespace-pre-wrap break-words">{s}</span>;
  }

  function renderSectionItems(items: any, tone: 'old' | 'new') {
    if (!items || (Array.isArray(items) && items.length === 0) || (typeof items === 'object' && !Array.isArray(items) && Object.keys(items).length === 0)) {
      return <div className="text-slate-400 italic text-[11px] py-2">No items</div>;
    }
    if (!Array.isArray(items)) {
      return formatScalarVal(items);
    }
    const HIDDEN_KEYS = new Set(['id', 'college', 'school', 'boarding_school', 'created_at', 'updated_at']);
    return (
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {items.map((item, idx) => {
          if (typeof item !== 'object' || item === null) {
            return (
              <div key={idx} className={`p-2 rounded-lg border text-[11px] ${tone === 'new' ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200'}`}>
                {formatScalarVal(item)}
              </div>
            );
          }
          const entries = Object.entries(item).filter(([k, v]) => !HIDDEN_KEYS.has(k) && v !== null && v !== undefined && v !== '');
          const titleVal = item.name || item.title || item.label || item.question || item.exam_name || item.agency || item.recruiter || item.url || `Item #${idx + 1}`;
          return (
            <div key={idx} className={`p-2.5 rounded-lg border text-[11px] space-y-1.5 ${tone === 'new' ? 'bg-emerald-50/40 border-emerald-200' : 'bg-white border-slate-200'}`}>
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">#{idx + 1}</span>
                <span className="truncate">{String(titleVal)}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
                {entries.map(([k, v]) => (
                  <div key={k} className="text-[11px] leading-snug">
                    <span className="font-semibold text-slate-500 capitalize">{k.replace(/_/g, ' ')}: </span>
                    <span className="text-slate-800 break-words">
                      {Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const pendingRegistrations = registrations.filter((r) => ['pending', 'info_requested'].includes((r.status || 'pending').toLowerCase()));
  const historyRegistrations = registrations.filter((r) => !['pending', 'info_requested'].includes((r.status || 'pending').toLowerCase()));
  const pendingOwnerChanges = ownerChanges.filter((cr) => (cr.status || 'pending').toLowerCase() === 'pending');
  const historyOwnerChanges = ownerChanges.filter((cr) => (cr.status || 'pending').toLowerCase() !== 'pending');

  const filteredFieldApprovals = fieldApprovals.filter((rec) => {
    if (faTab !== 'all' && rec.status !== faTab) return false;
    if (faKind !== 'all' && rec.institution_kind !== faKind) return false;
    if (faSearch.trim()) {
      const q = faSearch.toLowerCase();
      const hay = `${rec.institution_name || ''} ${rec.city || ''} ${rec.field_label || ''} ${rec.field_name || ''} ${rec.owner_name || ''} ${rec.owner_email || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const groupedFieldApprovals = filteredFieldApprovals.reduce((acc: Record<string, { key: string; institution_name: string; institution_kind: string; city: string; owner_name: string; owner_email: string; items: any[] }>, rec: any) => {
    const gKey = `${rec.institution_kind || 'school'}:${rec.institution_id || rec.institution_name}`;
    if (!acc[gKey]) {
      acc[gKey] = {
        key: gKey,
        institution_name: rec.institution_name || 'Institution',
        institution_kind: rec.institution_kind || 'boarding_school',
        city: rec.city || '',
        owner_name: rec.owner_name || '',
        owner_email: rec.owner_email || '',
        items: [],
      };
    }
    acc[gKey].items.push(rec);
    return acc;
  }, {});
  const groupedFieldList = Object.values(groupedFieldApprovals);

  return (
    <div className="space-y-4 text-xs text-slate-800">
      <OtpChangeRequestsAdmin />
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
        {[
          { id: 'registrations', label: `Claims & Registrations (${pendingRegistrations.length})` },
          { id: 'owner-changes', label: `Field Approvals (${fieldCounts.pending || pendingOwnerChanges.length})` },
          { id: 'history', label: `History (${historyRegistrations.length + historyOwnerChanges.length})` },
          { id: 'team', label: `Admin Team (${adminTeam.length})` },
          { id: 'reviews', label: `Reviews (${reviews.length})` },
          { id: 'users', label: `Users & Owners (${users.length})` },
          { id: 'tickets', label: `Enquiry Tickets (${tickets.length})` },
          { id: 'broadcasts', label: `Broadcasts (${broadcasts.length})` },
          { id: 'audit', label: `Audit Logs (${auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as any)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold ${
              subTab === t.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {err && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between">
          <span>{err}</span>
          <button type="button" onClick={() => setErr('')} className="underline text-[11px] cursor-pointer">Dismiss</button>
        </div>
      )}

      {msg && <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">{msg}</div>}

      {subTab === 'registrations' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold">Pending Institution Approvals ({pendingRegistrations.length})</span>
            <DataActionsBar rows={pendingRegistrations} filename="pending_institution_registrations" title="Pending Institution Registrations" onRefresh={loadAll} />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Institution &amp; Owner</th>
                <th className="px-3 py-2">Category &amp; Contact</th>
                <th className="px-3 py-2">Location &amp; Fees</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pendingRegistrations.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-400">No pending institution approvals. Approved &amp; rejected items are in the History tab.</td></tr>
              ) : pendingRegistrations.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-slate-900">{r.institution_name}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${r.is_claim ? 'bg-cyan-100 text-cyan-800' : 'bg-slate-100 text-slate-600'}`}>
                        {r.is_claim ? 'Claim School' : 'New Listing'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Owner: {r.owner_full_name || r.owner_name || 'Partner'} {(r.designation || r.owner_designation) ? `(${r.designation || r.owner_designation})` : ''}
                    </div>
                    <div className="text-[10px] text-slate-400">{r.owner_email || r.official_email}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium capitalize">{r.section} ({r.kind})</div>
                    <div className="text-[11px] text-slate-500">{r.owner_phone || r.official_phone || '—'}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div>{[r.locality, r.city, r.district, r.state].filter(Boolean).join(', ')} {r.pincode ? `(${r.pincode})` : ''}</div>
                    {(r.annual_fee_min_inr || r.annual_fee_max_inr) && (
                      <div className="text-[10px] text-slate-500">
                        Fees: ₹{r.annual_fee_min_inr || '—'} – ₹{r.annual_fee_max_inr || '—'}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 uppercase font-semibold">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      r.status === 'info_requested' ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {String(r.status || 'pending').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                    <button type="button" onClick={() => setInspectReg(r)} className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer">
                      View Details
                    </button>
                    <button type="button" disabled={actionBusyId === `reg-${r.id}`} onClick={() => handleApproveReg(r.id, 'approve')} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer disabled:opacity-50">
                      {actionBusyId === `reg-${r.id}` ? 'Working...' : 'Approve'}
                    </button>
                    <button type="button" disabled={actionBusyId === `reg-${r.id}`} onClick={() => { setInfoMessage(''); setInfoModal({ id: r.id, title: r.institution_name }); }} className="px-2 py-1 rounded bg-indigo-100 text-indigo-700 text-[11px] font-semibold cursor-pointer disabled:opacity-50">
                      Request Info
                    </button>
                    <button type="button" disabled={actionBusyId === `reg-${r.id}`} onClick={() => { setRejectReason(''); setRejectModal({ kind: 'reg', id: r.id, title: r.institution_name }); }} className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50">
                      Reject
                    </button>
                    {r.status !== 'pending' && (
                      <button type="button" onClick={() => handleApproveReg(r.id, 'revert')} className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[11px] cursor-pointer">
                        Revert
                      </button>
                    )}
                    <button type="button" onClick={() => handleDelete('/auth/registrations/', r.id, 'Registration')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] cursor-pointer">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {inspectReg && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900">{inspectReg.institution_name}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${inspectReg.is_claim ? 'bg-cyan-100 text-cyan-800' : 'bg-slate-100 text-slate-700'}`}>
                    {inspectReg.is_claim ? 'Claim Request' : 'New Registration'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">Full Submitted Claim / Registration &amp; Owner Verification Information</p>
              </div>
              <button type="button" onClick={() => setInspectReg(null)} className="px-3 py-1 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Close</button>
            </div>
            {inspectReg.cover_image_url && <img src={inspectReg.cover_image_url} alt="Cover" className="w-full h-36 object-cover rounded-xl" />}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">Owner Verification Contact</div>
                <div><strong>Name:</strong> {inspectReg.owner_full_name || inspectReg.owner_name || '—'}</div>
                <div><strong>Designation:</strong> {inspectReg.designation || inspectReg.owner_designation || '—'}</div>
                <div><strong>Email:</strong> {inspectReg.owner_email || '—'}</div>
                <div><strong>Phone:</strong> {inspectReg.owner_phone || '—'}</div>
                <div><strong>Owner Status:</strong> <span className="uppercase font-semibold">{inspectReg.owner_status || '—'}</span></div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">Institution Details {inspectReg.is_claim ? '(Locked Official Record)' : ''}</div>
                <div><strong>Category / Kind:</strong> {inspectReg.section} ({inspectReg.kind})</div>
                <div><strong>Locality / District:</strong> {[inspectReg.locality, inspectReg.district].filter(Boolean).join(', ') || '—'}</div>
                <div><strong>City / State / Pin:</strong> {[inspectReg.city, inspectReg.state, inspectReg.pincode].filter(Boolean).join(', ') || '—'}</div>
                <div><strong>Address:</strong> {inspectReg.address || '—'}</div>
                <div><strong>Website:</strong> {inspectReg.website || '—'}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">Academics &amp; Profile</div>
                <div><strong>Established:</strong> {inspectReg.established_year || '—'}</div>
                <div><strong>Ownership:</strong> {inspectReg.ownership || '—'}</div>
                <div><strong>Boards / Accreditation:</strong> {inspectReg.boards || '—'}</div>
                <div><strong>Boarding / Gender:</strong> {[inspectReg.boarding_type, inspectReg.gender_type].filter(Boolean).join(' · ') || '—'}</div>
                <div><strong>Grades:</strong> {inspectReg.grades_offered || '—'}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">Verification &amp; Status</div>
                <div><strong>Annual Fee Range:</strong> ₹{inspectReg.annual_fee_min_inr || '—'} – ₹{inspectReg.annual_fee_max_inr || '—'}</div>
                <div><strong>Submission Status:</strong> <span className="uppercase font-semibold">{String(inspectReg.status || '').replace(/_/g, ' ')}</span></div>
                {Array.isArray(inspectReg.proof_documents) && inspectReg.proof_documents.length > 0 && (
                  <div>
                    <strong>Proof Docs:</strong>{' '}
                    {inspectReg.proof_documents.map((doc: string, idx: number) => (
                      <a key={idx} href={doc} target="_blank" rel="noreferrer" className="text-blue-600 underline mr-2 break-all">
                        Document #{idx + 1}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {inspectReg.notes && (
              <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-200">
                <div className="text-[10px] font-bold uppercase text-blue-500 mb-1">Verification Notes</div>
                <p className="text-slate-700 whitespace-pre-line">{inspectReg.notes}</p>
              </div>
            )}
            {inspectReg.facilities && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Facilities</div>
                <p className="text-slate-700">{inspectReg.facilities}</p>
              </div>
            )}
            {inspectReg.description && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Description / Overview</div>
                <p className="text-slate-700 whitespace-pre-line">{inspectReg.description}</p>
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200">
              <button type="button" onClick={() => { handleApproveReg(inspectReg.id, 'approve'); setInspectReg(null); }} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">Approve &amp; Notify Owner</button>
              <button type="button" onClick={() => { const id = inspectReg.id; const t = inspectReg.institution_name; setInspectReg(null); setInfoMessage(''); setInfoModal({ id, title: t }); }} className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer">Request Info</button>
              <button type="button" onClick={() => { const id = inspectReg.id; const t = inspectReg.institution_name; setInspectReg(null); setRejectReason(''); setRejectModal({ kind: 'reg', id, title: t }); }} className="px-4 py-2 rounded-lg bg-amber-500 text-white font-bold cursor-pointer">Reject</button>
            </div>
          </div>
        </div>
      )}

      {infoModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Request Additional Info: {infoModal.title}</h3>
                <p className="text-[11px] text-slate-500">Specify the documents or details needed to verify this claim.</p>
              </div>
              <button type="button" onClick={() => setInfoModal(null)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 cursor-pointer">Close</button>
            </div>
            <textarea
              rows={3}
              value={infoMessage}
              onChange={(e) => setInfoMessage(e.target.value)}
              placeholder="e.g., Please upload an authorization letter on official school letterhead..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setInfoModal(null)} className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => handleRequestRegInfo(infoModal.id, infoMessage)}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
              >
                Send Info Request
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Reject: {rejectModal.title}</h3>
                <p className="text-[11px] text-slate-500">Enter an optional reason to email the owner, or reject without a reason.</p>
              </div>
              <button type="button" onClick={() => setRejectModal(null)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 cursor-pointer">Close</button>
            </div>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Optional rejection reason (e.g., Incomplete documents, invalid official email)..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = rejectModal;
                  setRejectModal(null);
                  if (target.kind === 'reg') handleApproveReg(target.id, 'reject', '');
                  else handleOwnerChange(target.id, 'reject', '');
                }}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
              >
                Reject Without Reason
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = rejectModal;
                  const reason = rejectReason;
                  setRejectModal(null);
                  if (target.kind === 'reg') handleApproveReg(target.id, 'reject', reason);
                  else handleOwnerChange(target.id, 'reject', reason);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'owner-changes' && (
        <div className="space-y-4">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              { key: 'pending', label: 'Pending Approvals', count: fieldCounts.pending, cls: 'bg-amber-50 border-amber-200 text-amber-900' },
              { key: 'approved', label: 'Approved', count: fieldCounts.approved, cls: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
              { key: 'rejected', label: 'Rejected', count: fieldCounts.rejected, cls: 'bg-rose-50 border-rose-200 text-rose-900' },
              { key: 'revision_requested', label: 'Revision Requested', count: fieldCounts.revision_requested, cls: 'bg-indigo-50 border-indigo-200 text-indigo-900' },
              { key: 'all', label: 'Approval History', count: fieldCounts.all, cls: 'bg-slate-50 border-slate-200 text-slate-900' },
            ].map((k) => (
              <button
                key={k.key}
                type="button"
                onClick={() => {
                  setFaTab(k.key as any);
                  setFaSelectedIds([]);
                }}
                className={`text-left p-3 rounded-xl border transition cursor-pointer ${k.cls} ${faTab === k.key ? 'ring-2 ring-slate-900/30 shadow-xs' : 'opacity-85 hover:opacity-100'}`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wide opacity-80">{k.label}</div>
                <div className="text-xl font-extrabold mt-0.5">{k.count}</div>
              </button>
            ))}
          </div>

          {/* Clear 5-Tab Bar + Filters + Bulk Actions */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'pending', label: `Pending Approvals (${fieldCounts.pending})` },
                  { id: 'approved', label: `Approved (${fieldCounts.approved})` },
                  { id: 'rejected', label: `Rejected (${fieldCounts.rejected})` },
                  { id: 'revision_requested', label: `Revision Requested (${fieldCounts.revision_requested})` },
                  { id: 'all', label: `Approval History (${fieldCounts.all})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setFaTab(t.id as any);
                      setFaSelectedIds([]);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      faTab === t.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={faSearch}
                  onChange={(e) => setFaSearch(e.target.value)}
                  placeholder="Search school, field, owner..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white w-48"
                />
                <select
                  value={faKind}
                  onChange={(e) => setFaKind(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="all">All Institutions</option>
                  <option value="boarding_school">Boarding Schools</option>
                  <option value="college">Colleges</option>
                </select>
                <DataActionsBar rows={filteredFieldApprovals} filename={`field_approvals_${faTab}`} title="Field Approvals" onRefresh={loadAll} />
              </div>
            </div>

            {faSelectedIds.length > 0 && (
              <div className="px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-blue-900">
                  {faSelectedIds.length} changed field{faSelectedIds.length === 1 ? '' : 's'} selected
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={faBusy}
                    onClick={() => handleDecideFields(faSelectedIds, 'approved')}
                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Approve Selected
                  </button>
                  <button
                    type="button"
                    disabled={faBusy}
                    onClick={() => {
                      setFaRemarksText('');
                      setFaRemarksModal({ ids: faSelectedIds, decision: 'revision_requested', title: `${faSelectedIds.length} Selected Field(s)` });
                    }}
                    className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Request Revision
                  </button>
                  <button
                    type="button"
                    disabled={faBusy}
                    onClick={() => {
                      setFaRemarksText('');
                      setFaRemarksModal({ ids: faSelectedIds, decision: 'rejected', title: `${faSelectedIds.length} Selected Field(s)` });
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Reject Selected
                  </button>
                  <button
                    type="button"
                    onClick={() => setFaSelectedIds([])}
                    className="px-2 py-1 text-[11px] text-slate-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {/* Grouped School Cards showing ONLY Changed Fields */}
            {groupedFieldList.length === 0 ? (
              <div className="py-10 text-center text-slate-400">
                No changed field records in this view. Only modified fields submitted by owners appear here.
              </div>
            ) : (
              <div className="space-y-3">
                {groupedFieldList.map((group) => {
                  const collapsed = Boolean(faCollapsedGroups[group.key]);
                  const pendingInGroup = group.items.filter((i) => i.status === 'pending' || i.status === 'revision_requested');
                  const pendingIds = pendingInGroup.map((i) => i.id);
                  return (
                    <div key={group.key} className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setFaCollapsedGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))}
                          className="text-left flex items-center gap-2 cursor-pointer"
                        >
                          <span className="text-slate-400 text-[10px]">{collapsed ? '▶' : '▼'}</span>
                          <div>
                            <div className="font-bold text-slate-900 text-xs flex items-center gap-2 flex-wrap">
                              <span>{group.institution_name}</span>
                              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold">
                                {group.items.length} changed field{group.items.length === 1 ? '' : 's'}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {group.city ? `${group.city} · ` : ''}Owner: {group.owner_name || '—'} {group.owner_email ? `(${group.owner_email})` : ''}
                            </div>
                          </div>
                        </button>
                        {pendingIds.length > 0 && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={faBusy}
                              onClick={() => handleDecideFields(pendingIds, 'approved')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Approve All ({pendingIds.length})
                            </button>
                            <button
                              type="button"
                              disabled={faBusy}
                              onClick={() => {
                                setFaRemarksText('');
                                setFaRemarksModal({ ids: pendingIds, decision: 'rejected', title: `${group.institution_name} (${pendingIds.length} fields)` });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Reject All
                            </button>
                          </div>
                        )}
                      </div>

                      {!collapsed && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-white border-b border-slate-100 text-[10px] uppercase text-slate-500">
                              <tr>
                                <th className="px-3 py-2 w-8"></th>
                                <th className="px-3 py-2 w-44">Field</th>
                                <th className="px-3 py-2 w-1/4">Previous Value</th>
                                <th className="px-3 py-2 w-1/4">Submitted Value</th>
                                <th className="px-3 py-2 w-28">Status</th>
                                <th className="px-3 py-2 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {group.items.map((rec) => {
                                const actionable = rec.status === 'pending' || rec.status === 'revision_requested';
                                const checked = faSelectedIds.includes(rec.id);
                                return (
                                  <tr key={rec.id} className={checked ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'}>
                                    <td className="px-3 py-2.5 align-top">
                                      {actionable && (
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={(e) => {
                                            setFaSelectedIds((prev) =>
                                              e.target.checked ? [...prev, rec.id] : prev.filter((x) => x !== rec.id)
                                            );
                                          }}
                                        />
                                      )}
                                    </td>
                                    <td className="px-3 py-2.5 align-top">
                                      <div className="font-bold text-slate-900">{rec.field_label || rec.field_name}</div>
                                      <div className="text-[10px] text-slate-400">
                                        Rev #{rec.revision_number || 1} · {rec.submitted_at ? new Date(rec.submitted_at).toLocaleString() : ''}
                                      </div>
                                    </td>
                                    <td className="px-3 py-2.5 align-top text-slate-600 bg-slate-50/50">
                                      {formatScalarVal(rec.previous_value)}
                                    </td>
                                    <td className="px-3 py-2.5 align-top bg-emerald-50/40 font-medium text-slate-900">
                                      {formatScalarVal(rec.submitted_value)}
                                    </td>
                                    <td className="px-3 py-2.5 align-top">
                                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                        rec.status === 'approved'
                                          ? 'bg-emerald-100 text-emerald-700'
                                          : rec.status === 'rejected'
                                          ? 'bg-rose-100 text-rose-700'
                                          : rec.status === 'revision_requested'
                                          ? 'bg-indigo-100 text-indigo-700'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}>
                                        {String(rec.status || 'pending').replace(/_/g, ' ')}
                                      </span>
                                      {rec.admin_remarks && (
                                        <div className="text-[10px] text-rose-700 mt-1">Note: {rec.admin_remarks}</div>
                                      )}
                                      {rec.reviewed_at && (
                                        <div className="text-[10px] text-slate-400 mt-0.5">
                                          {rec.reviewed_by_name ? `By ${rec.reviewed_by_name} · ` : ''}{new Date(rec.reviewed_at).toLocaleDateString()}
                                        </div>
                                      )}
                                    </td>
                                    <td className="px-3 py-2.5 align-top text-right whitespace-nowrap space-x-1">
                                      {actionable ? (
                                        <>
                                          <button
                                            type="button"
                                            disabled={faBusy}
                                            onClick={() => handleDecideFields([rec.id], 'approved')}
                                            className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                          >
                                            Approve
                                          </button>
                                          <button
                                            type="button"
                                            disabled={faBusy}
                                            onClick={() => {
                                              setFaRemarksText('');
                                              setFaRemarksModal({ ids: [rec.id], decision: 'revision_requested', title: `${group.institution_name} — ${rec.field_label}` });
                                            }}
                                            className="px-2 py-1 rounded bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                          >
                                            Revision
                                          </button>
                                          <button
                                            type="button"
                                            disabled={faBusy}
                                            onClick={() => {
                                              setFaRemarksText('');
                                              setFaRemarksModal({ ids: [rec.id], decision: 'rejected', title: `${group.institution_name} — ${rec.field_label}` });
                                            }}
                                            className="px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                          >
                                            Reject
                                          </button>
                                        </>
                                      ) : (
                                        <span className="text-[10px] text-slate-400 font-medium">Completed</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Legacy Change Request Batches (only shown if pending legacy batches exist) */}
          {pendingOwnerChanges.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                <span className="font-bold text-slate-700">Submission Batches ({pendingOwnerChanges.length})</span>
                <DataActionsBar rows={pendingOwnerChanges} filename="pending_owner_change_requests" title="Owner Change Batches" onRefresh={loadAll} />
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b text-[10px] uppercase text-slate-500">
                  <tr><th className="px-3 py-2">Owner</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Summary</th><th className="px-3 py-2">Status</th><th className="px-3 py-2 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingOwnerChanges.map((cr) => (
                    <tr key={cr.id}>
                      <td className="px-3 py-2 font-semibold">{cr.owner_name}</td>
                      <td className="px-3 py-2">{cr.target_type}</td>
                      <td className="px-3 py-2">{cr.title}</td>
                      <td className="px-3 py-2 uppercase">{cr.status}</td>
                      <td className="px-3 py-2 text-right space-x-1 whitespace-nowrap">
                        <button type="button" onClick={() => openInspectChange(cr)} className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer">Inspect Diff</button>
                        <button type="button" disabled={actionBusyId === `chg-${cr.id}`} onClick={() => handleOwnerChange(cr.id, 'approve')} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px] cursor-pointer disabled:opacity-50">Approve</button>
                        <button type="button" disabled={actionBusyId === `chg-${cr.id}`} onClick={() => { setRejectReason(''); setRejectModal({ kind: 'change', id: cr.id, title: cr.title }); }} className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[11px] cursor-pointer disabled:opacity-50">Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {faRemarksModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {faRemarksModal.decision === 'rejected' ? 'Reject Field(s)' : 'Request Revision'}: {faRemarksModal.title}
                </h3>
                <p className="text-[11px] text-slate-500">Admin remarks are saved to approval history and sent to the owner.</p>
              </div>
              <button type="button" onClick={() => setFaRemarksModal(null)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 cursor-pointer">Close</button>
            </div>
            <textarea
              rows={3}
              required
              value={faRemarksText}
              onChange={(e) => setFaRemarksText(e.target.value)}
              placeholder="Enter clear remarks explaining what needs to be corrected..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFaRemarksModal(null)} className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer">Cancel</button>
              <button
                type="button"
                disabled={faBusy || !faRemarksText.trim()}
                onClick={() => handleDecideFields(faRemarksModal.ids, faRemarksModal.decision, faRemarksText)}
                className={`px-4 py-2 rounded-lg text-white font-bold cursor-pointer disabled:opacity-50 ${
                  faRemarksModal.decision === 'rejected' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {faBusy ? 'Saving...' : faRemarksModal.decision === 'rejected' ? 'Confirm Reject' : 'Send Revision Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectChange && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs">
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-extrabold text-slate-900">{changeDiff?.institution_name || inspectChange.title}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    inspectChange.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                    inspectChange.status === 'rejected' ? 'bg-rose-100 text-rose-700' :
                    'bg-amber-100 text-amber-800'
                  }`}>
                    {inspectChange.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {inspectChange.title} · Owner: <strong className="text-slate-700">{inspectChange.owner_name}</strong> · Type: <span className="uppercase">{inspectChange.target_type}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {changeDiff && (
                  <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setDiffFilterMode('changed')}
                      className={`px-3 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${diffFilterMode === 'changed' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                      Changed Only ({(changeDiff.field_diffs?.filter((f: any) => f.changed).length || 0) + (changeDiff.section_diffs?.filter((s: any) => s.changed).length || 0)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiffFilterMode('all')}
                      className={`px-3 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${diffFilterMode === 'all' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                      All Submitted Fields
                    </button>
                  </div>
                )}
                <button type="button" onClick={() => setInspectChange(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer hover:bg-slate-100">Close</button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {err && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {err}
                </div>
              )}
              {changeDiffLoading ? (
                <div className="py-12 text-center text-slate-500 font-medium">Comparing submitted changes against live profile...</div>
              ) : changeDiff ? (
                <>
                  {(() => {
                    const fields = (changeDiff.field_diffs || []).filter((f: any) => diffFilterMode === 'all' || f.changed);
                    const sections = (changeDiff.section_diffs || []).filter((s: any) => diffFilterMode === 'all' || s.changed);
                    if (fields.length === 0 && sections.length === 0) {
                      return (
                        <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                          <p className="font-bold text-slate-700">No differences detected against the current live profile.</p>
                          <p className="text-slate-500 text-[11px]">Switch to &ldquo;All Submitted Fields&rdquo; above to inspect the full submitted data.</p>
                        </div>
                      );
                    }
                    return (
                      <>
                        {fields.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                              Profile Fields ({fields.length})
                            </h4>
                            <div className="border border-slate-200 rounded-xl overflow-hidden">
                              <table className="w-full text-left border-collapse">
                                <thead className="bg-slate-100 text-[10px] uppercase text-slate-600">
                                  <tr>
                                    <th className="px-3 py-2 w-40">Field</th>
                                    <th className="px-3 py-2 w-1/3">Current (Live)</th>
                                    <th className="px-3 py-2 w-1/3">Proposed (New)</th>
                                    <th className="px-3 py-2 w-56 text-right">Field Decision</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                  {fields.map((f: any) => {
                                    const dec = fieldDecisions[f.key];
                                    const isRejected = dec?.status === 'rejected';
                                    return (
                                      <tr key={f.key} className={isRejected ? 'bg-rose-50/40' : f.changed ? 'bg-amber-50/40' : 'bg-white'}>
                                        <td className="px-3 py-2.5 align-top font-bold text-slate-800">
                                          {f.label}
                                          {f.changed && (
                                            <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold uppercase">Changed</span>
                                          )}
                                        </td>
                                        <td className="px-3 py-2.5 align-top text-slate-600 bg-slate-50/50">{formatScalarVal(f.old_value)}</td>
                                        <td className={`px-3 py-2.5 align-top ${f.changed ? 'bg-emerald-50/50 font-medium' : ''}`}>{formatScalarVal(f.new_value)}</td>
                                        <td className="px-3 py-2.5 align-top text-right">
                                          {f.changed ? (
                                            <div className="space-y-1.5">
                                              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 gap-0.5">
                                                <button
                                                  type="button"
                                                  onClick={() => setSingleFieldDecision(f.key, 'approved', '')}
                                                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${!isRejected ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                                                >
                                                  Approve
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => setSingleFieldDecision(f.key, 'rejected')}
                                                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${isRejected ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                                                >
                                                  Reject
                                                </button>
                                              </div>
                                              {isRejected && (
                                                <input
                                                  type="text"
                                                  value={dec?.reason || ''}
                                                  onChange={(e) => setSingleFieldDecision(f.key, 'rejected', e.target.value)}
                                                  placeholder={`Reason for rejecting ${f.label}...`}
                                                  className="w-full px-2 py-1 text-[11px] rounded border border-rose-300 bg-white text-slate-800"
                                                />
                                              )}
                                            </div>
                                          ) : (
                                            <span className="text-[10px] text-slate-400">Unchanged</span>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {sections.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                              Structured Sections ({sections.length})
                            </h4>
                            {sections.map((s: any) => {
                              const dec = fieldDecisions[s.key];
                              const isRejected = dec?.status === 'rejected';
                              return (
                                <div key={s.key} className={`border rounded-xl overflow-hidden bg-white ${isRejected ? 'border-rose-300' : 'border-slate-200'}`}>
                                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="font-extrabold text-slate-800">{s.label}</span>
                                      {s.changed ? (
                                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">Updated</span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">Unchanged</span>
                                      )}
                                      <span className="text-[11px] text-slate-500">
                                        Live: <strong>{s.old_count}</strong> &rarr; Proposed: <strong>{s.new_count}</strong>
                                      </span>
                                    </div>
                                    {s.changed && (
                                      <div className="flex flex-wrap items-center gap-2">
                                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 gap-0.5">
                                          <button
                                            type="button"
                                            onClick={() => setSingleFieldDecision(s.key, 'approved', '')}
                                            className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${!isRejected ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                                          >
                                            Approve Section
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setSingleFieldDecision(s.key, 'rejected')}
                                            className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${isRejected ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                                          >
                                            Reject Section
                                          </button>
                                        </div>
                                        {isRejected && (
                                          <input
                                            type="text"
                                            value={dec?.reason || ''}
                                            onChange={(e) => setSingleFieldDecision(s.key, 'rejected', e.target.value)}
                                            placeholder={`Reason for rejecting ${s.label}...`}
                                            className="px-2.5 py-1 text-[11px] rounded border border-rose-300 bg-white text-slate-800 min-w-[220px]"
                                          />
                                        )}
                                      </div>
                                    )}
                                  </div>
                                  <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                                    <div className="p-3 bg-slate-50/40">
                                      <div className="text-[10px] font-bold uppercase text-slate-500 mb-2">Current (Live)</div>
                                      {renderSectionItems(s.old_items, 'old')}
                                    </div>
                                    <div className="p-3 bg-emerald-50/20">
                                      <div className="text-[10px] font-bold uppercase text-emerald-700 mb-2">Proposed (New)</div>
                                      {renderSectionItems(s.new_items, 'new')}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  {Object.entries(inspectChange.payload || {}).map(([k, v]) => (
                    <div key={k} className="border-b border-slate-200/70 pb-2 last:border-b-0">
                      <div className="font-bold text-slate-700 uppercase text-[10px] mb-1">{k.replace(/_/g, ' ')}</div>
                      {Array.isArray(v) ? renderSectionItems(v, 'new') : formatScalarVal(v)}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 border-t border-slate-200 bg-slate-50">
              <div className="text-[11px] text-slate-600">
                {Object.keys(fieldDecisions).length > 0 ? (
                  <>
                    <strong className="text-emerald-700">
                      {Object.values(fieldDecisions).filter((d) => d.status === 'approved').length} Approved
                    </strong>
                    {' · '}
                    <strong className="text-rose-700">
                      {Object.values(fieldDecisions).filter((d) => d.status === 'rejected').length} Rejected
                    </strong>
                    {' — Only approved fields will go live.'}
                  </>
                ) : (
                  'Approving will publish these changes to the live institution profile immediately.'
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = inspectChange;
                    setInspectChange(null);
                    setRejectReason('');
                    setRejectModal({ kind: 'change', id: target.id, title: target.title });
                  }}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer"
                >
                  Reject All
                </button>
                {Object.keys(fieldDecisions).length > 0 ? (
                  <button
                    type="button"
                    disabled={savingDecisions}
                    onClick={submitFieldDecisions}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {savingDecisions ? 'Saving Decisions...' : 'Submit Review Decisions & Publish Approved'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      handleOwnerChange(inspectChange.id, 'approve');
                      setInspectChange(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                  >
                    Approve &amp; Publish
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'team' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/auth/team-members/', { ...staffForm, scope: 'admin' });
              setStaffForm({ name: '', email: '', role_title: 'Content & SEO Editor', password: '', permissions: ['manage_seo', 'manage_blogs'] });
              setMsg('Super Admin team member created.');
              loadAll();
            }}
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5"
          >
            <h3 className="font-bold">Add Super Admin Team Member</h3>
            <input type="text" required placeholder="Staff Name" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <input type="email" required placeholder="Email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <input type="text" placeholder="Role Title" value={staffForm.role_title} onChange={(e) => setStaffForm({ ...staffForm, role_title: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <input type="password" placeholder="Password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="w-full px-2.5 py-1.5 border rounded" />
            <div className="grid grid-cols-2 gap-1 text-[10px]">
              {['manage_institutions', 'manage_approvals', 'manage_leads', 'manage_seo', 'manage_blogs', 'manage_plans', 'manage_tickets', 'manage_users'].map((p) => (
                <label key={p} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={staffForm.permissions.includes(p)}
                    onChange={(e) => {
                      const next = e.target.checked ? [...staffForm.permissions, p] : staffForm.permissions.filter((x) => x !== p);
                      setStaffForm({ ...staffForm, permissions: next });
                    }}
                  />
                  <span>{p}</span>
                </label>
              ))}
            </div>
            <button type="submit" className="w-full py-2 rounded bg-blue-600 text-white font-semibold">Create Admin Staff</button>
          </form>
          <div className="lg:col-span-2 space-y-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">Admin Staff Members ({adminTeam.length})</h3>
                <DataActionsBar rows={adminTeam} filename="admin_team" title="Super Admin Team" onRefresh={loadAll} />
              </div>
              {adminTeam.map((tm) => (
                <div key={tm.id} className="p-2.5 rounded border flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{tm.name} ({tm.role_title})</div>
                    <div className="text-[11px] text-slate-500">{tm.email} &bull; Perms: {(tm.permissions || []).join(', ')}</div>
                  </div>
                  <button onClick={() => handleDelete('/auth/team-members/', tm.id, 'Staff')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">Remove</button>
                </div>
              ))}
            </div>
            {permRequests.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="font-bold">Permission Requests ({permRequests.length})</h3>
                {permRequests.map((pr) => (
                  <div key={pr.id} className="p-2.5 rounded border flex items-center justify-between">
                    <div><div className="font-semibold">{pr.member_name} &rarr; {pr.requested_permission}</div><div className="text-[11px] text-slate-500">{pr.reason} [{pr.status}]</div></div>
                    {pr.status === 'pending' && (
                      <div className="space-x-1">
                        <button onClick={async () => { await api.post(`/auth/permission-requests/${pr.id}/approve/`); loadAll(); }} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px]">Approve</button>
                        <button onClick={async () => { await api.post(`/auth/permission-requests/${pr.id}/reject/`); loadAll(); }} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">Reject</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'reviews' && (
        <ViewsAndReviewsPanel reviews={reviews} onRefresh={loadAll} setMsg={setMsg} />
      )}

      {subTab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold">Users &amp; Owners ({users.length})</span>
            <DataActionsBar rows={users} filename="users_and_owners" title="Users & Owners" onRefresh={loadAll} />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">City</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-2 font-semibold">{u.name || u.username}</td>
                  <td className="px-3 py-2">{u.email}</td>
                  <td className="px-3 py-2 uppercase">{u.role}</td>
                  <td className="px-3 py-2">{u.city || '-'}</td>
                  <td className="px-3 py-2 text-right">
                    {u.role !== 'admin' && (
                      <button onClick={() => handleDelete('/auth/users/', u.id, 'User')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'tickets' && (
        <div className="space-y-2">
          <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">Support Tickets ({tickets.length})</span>
            <DataActionsBar rows={tickets} filename="support_tickets" title="Support Tickets" onRefresh={loadAll} />
          </div>
          {tickets.map((t) => (
            <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
              <div>
                <div className="font-semibold">{t.subject} <span className="text-[10px] uppercase text-slate-400">[{t.status}]</span></div>
                <div className="text-[11px] text-slate-500">{t.message}</div>
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const reply = prompt('Approval note / response:', 'Approved by Super Admin');
                    if (reply === null) return;
                    await api.post(`/auth/tickets/${t.id}/approve/`, { admin_reply: reply });
                    setMsg(`Ticket #${t.id} approved & owner notified.`);
                    loadAll();
                  }}
                  className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const reason = prompt('Rejection reason:', 'Please provide more details.');
                    if (reason === null) return;
                    await api.post(`/auth/tickets/${t.id}/reject/`, { reason });
                    setMsg(`Ticket #${t.id} rejected & owner notified.`);
                    loadAll();
                  }}
                  className="px-2.5 py-1 rounded bg-amber-500 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await api.post(`/auth/tickets/${t.id}/undo/`);
                    setMsg(`Ticket #${t.id} reverted to Open (Undo).`);
                    loadAll();
                  }}
                  className="px-2.5 py-1 rounded bg-indigo-100 text-indigo-700 text-[11px] font-semibold cursor-pointer"
                >
                  Undo
                </button>
                <button onClick={() => handleTicketReply(t.id)} className="px-2.5 py-1 rounded bg-blue-600 text-white text-[11px] cursor-pointer">
                  Reply
                </button>
                <button onClick={() => handleDelete('/auth/tickets/', t.id, 'Ticket')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] cursor-pointer">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'broadcasts' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleSendBroadcast} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <h3 className="font-bold">Send Platform Broadcast</h3>
            <input
              type="text"
              required
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="Announcement Title"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
            <select
              value={bTarget}
              onChange={(e) => setBTarget(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            >
              <option value="all">All Users</option>
              <option value="student">Students &amp; Parents</option>
              <option value="owner">Institution Owners</option>
            </select>
            <textarea
              rows={3}
              required
              value={bBody}
              onChange={(e) => setBBody(e.target.value)}
              placeholder="Message..."
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
            <button type="submit" className="w-full py-2 rounded bg-blue-600 text-white font-semibold">
              Send Broadcast
            </button>
          </form>
          <div className="md:col-span-2 space-y-2">
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">Broadcast History ({broadcasts.length})</span>
              <DataActionsBar rows={broadcasts} filename="broadcasts" title="Broadcasts" onRefresh={loadAll} />
            </div>
            {broadcasts.map((b) => (
              <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">{b.title} <span className="text-[10px] text-slate-400">({b.audience || b.target_role})</span></div>
                  <div className="text-[11px] text-slate-600">{b.message || b.body}</div>
                </div>
                <button onClick={() => handleDelete('/auth/broadcasts/', b.id, 'Broadcast')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] shrink-0">
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'history' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <span className="font-bold">Approved &amp; Rejected Institution Registrations ({historyRegistrations.length})</span>
              <DataActionsBar rows={historyRegistrations} filename="institution_approvals_history" title="Institution Approvals History" onRefresh={loadAll} />
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Institution &amp; Owner</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Location</th>
                  <th className="px-3 py-2">Decision</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyRegistrations.length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-400">No processed institution registrations in history yet.</td></tr>
                ) : historyRegistrations.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2">
                      <div className="font-semibold text-slate-900">{r.institution_name}</div>
                      <div className="text-[11px] text-slate-500">{r.owner_full_name || r.owner_name || 'Partner'} · {r.owner_email || r.official_email}</div>
                    </td>
                    <td className="px-3 py-2 capitalize">{r.section} ({r.kind})</td>
                    <td className="px-3 py-2">{r.city}, {r.state}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                      <button type="button" onClick={() => setInspectReg(r)} className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer">View Details</button>
                      <button type="button" onClick={() => handleApproveReg(r.id, 'revert')} className="px-2 py-1 rounded bg-indigo-100 text-indigo-700 text-[11px] cursor-pointer">Revert to Pending</button>
                      <button type="button" onClick={() => handleDelete('/auth/registrations/', r.id, 'Registration')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] cursor-pointer">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <span className="font-bold">Approved &amp; Rejected Owner Changes ({historyOwnerChanges.length})</span>
              <DataActionsBar rows={historyOwnerChanges} filename="owner_changes_history" title="Owner Changes History" onRefresh={loadAll} />
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b text-[10px] uppercase text-slate-500">
                <tr><th className="px-3 py-2">Owner</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Change Summary</th><th className="px-3 py-2">Decision</th><th className="px-3 py-2 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyOwnerChanges.length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-400">No processed owner changes in history yet.</td></tr>
                ) : historyOwnerChanges.map((cr) => (
                  <tr key={cr.id}>
                    <td className="px-3 py-2 font-semibold">{cr.owner_name}</td>
                    <td className="px-3 py-2">{cr.target_type}</td>
                    <td className="px-3 py-2">{cr.title}{cr.rejection_reason ? <div className="text-[10px] text-rose-600">Reason: {cr.rejection_reason}</div> : null}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${cr.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {cr.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right space-x-1 whitespace-nowrap">
                      <button type="button" onClick={() => openInspectChange(cr)} className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer">Review Changes</button>
                      <button type="button" onClick={() => handleOwnerChange(cr.id, 'revert')} className="px-2 py-1 rounded bg-indigo-100 text-indigo-700 text-[11px] cursor-pointer">Revert</button>
                      <button type="button" onClick={() => handleDelete('/auth/owner-changes/', cr.id, 'Change Request')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] cursor-pointer">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold">Audit &amp; Owner Edit Logs ({auditLogs.length})</span>
            <DataActionsBar rows={auditLogs} filename="audit_logs" title="Audit & Owner Edit Logs" onRefresh={loadAll} onDeleteAll={handleClearAuditLogs} deleteAllLabel="Clear Logs" />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Target</th>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 font-semibold">{a.action}</td>
                  <td className="px-3 py-2">{a.actor_name}</td>
                  <td className="px-3 py-2">{a.target_type} #{a.target_id}</td>
                  <td className="px-3 py-2 text-slate-500">{String(a.created_at || '').slice(0, 16)}</td>
                  <td className="px-3 py-2 text-right">
                    <button onClick={() => handleDelete('/auth/audit-logs/', a.id, 'Log')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
