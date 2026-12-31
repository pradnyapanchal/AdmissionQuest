'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, getStoredUser } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';
import { AddInstitutionWizard } from '@/components/super-admin/AddInstitutionWizard';
import { BoardingSchoolWizard } from '@/components/super-admin/BoardingSchoolWizard';
import { ImageUploadField } from '@/components/ImageUploadField';
import { UnifiedGatewayCheckout } from '@/components/shared/UnifiedGatewayCheckout';
import { AccountSecurityCard } from '@/components/shared/AccountSecurityCard';
import { OtpChangeApprovalPanel } from './OtpChangeApprovalPanel';

export type OwnerSection =
  | 'overview'
  | 'analytics'
  | 'institutions'
  | 'new_school'
  | 'profile'
  | 'media'
  | 'results'
  | 'announcements'
  | 'approvals'
  | 'leads'
  | 'enquiries'
  | 'admissions'
  | 'selection'
  | 'visits'
  | 'reviews'
  | 'subscription'
  | 'checkout'
  | 'billing'
  | 'team'
  | 'my_profile'
  | 'support'
  | 'notifications'
  | 'appearance';

const SECTION_PERM_MAP: Partial<Record<OwnerSection, string>> = {
  analytics: 'view_analytics',
  institutions: 'edit_profile',
  new_school: 'edit_profile',
  profile: 'edit_profile',
  media: 'manage_media',
  results: 'edit_profile',
  announcements: 'edit_profile',
  leads: 'view_leads',
  enquiries: 'view_leads',
  admissions: 'manage_admissions',
  selection: 'manage_admissions',
  visits: 'manage_admissions',
  subscription: 'view_billing',
  checkout: 'view_billing',
  billing: 'view_billing',
  team: 'manage_team',
};

const OWNER_PERM_OPTIONS = [
  'view_analytics',
  'edit_profile',
  'manage_media',
  'view_leads',
  'manage_leads',
  'manage_admissions',
  'view_billing',
  'manage_team',
];

export default function OwnerWorkspace({ section }: { section: OwnerSection }) {
  const [user, setUser] = useState<any>(null);
  const [overview, setOverview] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [leadsUpgradeRequired, setLeadsUpgradeRequired] = useState(false);
  const [apps, setApps] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [ownerNotes, setOwnerNotes] = useState<any[]>([]);
  const [noteFilter, setNoteFilter] = useState<'all' | 'unread'>('all');
  const [team, setTeam] = useState<any[]>([]);
  const [permRequests, setPermRequests] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [ownerNotifs, setOwnerNotifs] = useState<any[]>([]);
  const [fieldApprovals, setFieldApprovals] = useState<any[]>([]);
  const [fieldCounts, setFieldCounts] = useState<{ pending: number; approved: number; rejected: number; revision_requested: number; all: number }>({
    pending: 0,
    approved: 0,
    rejected: 0,
    revision_requested: 0,
    all: 0,
  });
  const [faFilter, setFaFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'revision_requested'>('all');
  const [resubmitTarget, setResubmitTarget] = useState<{ id: number; field_label: string; value: string } | null>(null);
  const [resubmitBusy, setResubmitBusy] = useState(false);
  const [leadEntitlement, setLeadEntitlement] = useState<any>(null);
  const [unlockingLeadId, setUnlockingLeadId] = useState<number | null>(null);
  const [leadSearch, setLeadSearch] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponResult, setCouponResult] = useState<{ code: string; discount_percent?: number; discount_amount_inr?: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [checkoutPlan, setCheckoutPlan] = useState<any | null>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [offerModalApp, setOfferModalApp] = useState<any | null>(null);
  const [offerForm, setOfferForm] = useState({ program_or_grade: '', fee_summary: '', scholarship_note: '', valid_days: '14' });
  const [offerBusy, setOfferBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [checkingOutId, setCheckingOutId] = useState<number | null>(null);

  const [showInstPreview, setShowInstPreview] = useState(false);

  // Forms
  const [instForm, setInstForm] = useState({
    institution_name: '',
    section: 'boarding_school',
    city: '',
    state: '',
    address: '',
    pincode: '',
    official_email: '',
    official_phone: '',
    website: '',
    established_year: '',
    ownership: 'Private',
    boards: 'CBSE',
    boarding_type: 'Full Boarding',
    gender_type: 'Co-ed',
    grades_offered: 'Class IV to XII',
    annual_fee_min_inr: '',
    annual_fee_max_inr: '',
    logo_url: '',
    cover_image_url: '',
    facilities: '',
    description: '',
  });
  const [changeForm, setChangeForm] = useState({
    title: '',
    details: '',
    logo_url: '',
    cover_image_url: '',
    gallery_urls: '',
    website: '',
    phone: '',
    email: '',
    address: '',
    annual_fee_min_inr: '',
    annual_fee_max_inr: '',
    description: '',
    highest_package_lpa: '',
    average_package_lpa: '',
    placement_percent: '',
  });
  const [preFilledInstId, setPreFilledInstId] = useState<number | null>(null);
  const [teamForm, setTeamForm] = useState({ name: '', email: '', role_title: 'Admissions Counsellor', password: '', permissions: ['view_leads'] as string[] });
  const [permReason, setPermReason] = useState('');
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'enquiry', message: '' });
  const [themeAccent, setThemeAccent] = useState('cyan-blue');
  const [myInstDetail, setMyInstDetail] = useState<any>(null);
  const [myInstKind, setMyInstKind] = useState<'college' | 'boarding_school'>('college');
  const [instViewMode, setInstViewMode] = useState<'edit_mine' | 'add_branch'>('edit_mine');
  const [instLoading, setInstLoading] = useState(true);
  const [appStatusFilter, setAppStatusFilter] = useState('all');
  const [appSortBy, setAppSortBy] = useState<'newest' | 'name' | 'status'>('newest');
  const [ownerProfileForm, setOwnerProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
    organization_name: '',
    designation: '',
    avatar_url: '',
  });
  const [themeCfg, setThemeCfg] = useState({
    bg: 'sky',
    gradient: true,
    fontSize: 'normal',
    fontFamily: 'Inter',
  });

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadSectionData() {
    try {
      const tasks: Promise<any>[] = [
        api.get('/owner/overview/').then((r) => {
          setOverview(r.data);
          if (r.data?.lead_entitlement) {
            setLeadEntitlement(r.data.lead_entitlement);
          }
        }).catch(() => null),
      ];

      const needsInstitutionDetail = ['institutions', 'new_school', 'profile', 'media', 'results', 'announcements', 'approvals'].includes(section);
      if (needsInstitutionDetail) {
        tasks.push(
          api.get('/auth/registrations/').then(async (r) => {
            const regs = pick(r.data);
            setRegistrations(regs);
            const approved = regs.find((x: any) => x.status === 'approved') || regs[0];
            if (approved && !['approvals'].includes(section)) {
              const kind: 'college' | 'boarding_school' = approved.kind === 'boarding_school' || approved.section === 'boarding_school' ? 'boarding_school' : 'college';
              setMyInstKind(kind);
              try {
                let detail: any = null;
                if (kind === 'boarding_school' && approved.boarding_school) {
                  const d = await api.get(`/boarding-schools/${approved.boarding_school}/`);
                  detail = d.data;
                } else if (kind === 'college' && approved.college) {
                  const d = await api.get(`/colleges/${approved.college}/`);
                  detail = d.data;
                } else if (approved.institution_name) {
                  const ep = kind === 'boarding_school' ? '/boarding-schools/' : '/colleges/';
                  const sRes = await api.get(`${ep}?search=${encodeURIComponent(approved.institution_name)}&page_size=1`);
                  const first = pick(sRes.data)[0];
                  if (first?.id) {
                    const d = await api.get(`${ep}${first.id}/`);
                    detail = d.data;
                  }
                }
                if (detail) {
                  setMyInstDetail(detail);
                  if (preFilledInstId !== detail.id) {
                    setPreFilledInstId(detail.id);
                    const galleryList = (detail.images || [])
                      .filter((im: any) => im.kind !== 'logo' && im.kind !== 'cover')
                      .map((im: any) => im.url || im.image)
                      .filter(Boolean);
                    setChangeForm((prev) => ({
                      ...prev,
                      logo_url: prev.logo_url || detail.logo_url || '',
                      cover_image_url: prev.cover_image_url || detail.cover_image_url || '',
                      gallery_urls: prev.gallery_urls || galleryList.join('\n'),
                      website: prev.website || detail.website || '',
                      phone: prev.phone || detail.phone || '',
                      email: prev.email || detail.email || '',
                      address: prev.address || detail.address || '',
                      description: prev.description || detail.description || detail.about || '',
                      annual_fee_min_inr: prev.annual_fee_min_inr || (detail.annual_fee_min_inr ? String(detail.annual_fee_min_inr) : ''),
                      annual_fee_max_inr: prev.annual_fee_max_inr || (detail.annual_fee_max_inr ? String(detail.annual_fee_max_inr) : ''),
                      highest_package_lpa: prev.highest_package_lpa || (detail.highest_package_lpa != null ? String(detail.highest_package_lpa) : ''),
                      average_package_lpa: prev.average_package_lpa || (detail.average_package_lpa != null ? String(detail.average_package_lpa) : ''),
                      placement_percent: prev.placement_percent || (detail.placement_percent != null ? String(detail.placement_percent) : ''),
                    }));
                  }
                }
              } catch {}
            }
            setInstLoading(false);
          }).catch(() => setInstLoading(false))
        );
      } else {
        setInstLoading(false);
      }

      if (section === 'my_profile') {
        tasks.push(
          api.get('/auth/me/').then((r) => {
            const u = r.data || {};
            setOwnerProfileForm((prev) => ({
              name: prev.name || u.first_name || u.name || '',
              email: prev.email || u.email || '',
              phone: prev.phone || u.phone || '',
              organization_name: prev.organization_name || u.organization_name || '',
              designation: prev.designation || u.designation || '',
              avatar_url: prev.avatar_url || u.avatar_url || '',
            }));
          }).catch(() => null)
        );
      }
      if (section === 'approvals' || section === 'profile' || section === 'media' || section === 'results' || section === 'announcements')
        tasks.push(api.get('/auth/owner-changes/').then((r) => setChangeRequests(pick(r.data))).catch(() => null));
      if (section === 'approvals') {
        tasks.push(
          api.get('/auth/field-approvals/').then((r) => {
            setFieldApprovals(pick(r.data));
            if (r.data?.counts) {
              setFieldCounts({
                pending: Number(r.data.counts.pending || 0),
                approved: Number(r.data.counts.approved || 0),
                rejected: Number(r.data.counts.rejected || 0),
                revision_requested: Number(r.data.counts.revision_requested || 0),
                all: Number(r.data.counts.all || 0),
              });
            }
          }).catch(() => null)
        );
        tasks.push(api.get('/auth/audit-logs/').then((r) => setAuditLogs(pick(r.data))).catch(() => null));
        tasks.push(api.get('/auth/notifications/').then((r) => setOwnerNotifs(pick(r.data))).catch(() => null));
      }
      if (section === 'leads' || section === 'enquiries' || section === 'analytics')
        tasks.push(
          api.get('/leads/').then((r) => {
            setLeads(pick(r.data));
            setLeadsUpgradeRequired(Boolean(r.data?.upgrade_required));
            if (r.data?.entitlement) {
              setLeadEntitlement(r.data.entitlement);
            }
          }).catch(() => null)
        );
      if (section === 'enquiries')
        tasks.push(api.get('/auth/tickets/').then((r) => setTickets(pick(r.data))).catch(() => null));
      if (section === 'admissions' || section === 'selection' || section === 'analytics')
        tasks.push(api.get('/applications/').then((r) => setApps(pick(r.data))).catch(() => null));
      if (section === 'visits')
        tasks.push(api.get('/visits/').then((r) => setVisits(pick(r.data))).catch(() => null));
      if (section === 'reviews' || section === 'analytics')
        tasks.push(api.get('/reviews/').then((r) => setReviews(pick(r.data))).catch(() => null));
      if (section === 'subscription' || section === 'checkout') {
        tasks.push(
          api.get('/plans/', { params: { active_only: 'true' } }).then((r) => {
            const plist = pick(r.data);
            setPlans(plist);
            if (section === 'checkout' && typeof window !== 'undefined') {
              const pParam = new URLSearchParams(window.location.search).get('plan');
              if (pParam) {
                const matched = plist.find((x: any) => String(x.id) === pParam || String(x.slug) === pParam);
                if (matched && Number(matched.price_inr || 0) > 0) setCheckoutPlan(matched);
              }
            }
          }).catch(() => null)
        );
        tasks.push(api.get('/subscriptions/').then((r) => setSubs(pick(r.data))).catch(() => null));
      }
      if (section === 'billing')
        tasks.push(api.get('/invoices/').then((r) => setInvoices(pick(r.data))).catch(() => null));
      if (section === 'team') {
        tasks.push(api.get('/auth/team-members/', { params: { scope: 'owner' } }).then((r) => setTeam(pick(r.data))).catch(() => null));
        tasks.push(api.get('/auth/permission-requests/').then((r) => setPermRequests(pick(r.data))).catch(() => null));
      }
      if (section === 'notifications') {
        tasks.push(
          api.get(`/auth/notifications/?_t=${Date.now()}`).then((nr) => {
            setOwnerNotes(Array.isArray(nr.data) ? nr.data : nr.data?.results || []);
          }).catch(() => null)
        );
      }
      if (section === 'support')
        tasks.push(api.get('/auth/tickets/').then((r) => setTickets(pick(r.data))).catch(() => null));
      await Promise.all(tasks);
    } catch { /* ignore */ }
  }

    useEffect(() => {
    setUser(getStoredUser());
    try {
      const rawCfg = localStorage.getItem('aq_owner_theme_cfg');
      if (rawCfg) setThemeCfg((prev) => ({ ...prev, ...JSON.parse(rawCfg) }));
    } catch {}
    api
      .get('/auth/security-account/')
      .then((r) => {
        const remote = r.data?.appearance_prefs?.owner_theme_cfg;
        if (remote && typeof remote === 'object') {
          setThemeCfg((prev) => {
            const merged = { ...prev, ...remote };
            try {
              localStorage.setItem('aq_owner_theme_cfg', JSON.stringify(merged));
              window.dispatchEvent(new Event('aq-owner-theme-change'));
            } catch {}
            return merged;
          });
        }
      })
      .catch(() => null);
    loadSectionData();
    if ((section === 'checkout' || section === 'subscription') && typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const aqRef = sp.get('aq_ref');
      if (aqRef) {
        const params: Record<string, string> = { order_ref: aqRef };
        ['payment_id', 'payment_request_id', 'stripe_session_id', 'cf_order_id', 'txnid', 'status', 'hash', 'mac', 'amount', 'productinfo', 'firstname', 'email', 'mihpayid'].forEach((k) => {
          const val = sp.get(k);
          if (val) params[k] = val;
        });
        const vCall =
          params.payment_id || params.stripe_session_id || params.cf_order_id || params.hash
            ? api.post('/payments/verify/', params)
            : api.get(`/payments/status/?ref=${encodeURIComponent(aqRef)}`);
        vCall
          .then((res) => {
            const d = res.data || {};
            if (d.status === 'paid' || d.verified) {
              setMsg(`Subscription payment verified! Invoice ${d.invoice_number || d.transaction_id || aqRef} issued.`);
              loadSectionData();
            }
          })
          .catch((e: any) => setErr(e?.response?.data?.error || 'Could not confirm payment return status.'));
      }
    }
    const id = setInterval(loadSectionData, 45000);
    return () => {
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  const requiredPerm = SECTION_PERM_MAP[section];
  const isTeamMember = Boolean(user?.team_member_id);
  const teamPerms: string[] = user?.team_permissions || [];
  const isRestricted = Boolean(isTeamMember && requiredPerm && !teamPerms.includes(requiredPerm));

  async function handleRequestPermission() {
    if (!requiredPerm) return;
    await api.post('/auth/permission-requests/', {
      requested_permission: requiredPerm,
      reason: permReason || `Need access to ${section}`,
    });
    setPermReason('');
    setMsg(`Permission request for "${requiredPerm}" sent to Owner.`);
  }

  async function handleSubmitChangeRequest(e: React.FormEvent, targetType: string) {
    e.preventDefault();
    setMsg('');
    setErr('');
    const payload: Record<string, any> = {
      institution_id: myInstDetail?.id,
      institution_slug: myInstDetail?.slug,
      institution_kind: myInstKind,
    };
    if (targetType === 'media') {
      if (changeForm.logo_url.trim()) payload.logo_url = changeForm.logo_url.trim();
      if (changeForm.cover_image_url.trim()) payload.cover_image_url = changeForm.cover_image_url.trim();
      if (changeForm.gallery_urls.trim()) {
        payload.gallery_urls = changeForm.gallery_urls
          .split(/[\n,]+/)
          .map((u) => u.trim())
          .filter(Boolean);
      }
      if (changeForm.details.trim()) payload.details = changeForm.details.trim();
    } else if (targetType === 'profile') {
      if (changeForm.description.trim()) payload.description = changeForm.description.trim();
      if (changeForm.website.trim()) payload.website = changeForm.website.trim();
      if (changeForm.phone.trim()) payload.phone = changeForm.phone.trim();
      if (changeForm.email.trim()) payload.email = changeForm.email.trim();
      if (changeForm.address.trim()) payload.address = changeForm.address.trim();
      if (changeForm.annual_fee_min_inr.trim()) payload.annual_fee_min_inr = Number(changeForm.annual_fee_min_inr);
      if (changeForm.annual_fee_max_inr.trim()) payload.annual_fee_max_inr = Number(changeForm.annual_fee_max_inr);
      if (changeForm.details.trim()) payload.details = changeForm.details.trim();
    } else if (targetType === 'results') {
      if (changeForm.highest_package_lpa.trim()) payload.highest_package_lpa = Number(changeForm.highest_package_lpa);
      if (changeForm.average_package_lpa.trim()) payload.average_package_lpa = Number(changeForm.average_package_lpa);
      if (changeForm.placement_percent.trim()) payload.placement_percent = Number(changeForm.placement_percent);
      if (changeForm.details.trim()) {
        payload.results = changeForm.details.trim();
        payload.details = changeForm.details.trim();
      }
    } else {
      payload.announcement = changeForm.details.trim();
      payload.details = changeForm.details.trim();
    }

    try {
      const res = await api.post('/auth/owner-changes/', {
        target_type: targetType,
        action: 'update',
        title: changeForm.title || `${myInstDetail?.name ? myInstDetail.name + ' — ' : ''}${targetType} update request`,
        payload,
      });
      if (res.data?.changed_count === 0) {
        setMsg(res.data?.message || 'No changes detected against your currently approved profile. Only modified fields are submitted for approval.');
        return;
      }
      setChangeForm((prev) => ({ ...prev, title: '', details: '' }));
      const countText = typeof res.data?.changed_count === 'number' ? `${res.data.changed_count} changed field(s)` : 'Your modified fields';
      setMsg(`${countText} submitted for Super Admin approval! Unchanged fields were skipped, and updates go live once approved.`);
      loadSectionData();
    } catch (error: any) {
      setErr(error?.response?.data?.detail || error?.response?.data?.error || 'Could not submit change request.');
    }
  }

  async function handleSubmitInstitution(e: React.FormEvent) {
    e.preventDefault();
    const kind = instForm.section === 'boarding_school' ? 'boarding_school' : 'college';
    await api.post('/auth/registrations/', { ...instForm, kind });
    setInstForm({
      institution_name: '',
      section: 'boarding_school',
      city: '',
      state: '',
      address: '',
      pincode: '',
      official_email: '',
      official_phone: '',
      website: '',
      established_year: '',
      ownership: 'Private',
      boards: 'CBSE',
      boarding_type: 'Full Boarding',
      gender_type: 'Co-ed',
      grades_offered: 'Class IV to XII',
      annual_fee_min_inr: '',
      annual_fee_max_inr: '',
      logo_url: '',
      cover_image_url: '',
      facilities: '',
      description: '',
    });
    setMsg('Institution submitted for Super Admin approval.');
    loadSectionData();
  }

  async function handleCreateTeamMember(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/auth/team-members/', { ...teamForm, scope: 'owner' });
      setTeamForm({ name: '', email: '', role_title: 'Admissions Counsellor', password: '', permissions: ['view_leads'] });
      setMsg('Team member created with assigned permissions.');
      loadSectionData();
    } catch (e: any) {
      setErr(e?.response?.data?.detail || 'Could not create team member.');
    }
  }

  async function handleDeleteRow(endpoint: string, id: number, label: string) {
    if (!confirm(`Delete ${label} #${id}?`)) return;
    try {
      await api.delete(`${endpoint}${id}/`);
      setMsg(`${label} #${id} deleted.`);
      loadSectionData();
    } catch (e: any) {
      setErr(e?.response?.data?.detail || e?.response?.data?.error || `Failed to delete ${label}.`);
    }
  }

  async function loadRazorpayScript(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    if ((window as any).Razorpay) return true;
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
  }

  async function handleActivateFreePlan(planId: number) {
    setCheckingOutId(planId);
    setMsg('');
    setErr('');
    try {
      const res = await api.post('/subscriptions/test-checkout/', { plan_id: planId });
      setMsg(`Plan "${res.data?.plan || 'Free'}" activated!`);
      loadSectionData();
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Could not activate free plan.');
    } finally {
      setCheckingOutId(null);
    }
  }

  async function handleUnlockLead(leadId: number) {
    setUnlockingLeadId(leadId);
    setErr('');
    setMsg('');
    try {
      const res = await api.post(`/leads/${leadId}/unlock/`);
      const unlocked = res.data?.lead || res.data;
      if (unlocked?.id) {
        setLeads((prev) => prev.map((item) => (item.id === unlocked.id ? { ...item, ...unlocked, contact_locked: false, is_masked: false } : item)));
      }
      if (res.data?.entitlement) {
        setLeadEntitlement(res.data.entitlement);
      }
      setMsg('Student contact details unlocked!');
    } catch (error: any) {
      setErr(error?.response?.data?.error || error?.response?.data?.detail || 'Lead limit reached. Upgrade your plan to unlock more student contacts.');
    } finally {
      setUnlockingLeadId(null);
    }
  }

  async function handleResubmitField(e: React.FormEvent) {
    e.preventDefault();
    if (!resubmitTarget) return;
    setResubmitBusy(true);
    setErr('');
    setMsg('');
    try {
      await api.post(`/auth/field-approvals/${resubmitTarget.id}/resubmit/`, {
        submitted_value: resubmitTarget.value,
      });
      setMsg(`Resubmitted "${resubmitTarget.field_label}" for Super Admin approval (new revision created).`);
      setResubmitTarget(null);
      loadSectionData();
    } catch (error: any) {
      setErr(error?.response?.data?.error || error?.response?.data?.detail || 'Could not resubmit field.');
    } finally {
      setResubmitBusy(false);
    }
  }

  const ownerStatus = overview?.owner?.status;
  if (ownerStatus === 'rejected') {
    return (
      <div className="max-w-xl bg-white border border-rose-300 rounded-2xl p-6 shadow-sm space-y-3">
        <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold uppercase">
          Account Rejected
        </span>
        <h2 className="text-base font-bold text-slate-900">Your Institution Registration Was Not Approved</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Your institution account has been rejected by Super Admin. Please contact support or re-register with valid details.
        </p>
      </div>
    );
  }
  const pendingApprovalCount = changeRequests.filter((c) => c.status === 'pending').length;

  const inputCls = 'w-full px-3 py-2 text-xs rounded-lg bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500';
  const cardCls = 'bg-white border border-slate-200 rounded-xl shadow-xs';
  const rowCls = 'bg-slate-50 border border-slate-200 rounded-lg';

  if (isRestricted) {
    return (
      <div className="max-w-lg bg-white border border-amber-300 rounded-2xl p-6 shadow-sm space-y-3">
        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold uppercase">
          Permission Required
        </span>
        <h2 className="text-sm font-bold text-slate-900">Access Restricted ({requiredPerm})</h2>
        <p className="text-xs text-slate-600">
          Your team account does not currently have permission to access this section. Request permission from the Institution Owner below:
        </p>
        {msg && <div className="px-3 py-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}
        <textarea
          rows={2}
          value={permReason}
          onChange={(e) => setPermReason(e.target.value)}
          placeholder="Reason for requesting access..."
          className={inputCls}
        />
        <button onClick={handleRequestPermission} className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer">
          Request Permission
        </button>
      </div>
    );
  }

  const activePaidSub = subs.find((s) => {
    const notExpired = !s.expires_at || new Date(s.expires_at).getTime() > Date.now();
    return s.status === 'active' && notExpired && Number(s.plan_price_inr ?? s.price_inr ?? 0) > 0;
  });
  const serverFree = overview?.is_free_plan;
  const activePlanLabel = overview?.plan_name || overview?.active_plan || activePaidSub?.plan_name || 'Free';
  const isFreePlan =
    typeof serverFree === 'boolean'
      ? serverFree
      : leadsUpgradeRequired || (!activePaidSub && (activePlanLabel.toLowerCase().includes('free') || activePlanLabel.toLowerCase() === 'free'));

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-slate-900">{myInstDetail?.name || overview?.owner?.organization_name || 'Institution Partner'}</span>
          {myInstDetail?.city && <span className="text-slate-500">({myInstDetail.city}{myInstDetail.state ? `, ${myInstDetail.state}` : ''})</span>}
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isFreePlan ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
            {activePlanLabel} Plan
          </span>
        </div>
        {isFreePlan ? (
          <Link href="/owner/subscription" className="text-[11px] font-bold text-blue-600 hover:underline">
            Upgrade Plan to Unlock Student Phone &amp; Email Leads &rarr;
          </Link>
        ) : (
          <span className="text-[11px] font-semibold text-emerald-700">Paid Plan Active — Full Leads &amp; Features Unlocked</span>
        )}
      </div>
      {pendingApprovalCount > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Approval Waiting:</strong> You have <strong>{pendingApprovalCount}</strong> submitted change request(s) awaiting Super Admin approval. Your form remains unlocked — you can continue editing anytime.
          </span>
          <Link href="/owner/approvals" className="font-bold text-amber-800 underline">
            View Approval Status &rarr;
          </Link>
        </div>
      )}
      {msg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-[11px] underline cursor-pointer">Close</button>
        </div>
      )}
      {err && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">{err}</div>
      )}

      {(section === 'overview' || section === 'analytics') && (
        <div className="space-y-4">
          {/* Real-Time Analytics Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-xs">
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[11px]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Real-Time Live Analytics
              </span>
              {overview?.generated_at && (
                <span className="text-[11px] text-slate-500">
                  Updated {new Date(overview.generated_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadSectionData()}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                ↻ Refresh Live
              </button>
              <Link href="/owner/analytics" className="text-[11px] font-bold text-blue-600 hover:underline">
                Analytics View &rarr;
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Leads', val: overview?.leads_count ?? leads.length, sub: isFreePlan ? 'Contacts Masked' : 'Full Access', color: 'text-blue-600', href: '/owner/leads' },
              { label: 'New Leads', val: overview?.new_leads_count ?? leads.filter((l) => l.stage === 'new').length, sub: `${overview?.conversion_rate || '0.0%'} conversion`, color: 'text-cyan-600', href: '/owner/leads' },
              { label: 'Applications', val: overview?.applications_count ?? apps.length, sub: `${overview?.visits_count ?? 0} campus visits`, color: 'text-emerald-600', href: '/owner/admissions' },
              { label: 'Pending Approvals', val: changeRequests.filter((c) => c.status === 'pending').length, sub: `${changeRequests.length} total requests`, color: 'text-amber-600', href: '/owner/approvals' },
              { label: 'Reviews', val: overview?.reviews_count ?? reviews.length, sub: (overview?.reviews_count || reviews.length) ? `${overview?.avg_rating ?? (reviews.reduce((a, r) => a + Number(r.rating || 0), 0) / Math.max(1, reviews.length)).toFixed(1)} ★ avg` : 'No reviews yet', color: 'text-indigo-600', href: '/owner/reviews' },
              { label: 'Active Plan', val: activePlanLabel, sub: isFreePlan ? 'Upgrade to unlock' : 'Paid Active', color: isFreePlan ? 'text-amber-700' : 'text-violet-600', href: '/owner/subscription' },
            ].map((k) => (
              <Link key={k.label} href={k.href} className={`${cardCls} p-4 hover:border-blue-300 transition block`}>
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{k.label}</div>
                <div className={`text-xl font-extrabold mt-1 ${k.color}`}>{k.val}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{k.sub}</div>
              </Link>
            ))}
          </div>

          {/* Real-Time 7-Day Trend & Stage Funnel */}
          {(Array.isArray(overview?.trends_7d) || overview?.stage_breakdown) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={`${cardCls} p-4`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-slate-900">7-Day Live Enquiries &amp; Applications</h3>
                  <span className="text-[10px] text-slate-500">Live PostgreSQL timestamps</span>
                </div>
                <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                  {(overview?.trends_7d || []).map((t: any) => {
                    const maxVal = Math.max(1, ...(overview?.trends_7d || []).map((x: any) => Math.max(Number(x.leads || 0), Number(x.applications || 0))));
                    const lH = Math.max(6, Math.round((Number(t.leads || 0) / maxVal) * 76));
                    const aH = Math.max(4, Math.round((Number(t.applications || 0) / maxVal) * 76));
                    return (
                      <div key={t.date} className="flex flex-col items-center gap-1">
                        <div className="flex items-end gap-1 h-20">
                          <div style={{ height: `${lH}px` }} title={`${t.leads} leads`} className="w-2.5 rounded-t bg-blue-500" />
                          <div style={{ height: `${aH}px` }} title={`${t.applications} applications`} className="w-2.5 rounded-t bg-emerald-500" />
                        </div>
                        <span className="text-[10px] text-slate-500">{t.label}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 mt-2 text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-blue-500" /> Leads</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Applications</span>
                </div>
              </div>

              <div className={`${cardCls} p-4`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-slate-900">Real-Time Lead Funnel Breakdown</h3>
                  <span className="text-[11px] font-bold text-emerald-700">{overview?.conversion_rate || '0.0%'} Conversion</span>
                </div>
                <div className="space-y-2">
                  {(['new', 'contacted', 'counselled', 'applied', 'enrolled', 'lost'] as const).map((st) => {
                    const cnt = Number(overview?.stage_breakdown?.[st] ?? leads.filter((l) => l.stage === st).length);
                    const total = Math.max(1, Number(overview?.leads_count ?? leads.length));
                    const pct = Math.round((cnt / total) * 100);
                    return (
                      <div key={st} className="space-y-0.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="capitalize font-semibold text-slate-700">{st}</span>
                          <span className="font-bold text-slate-900">{cnt} ({pct}%)</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-blue-600" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Edit Institution Profile', desc: 'Courses, Fees, Cutoffs & FAQs', href: '/owner/institutions' },
              { label: 'Media & Gallery', desc: 'Upload Logo, Cover & Photos', href: '/owner/media' },
              { label: 'Leads & Enquiries CRM', desc: `${leads.length} enquiries from your profile`, href: '/owner/leads' },
              { label: 'Plans & Billing', desc: isFreePlan ? 'Unlock student phone & email' : 'View invoices & active plan', href: '/owner/subscription' },
            ].map((q) => (
              <Link key={q.label} href={q.href} className="p-3.5 rounded-xl bg-gradient-to-br from-[#06142e] to-[#0e2755] text-white hover:opacity-95 transition shadow-xs">
                <div className="text-xs font-bold">{q.label} &rarr;</div>
                <div className="text-[10px] text-slate-300 mt-0.5">{q.desc}</div>
              </Link>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`${cardCls} p-4`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-xs font-bold text-slate-900">Recent Counselling Leads ({leads.length})</h2>
                <DataActionsBar rows={leads} filename="owner_overview_leads" title="Owner Leads" onRefresh={loadSectionData} disableExport={isFreePlan} />
              </div>
              {leads.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No counselling leads for your institution yet.</p>
              ) : (
                leads.slice(0, 6).map((l) => (
                  <div key={l.id} className={`p-2.5 ${rowCls} flex items-center justify-between text-xs mb-1.5`}>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{l.name}</div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {(l.contact_locked || isFreePlan) ? <span className="font-mono text-amber-800 font-semibold">🔒 {l.phone || 'XXXXXXXXXX'} · {l.email || 'u******@***.com'}</span> : `${l.phone}${l.email ? ' · ' + l.email : ''}`}
                        {l.stream_interest ? ` · ${l.stream_interest}` : ''}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-700 uppercase shrink-0">{l.stage}</span>
                  </div>
                ))
              )}
            </div>

            <div className={`${cardCls} p-4 space-y-2`}>
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900">Recent Approval Requests ({changeRequests.length})</h2>
                <Link href="/owner/approvals" className="text-[11px] font-semibold text-blue-600 hover:underline">View All &rarr;</Link>
              </div>
              {changeRequests.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No profile change requests submitted yet.</p>
              ) : (
                changeRequests.slice(0, 6).map((cr) => (
                  <div key={cr.id} className={`p-2.5 ${rowCls} flex items-center justify-between gap-2 text-xs`}>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{cr.title}</div>
                      {cr.rejection_reason && <div className="text-[10px] text-rose-600 truncate">{cr.rejection_reason}</div>}
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                      cr.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : cr.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                    }`}>{cr.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {(section === 'institutions' || section === 'new_school') && (
        <div className="space-y-4">
          {section === 'institutions' && instLoading && !myInstDetail ? (
            <div className={`${cardCls} p-8 text-center text-xs text-slate-500 font-medium`}>
              Loading your live institution profile...
            </div>
          ) : (
            <>
          {section === 'institutions' && myInstDetail && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setInstViewMode('edit_mine')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    instViewMode === 'edit_mine' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Edit My Institution ({myInstDetail.name})
                </button>
                <button
                  type="button"
                  onClick={() => setInstViewMode('add_branch')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    instViewMode === 'add_branch' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  + Add / Claim Another Branch
                </button>
              </div>
              <span className="text-[11px] text-amber-700 font-semibold">
                Every edit goes to Super Admin Approval before going live
              </span>
            </div>
          )}

          {section === 'institutions' && myInstDetail && instViewMode === 'edit_mine' ? (
            <div className={`${cardCls} p-5`}>
              {myInstKind === 'boarding_school' ? (
                <BoardingSchoolWizard
                  initialData={myInstDetail}
                  ownerApprovalMode
                  onSaved={async (m) => {
                    setMsg(m);
                    loadSectionData();
                  }}
                />
              ) : (
                <AddInstitutionWizard
                  initialData={myInstDetail}
                  ownerApprovalMode
                  onSaved={async (m) => {
                    setMsg(m);
                    loadSectionData();
                  }}
                />
              )}
            </div>
          ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleSubmitInstitution} className={`lg:col-span-2 ${cardCls} p-5 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Add / Claim School or College Branch (All Fields)</h2>
              <button
                type="button"
                onClick={() => setShowInstPreview(true)}
                className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 cursor-pointer"
              >
                👁 Preview Before Submitting
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input type="text" required value={instForm.institution_name} onChange={(e) => setInstForm({ ...instForm, institution_name: e.target.value })} placeholder="Institution / School Name *" className={inputCls} />
              <select value={instForm.section} onChange={(e) => setInstForm({ ...instForm, section: e.target.value })} className={inputCls}>
                <option value="boarding_school">Boarding School</option>
                <option value="engineering">Engineering College</option>
                <option value="management">Management College</option>
              </select>
              <input type="text" required value={instForm.city} onChange={(e) => setInstForm({ ...instForm, city: e.target.value })} placeholder="City *" className={inputCls} />
              <input type="text" required value={instForm.state} onChange={(e) => setInstForm({ ...instForm, state: e.target.value })} placeholder="State *" className={inputCls} />
              <input type="text" value={instForm.address} onChange={(e) => setInstForm({ ...instForm, address: e.target.value })} placeholder="Full Campus Address" className={inputCls} />
              <input type="text" value={instForm.pincode} onChange={(e) => setInstForm({ ...instForm, pincode: e.target.value })} placeholder="Pincode" className={inputCls} />
              <input type="email" value={instForm.official_email} onChange={(e) => setInstForm({ ...instForm, official_email: e.target.value })} placeholder="Official Email" className={inputCls} />
              <input type="tel" value={instForm.official_phone} onChange={(e) => setInstForm({ ...instForm, official_phone: e.target.value })} placeholder="Official Phone" className={inputCls} />
              <input type="url" value={instForm.website} onChange={(e) => setInstForm({ ...instForm, website: e.target.value })} placeholder="Official Website URL (https://...)" className={inputCls} />
              <input type="text" value={instForm.established_year} onChange={(e) => setInstForm({ ...instForm, established_year: e.target.value })} placeholder="Established Year (e.g. 1998)" className={inputCls} />
              <input type="text" value={instForm.boards} onChange={(e) => setInstForm({ ...instForm, boards: e.target.value })} placeholder={instForm.section === 'boarding_school' ? 'Boards (CBSE, ICSE, IB)' : 'Accreditation (AICTE, NAAC, NBA)'} className={inputCls} />
              <select value={instForm.ownership} onChange={(e) => setInstForm({ ...instForm, ownership: e.target.value })} className={inputCls}>
                <option value="Private">Private</option>
                <option value="Government">Government</option>
                <option value="Trust / Society">Trust / Society</option>
              </select>
              {instForm.section === 'boarding_school' && (
                <>
                  <select value={instForm.boarding_type} onChange={(e) => setInstForm({ ...instForm, boarding_type: e.target.value })} className={inputCls}>
                    <option value="Full Boarding">Full Boarding</option>
                    <option value="Day Cum Boarding">Day Cum Boarding</option>
                    <option value="Weekly Boarding">Weekly Boarding</option>
                    <option value="Day Boarding">Day Boarding</option>
                  </select>
                  <select value={instForm.gender_type} onChange={(e) => setInstForm({ ...instForm, gender_type: e.target.value })} className={inputCls}>
                    <option value="Co-ed">Co-ed</option>
                    <option value="Boys">Boys</option>
                    <option value="Girls">Girls</option>
                  </select>
                  <input type="text" value={instForm.grades_offered} onChange={(e) => setInstForm({ ...instForm, grades_offered: e.target.value })} placeholder="Grades Offered (e.g. Class IV to XII)" className={inputCls} />
                </>
              )}
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={instForm.annual_fee_min_inr} onChange={(e) => setInstForm({ ...instForm, annual_fee_min_inr: e.target.value })} placeholder="Min Annual Fee (₹)" className={inputCls} />
                <input type="number" value={instForm.annual_fee_max_inr} onChange={(e) => setInstForm({ ...instForm, annual_fee_max_inr: e.target.value })} placeholder="Max Annual Fee (₹)" className={inputCls} />
              </div>
              <ImageUploadField label="Logo Image" value={instForm.logo_url} onChange={(val) => setInstForm({ ...instForm, logo_url: val })} placeholder="Logo URL or upload" />
              <ImageUploadField label="Cover Banner Image" value={instForm.cover_image_url} onChange={(val) => setInstForm({ ...instForm, cover_image_url: val })} placeholder="Cover Banner URL or upload" />
            </div>
            <input type="text" value={instForm.facilities} onChange={(e) => setInstForm({ ...instForm, facilities: e.target.value })} placeholder="Key Facilities (comma-separated, e.g. Smart Classrooms, Hostel, Swimming Pool, Labs)" className={inputCls} />
            <textarea rows={3} value={instForm.description} onChange={(e) => setInstForm({ ...instForm, description: e.target.value })} placeholder="About / Campus Overview & Highlights..." className={inputCls} />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:opacity-95 text-white text-xs font-semibold cursor-pointer">Submit for Super Admin Approval</button>
          </form>
          <div className={`${cardCls} p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-xs font-bold text-slate-900">Submitted Institutions ({registrations.length})</h2>
              <DataActionsBar rows={registrations} filename="owner_institutions" title="Submitted Institutions" onRefresh={loadSectionData} />
            </div>
            {registrations.map((r) => (
              <div key={r.id} className={`p-3 ${rowCls} flex items-center justify-between text-xs mb-2`}>
                <div>
                  <div className="font-semibold text-slate-900">{r.institution_name}</div>
                  <div className="text-[11px] text-slate-500">{r.section} &bull; {r.city}, {r.state}</div>
                  {r.rejection_reason && <div className="text-[11px] text-rose-600 mt-0.5">Rejection Reason: {r.rejection_reason}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 uppercase">{r.status}</span>
                  <button onClick={() => handleDeleteRow('/auth/registrations/', r.id, 'Submission')} className="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] cursor-pointer">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
          )}
            </>
          )}
        </div>
      )}

      {section === 'profile' && (
        instLoading && !myInstDetail ? (
          <div className={`${cardCls} p-8 text-center text-xs text-slate-500 font-medium`}>
            Loading your live institution profile...
          </div>
        ) : myInstDetail ? (
          <div className="space-y-4">
            <div className={`${cardCls} p-5`}>
              {myInstKind === 'boarding_school' ? (
                <BoardingSchoolWizard
                  initialData={myInstDetail}
                  ownerApprovalMode
                  onSaved={async (m) => {
                    setMsg(m);
                    loadSectionData();
                  }}
                />
              ) : (
                <AddInstitutionWizard
                  initialData={myInstDetail}
                  ownerApprovalMode
                  onSaved={async (m) => {
                    setMsg(m);
                    loadSectionData();
                  }}
                />
              )}
            </div>
            <div className={`${cardCls} p-4 space-y-2`}>
              <h2 className="text-xs font-bold text-slate-900">Submitted Profile Change Requests ({changeRequests.length})</h2>
              {changeRequests.map((cr) => (
                <div key={cr.id} className={`p-3 ${rowCls} text-xs flex items-center justify-between gap-2`}>
                  <div>
                    <div className="font-semibold text-slate-900">{cr.title} <span className="text-[10px] text-blue-600 font-semibold">[{cr.target_type}]</span></div>
                    {cr.rejection_reason && <div className="text-[11px] text-rose-600 mt-0.5">Rejected Reason: {cr.rejection_reason}</div>}
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${cr.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : cr.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>{cr.status}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className={`${cardCls} p-6 text-center space-y-2 text-xs`}>
            <p className="font-semibold text-slate-800">No approved institution linked yet.</p>
            <Link href="/owner/institutions" className="inline-block px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold">Go to My Institution &rarr;</Link>
          </div>
        )
      )}

      {(section === 'media' || section === 'results' || section === 'announcements') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={(e) => handleSubmitChangeRequest(e, section)} className={`${cardCls} p-5 space-y-3`}>
            <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
              All changes here require <strong>Super Admin Approval</strong> and will <strong>NOT</strong> appear on the live site until approved.
            </div>
            <h2 className="text-sm font-bold text-slate-900 capitalize">
              {section === 'media' ? 'Media & Gallery Update' : `Submit ${section} Update`}
            </h2>
            <input
              type="text"
              required
              value={changeForm.title}
              onChange={(e) => setChangeForm({ ...changeForm, title: e.target.value })}
              placeholder={`Summary title for ${section} update *`}
              className={inputCls}
            />

            {section === 'media' && (
              <>
                <ImageUploadField
                  label="Logo Image (JPG/PNG/WebP)"
                  value={changeForm.logo_url}
                  onChange={(val) => setChangeForm({ ...changeForm, logo_url: val })}
                  placeholder="Logo Image URL or upload"
                />
                <ImageUploadField
                  label="Cover Banner Image (JPG/PNG/WebP)"
                  value={changeForm.cover_image_url}
                  onChange={(val) => setChangeForm({ ...changeForm, cover_image_url: val })}
                  placeholder="Cover Banner URL or upload"
                />
                <ImageUploadField
                  label="Upload & Append Gallery Photo"
                  value=""
                  onChange={(url) => {
                    if (url) {
                      setChangeForm((prev) => ({
                        ...prev,
                        gallery_urls: prev.gallery_urls ? `${prev.gallery_urls}\n${url}` : url,
                      }));
                    }
                  }}
                  placeholder="Upload a photo to add to gallery..."
                />
                <textarea
                  rows={3}
                  value={changeForm.gallery_urls}
                  onChange={(e) => setChangeForm({ ...changeForm, gallery_urls: e.target.value })}
                  placeholder="Gallery Image URLs (one per line or comma-separated)..."
                  className={inputCls}
                />
                {changeForm.gallery_urls.trim() && (
                  <div className="grid grid-cols-3 gap-2">
                    {changeForm.gallery_urls
                      .split(/[\n,]+/)
                      .map((u) => u.trim())
                      .filter(Boolean)
                      .map((u, idx) => (
                        <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                          <img src={u} alt={`Gallery ${idx + 1}`} className="w-full h-16 object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              const next = changeForm.gallery_urls
                                .split(/[\n,]+/)
                                .map((x) => x.trim())
                                .filter((x, k) => x && k !== idx);
                              setChangeForm({ ...changeForm, gallery_urls: next.join('\n') });
                            }}
                            className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold opacity-90 cursor-pointer"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                  </div>
                )}
                <textarea
                  rows={2}
                  value={changeForm.details}
                  onChange={(e) => setChangeForm({ ...changeForm, details: e.target.value })}
                  placeholder="Notes for Super Admin reviewer (optional)..."
                  className={inputCls}
                />
              </>
            )}

            {section === 'results' && (
              <>
                {myInstKind === 'college' && (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Highest Pkg (LPA)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={changeForm.highest_package_lpa}
                        onChange={(e) => setChangeForm({ ...changeForm, highest_package_lpa: e.target.value })}
                        placeholder="e.g. 42.5"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Avg Pkg (LPA)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={changeForm.average_package_lpa}
                        onChange={(e) => setChangeForm({ ...changeForm, average_package_lpa: e.target.value })}
                        placeholder="e.g. 9.2"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Placement %</label>
                      <input
                        type="number"
                        step="0.1"
                        value={changeForm.placement_percent}
                        onChange={(e) => setChangeForm({ ...changeForm, placement_percent: e.target.value })}
                        placeholder="e.g. 92"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
                <textarea
                  rows={4}
                  value={changeForm.details}
                  onChange={(e) => setChangeForm({ ...changeForm, details: e.target.value })}
                  placeholder="Enter updated placement highlights, top recruiters, or board results..."
                  className={inputCls}
                />
              </>
            )}

            {section === 'announcements' && (
              <textarea
                rows={4}
                required
                value={changeForm.details}
                onChange={(e) => setChangeForm({ ...changeForm, details: e.target.value })}
                placeholder="Enter admission dates, scholarship notice, or campus announcement..."
                className={inputCls}
              />
            )}

            <button type="submit" className="w-full py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:opacity-95 text-white text-xs font-semibold cursor-pointer">
              Submit for Super Admin Approval
            </button>
          </form>
          <div className={`lg:col-span-2 ${cardCls} p-4 space-y-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-slate-900">Change Requests &amp; Status ({changeRequests.length})</h2>
              <DataActionsBar rows={changeRequests} filename="owner_change_requests" title="Owner Change Requests" onRefresh={loadSectionData} />
            </div>
            {changeRequests.map((cr) => (
              <div key={cr.id} className={`p-3 ${rowCls} text-xs flex items-center justify-between gap-2`}>
                <div>
                  <div className="font-semibold text-slate-900">{cr.title} <span className="text-[10px] text-blue-600 font-semibold">[{cr.target_type}]</span></div>
                  {cr.rejection_reason && <div className="text-[11px] text-rose-600 mt-0.5">Rejected Reason: {cr.rejection_reason}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${cr.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : cr.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>{cr.status}</span>
                  <button onClick={() => handleDeleteRow('/auth/owner-changes/', cr.id, 'Change Request')} className="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] cursor-pointer">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'approvals' && (
        <div className="space-y-4">
          <OtpChangeApprovalPanel />
          {/* Field-Level Approval Status & Revision History */}
          <div className={`${cardCls} p-4 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold text-slate-900">
                  Field-Level Approval Status &amp; History ({fieldCounts.all || fieldApprovals.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Only fields you modified are submitted for review. Rejected or revision-requested fields can be edited and resubmitted below.
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'all', label: `All (${fieldCounts.all})` },
                  { id: 'pending', label: `Pending (${fieldCounts.pending})` },
                  { id: 'approved', label: `Approved (${fieldCounts.approved})` },
                  { id: 'revision_requested', label: `Revision (${fieldCounts.revision_requested})` },
                  { id: 'rejected', label: `Rejected (${fieldCounts.rejected})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFaFilter(t.id as any)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                      faFilter === t.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {fieldApprovals.filter((f) => faFilter === 'all' || f.status === faFilter).length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No field-level approval records in this tab yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Field</th>
                      <th className="px-3 py-2">Previous Approved</th>
                      <th className="px-3 py-2">Submitted Value</th>
                      <th className="px-3 py-2">Status &amp; Remarks</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fieldApprovals
                      .filter((f) => faFilter === 'all' || f.status === faFilter)
                      .map((rec) => {
                        const formatVal = (v: any) =>
                          v === null || v === undefined || v === ''
                            ? '—'
                            : Array.isArray(v)
                            ? v.join(', ')
                            : typeof v === 'object'
                            ? JSON.stringify(v)
                            : String(v);
                        const canResubmit = rec.status === 'rejected' || rec.status === 'revision_requested';
                        return (
                          <tr key={rec.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2 align-top">
                              <div className="font-bold text-slate-900">{rec.field_label || rec.field_name}</div>
                              <div className="text-[10px] text-slate-400">
                                {rec.institution_name} · Rev #{rec.revision_number || 1}
                              </div>
                            </td>
                            <td className="px-3 py-2 align-top text-slate-500 max-w-[200px] break-words">
                              {formatVal(rec.previous_value)}
                            </td>
                            <td className="px-3 py-2 align-top text-slate-900 font-medium max-w-[200px] break-words">
                              {formatVal(rec.submitted_value)}
                            </td>
                            <td className="px-3 py-2 align-top">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  rec.status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : rec.status === 'rejected'
                                    ? 'bg-rose-100 text-rose-700'
                                    : rec.status === 'revision_requested'
                                    ? 'bg-indigo-100 text-indigo-700'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {String(rec.status || 'pending').replace(/_/g, ' ')}
                              </span>
                              {rec.admin_remarks && (
                                <div className="text-[11px] text-rose-700 mt-1">Admin Remarks: {rec.admin_remarks}</div>
                              )}
                              {rec.reviewed_at && (
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  Reviewed: {new Date(rec.reviewed_at).toLocaleString()}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2 align-top text-right">
                              {canResubmit ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setResubmitTarget({
                                      id: rec.id,
                                      field_label: rec.field_label || rec.field_name,
                                      value: formatVal(rec.submitted_value) === '—' ? '' : formatVal(rec.submitted_value),
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Edit &amp; Resubmit
                                </button>
                              ) : (
                                <span className="text-[10px] text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}

            {resubmitTarget && (
              <form onSubmit={handleResubmitField} className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-900">
                    Resubmit Field: {resubmitTarget.field_label}
                  </span>
                  <button type="button" onClick={() => setResubmitTarget(null)} className="text-[11px] text-slate-600 hover:underline cursor-pointer">
                    Cancel
                  </button>
                </div>
                <textarea
                  rows={2}
                  required
                  value={resubmitTarget.value}
                  onChange={(e) => setResubmitTarget({ ...resubmitTarget, value: e.target.value })}
                  placeholder={`Enter updated value for ${resubmitTarget.field_label}...`}
                  className={inputCls}
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={resubmitBusy}
                    className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {resubmitBusy ? 'Submitting...' : 'Submit New Revision'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className={`${cardCls} p-4 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-slate-900">Registrations &amp; Submission Batches ({changeRequests.length + registrations.length})</h2>
              <DataActionsBar rows={[...changeRequests, ...registrations]} filename="owner_approvals" title="Owner Approvals" onRefresh={loadSectionData} />
            </div>
            {changeRequests.length === 0 && registrations.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No approval requests or registrations yet.</p>
            ) : (
              [...changeRequests.map((c) => ({ ...c, _kind: 'change' })), ...registrations.map((r) => ({ ...r, _kind: 'reg' }))].map((item, idx) => {
                const decisions = item.payload?.field_decisions || {};
                const decEntries = Object.entries(decisions) as [string, { status: string; reason?: string }][];
                return (
                  <div key={idx} className={`p-3 ${rowCls} text-xs space-y-2`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {item.title || item.institution_name}{' '}
                          <span className="text-[10px] text-blue-600 font-semibold uppercase">
                            [{item._kind === 'reg' ? 'Institution Registration' : item.target_type || 'profile'}]
                          </span>
                        </div>
                        {item.created_at && (
                          <div className="text-[10px] text-slate-400">{new Date(item.created_at).toLocaleString()}</div>
                        )}
                        {item.rejection_reason && (
                          <div className="text-[11px] text-rose-600 font-medium mt-0.5">Reason: {item.rejection_reason}</div>
                        )}
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${item.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : item.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>{item.status}</span>
                    </div>
                    {decEntries.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/70">
                        {decEntries.map(([fk, fv]) => (
                          <span
                            key={fk}
                            className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              fv.status === 'rejected'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {fk.replace(/_/g, ' ')}: {fv.status.toUpperCase()}
                            {fv.status === 'rejected' && fv.reason ? ` (${fv.reason})` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`${cardCls} p-4 space-y-2`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">Notification History ({ownerNotifs.length})</h3>
                <button type="button" onClick={loadSectionData} className="text-[11px] text-blue-600 font-semibold hover:underline cursor-pointer">Refresh</button>
              </div>
              {ownerNotifs.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">No notifications yet.</p>
              ) : (
                ownerNotifs.slice(0, 20).map((n) => (
                  <div key={n.id} className={`p-2.5 ${rowCls} text-xs`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{n.title}</span>
                      <span className="text-[10px] text-slate-400">{new Date(n.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">{n.body}</p>
                  </div>
                ))
              )}
            </div>

            <div className={`${cardCls} p-4 space-y-2`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">Approval &amp; Activity Logs ({auditLogs.length})</h3>
                <DataActionsBar rows={auditLogs} filename="owner_activity_logs" title="Owner Activity Logs" onRefresh={loadSectionData} />
              </div>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">No activity logs yet.</p>
              ) : (
                auditLogs.slice(0, 25).map((log) => (
                  <div key={log.id} className={`p-2.5 ${rowCls} text-xs flex items-start justify-between gap-2`}>
                    <div>
                      <div className="font-semibold text-slate-900 uppercase text-[10px]">{String(log.action || '').replace(/_/g, ' ')}</div>
                      <div className="text-[11px] text-slate-600">
                        {log.details?.title || log.target_type} {log.details?.reason ? `— Reason: ${log.details.reason}` : ''}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {(section === 'leads' || section === 'enquiries') && (() => {
        const ent = leadEntitlement || overview?.lead_entitlement || null;
        const planName = ent?.plan_name || activePlanLabel;
        const unlimited = Boolean(ent?.unlimited);
        const maxLeads = Number(ent?.max_leads ?? ent?.lead_limit ?? 0);
        const leadsUsed = Number(ent?.leads_used ?? 0);
        const leadsRemaining = unlimited ? null : Number(ent?.leads_remaining ?? Math.max(0, maxLeads - leadsUsed));
        const pctUsed = !unlimited && maxLeads > 0 ? Math.min(100, Math.round((leadsUsed / maxLeads) * 100)) : 0;
        const limitReached = !unlimited && (leadsRemaining ?? 0) <= 0;

        return (
        <div className="space-y-4">
          {/* Owner Lead Usage Dashboard */}
          <div className={`${cardCls} p-4 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">Plan Lead Allowance &amp; Usage</h2>
                <p className="text-[11px] text-slate-500">
                  Current Plan: <strong className="text-slate-800">{planName}</strong>
                  {ent?.starts_at ? ` · Start: ${String(ent.starts_at).slice(0, 10)}` : ''}
                  {ent?.expires_at ? ` · Expiry: ${String(ent.expires_at).slice(0, 10)}` : ''}
                </p>
              </div>
              {(isFreePlan || limitReached || (!unlimited && (leadsRemaining ?? 0) <= 3)) && (
                <Link
                  href="/owner/subscription"
                  className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold text-xs shadow-xs"
                >
                  Upgrade Your Plan &rarr;
                </Link>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] uppercase font-bold text-slate-400">Plan Allowance</div>
                <div className="text-base font-extrabold text-slate-900 mt-0.5">{unlimited ? 'Unlimited' : `${maxLeads} Leads`}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] uppercase font-bold text-slate-400">Leads Received</div>
                <div className="text-base font-extrabold text-slate-900 mt-0.5">{ent?.total_leads ?? ent?.leads_received ?? leads.length}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200">
                <div className="text-[10px] uppercase font-bold text-blue-600">Leads Unlocked</div>
                <div className="text-base font-extrabold text-blue-900 mt-0.5">{leadsUsed}</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${limitReached ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50/70 border-emerald-200'}`}>
                <div className={`text-[10px] uppercase font-bold ${limitReached ? 'text-rose-600' : 'text-emerald-700'}`}>Remaining</div>
                <div className={`text-base font-extrabold mt-0.5 ${limitReached ? 'text-rose-800' : 'text-emerald-900'}`}>
                  {unlimited ? '∞' : leadsRemaining}
                </div>
              </div>
            </div>

            {!unlimited && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className={limitReached ? 'text-rose-700' : 'text-slate-700'}>
                    {leadsUsed} / {maxLeads} Leads Used
                  </span>
                  <span className="text-slate-500">{pctUsed}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${limitReached ? 'bg-rose-600' : pctUsed >= 80 ? 'bg-amber-500' : 'bg-blue-600'}`}
                    style={{ width: `${pctUsed}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {(isFreePlan || leadsUpgradeRequired || limitReached) && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/70 to-blue-50/50 border border-amber-300 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
              <div className="space-y-1.5 max-w-2xl">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-bold text-amber-900 uppercase">
                  {isFreePlan ? 'Free Plan Active' : 'Lead Limit Reached'} · {leads.length} Student Lead{leads.length !== 1 ? 's' : ''}
                </span>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {isFreePlan ? 'Upgrade to Unlock Student Contact Details' : 'Your Plan Lead Allowance Has Been Used'}
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {isFreePlan
                    ? 'Upgrade to an eligible paid plan to unlock full parent phone numbers, email addresses, and CSV exports.'
                    : `You have unlocked all ${maxLeads} student leads included in your ${planName} plan. Upgrade your plan to unlock additional student leads.`}
                </p>
              </div>
              <div className="flex flex-col items-stretch sm:items-end gap-1.5 shrink-0">
                <Link
                  href="/owner/subscription"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold text-xs text-center shadow-xs"
                >
                  Upgrade Your Plan &rarr;
                </Link>
              </div>
            </div>
          )}

          {(() => {
            const q = leadSearch.trim().toLowerCase();
            const filteredLeads = q
              ? leads.filter((l) =>
                  [l.name, l.phone, l.email, l.city_preference, l.stream_interest, l.stage, l.college_name, l.boarding_school_name]
                    .some((v) => String(v || '').toLowerCase().includes(q))
                )
              : leads;
            return (
          <div className={`${cardCls} p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs font-bold text-slate-900">
                  {section === 'enquiries' ? `Counselling Enquiries (${filteredLeads.length})` : `Leads CRM (${filteredLeads.length})`}
                </h2>
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search student, city, stage..."
                  className="px-2.5 py-1 text-[11px] rounded-lg border border-slate-300 bg-white text-slate-900 w-44 sm:w-56"
                />
              </div>
              <DataActionsBar rows={filteredLeads} filename="owner_leads" title="Leads CRM" onRefresh={loadSectionData} disableExport={isFreePlan} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-500 border-b border-slate-200">
                  <tr><th className="py-2 pr-3">Student &amp; Date</th><th className="py-2 pr-3">Phone</th><th className="py-2 pr-3">Email</th><th className="py-2 pr-3">Class / Board / Location / Requirements</th><th className="py-2 pr-3">Stage</th><th className="py-2 text-right">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredLeads.map((l) => {
                    const locked = Boolean(l.contact_locked || l.is_masked);
                    const canUnlock = Boolean(locked && l.can_unlock);
                    return (
                    <tr key={l.id}>
                      <td className="py-2 pr-3">
                        <div className="font-semibold text-slate-900">{l.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {l.created_at ? new Date(l.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent'}
                          {(l.college_name || l.boarding_school_name) ? ` · ${l.college_name || l.boarding_school_name}` : ''}
                        </div>
                      </td>
                      <td className="py-2 pr-3 text-slate-700">
                        {locked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[11px] font-bold">
                            🔒 {l.phone || 'XXXXXXXXXX'}
                          </span>
                        ) : (
                          <a href={`tel:${l.phone}`} className="font-mono font-semibold text-blue-700 hover:underline">{l.phone}</a>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-slate-700">
                        {locked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[11px] font-bold">
                            🔒 {l.email || 'u******@***.com'}
                          </span>
                        ) : (
                          l.email ? <a href={`mailto:${l.email}`} className="text-blue-700 hover:underline">{l.email}</a> : '—'
                        )}
                      </td>
                      <td className="py-2 pr-3 text-slate-600">{[l.stream_interest, l.city_preference, l.budget_range, l.message].filter(Boolean).join(' · ') || '—'}</td>
                      <td className="py-2 pr-3">
                        <select value={l.stage} onChange={async (e) => { await api.patch(`/leads/${l.id}/`, { stage: e.target.value }); loadSectionData(); }} className="px-2 py-1 text-[11px] rounded bg-slate-50 border border-slate-300 text-slate-900">
                          {['new', 'contacted', 'counselled', 'applied', 'enrolled'].map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </td>
                      <td className="py-2 text-right whitespace-nowrap">
                        {locked ? (
                          canUnlock ? (
                            <button
                              type="button"
                              disabled={unlockingLeadId === l.id}
                              onClick={() => handleUnlockLead(l.id)}
                              className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] cursor-pointer disabled:opacity-50"
                            >
                              {unlockingLeadId === l.id ? 'Unlocking...' : 'Unlock Contact'}
                            </button>
                          ) : (
                            <Link href="/owner/subscription" className="px-2 py-1 rounded bg-amber-100 text-amber-900 font-bold text-[10px] hover:bg-amber-200">
                              Upgrade Plan
                            </Link>
                          )
                        ) : (
                          <button onClick={() => handleDeleteRow('/leads/', l.id, 'Lead')} className="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] cursor-pointer">Delete</button>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredLeads.length === 0 && (
                <div className="py-6 text-center text-xs text-slate-500">
                  {q ? `No leads match "${leadSearch}".` : 'No leads recorded yet.'}
                </div>
              )}
            </div>
          </div>
            );
          })()}
          {section === 'enquiries' && (
            <div className={`${cardCls} p-4 space-y-3`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">Direct Support &amp; Partner Enquiries ({tickets.length})</h3>
                <Link href="/owner/support" className="text-xs font-semibold text-blue-600 hover:underline">+ New Enquiry Ticket</Link>
              </div>
              {tickets.length === 0 ? (
                <p className="text-xs text-slate-500">No support enquiries yet. Click &ldquo;+ New Enquiry Ticket&rdquo; to submit one.</p>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className={`p-3 ${rowCls} text-xs flex justify-between gap-2`}>
                    <div>
                      <div className="font-semibold text-slate-900">{t.subject}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{t.message}</div>
                    </div>
                    <span className="px-2 py-0.5 h-fit rounded bg-blue-100 text-blue-700 font-semibold uppercase text-[10px]">{t.status}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
        );
      })()}

      {(section === 'admissions' || section === 'selection') && (
        <div className={`${cardCls} p-4 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-slate-900">{section === 'selection' ? 'Selection Queue' : 'Student Applications'} ({apps.length})</h2>
            <div className="flex flex-wrap items-center gap-2">
              <select value={appStatusFilter} onChange={(e) => setAppStatusFilter(e.target.value)} className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-50 border border-slate-300 text-slate-800">
                <option value="all">All Statuses</option>
                {['submitted', 'pending', 'called', 'not_called', 'callback_scheduled', 'under_review', 'shortlisted', 'interview_scheduled', 'offer_issued', 'enrolled', 'rejected'].map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
              <select value={appSortBy} onChange={(e) => setAppSortBy(e.target.value as any)} className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-50 border border-slate-300 text-slate-800">
                <option value="newest">Sort: Newest</option>
                <option value="name">Sort: Name A–Z</option>
                <option value="status">Sort: Status</option>
              </select>
              <DataActionsBar rows={apps} filename={`owner_${section}`} title={section} onRefresh={loadSectionData} disableExport={isFreePlan} />
            </div>
          </div>
          {apps
            .filter((a) => appStatusFilter === 'all' || a.status === appStatusFilter)
            .slice()
            .sort((a, b) => {
              if (appSortBy === 'name') return String(a.applicant_name || '').localeCompare(String(b.applicant_name || ''));
              if (appSortBy === 'status') return String(a.status || '').localeCompare(String(b.status || ''));
              return Number(b.id || 0) - Number(a.id || 0);
            })
            .map((a) => (
              <div key={a.id} className={`p-3 ${rowCls} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                <div className="text-slate-700">
                  <strong className="text-slate-900">{a.applicant_name}</strong> &rarr; {a.institution_name} ({a.course_or_grade || a.target_programme || 'General Admission'})
                  {a.phone && (
                    <span className={`ml-2 text-[11px] font-mono ${a.contact_locked || isFreePlan ? 'px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-bold' : 'text-slate-500'}`}>
                      {a.contact_locked || isFreePlan ? `🔒 ${a.phone}` : `· ${a.phone}`}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOfferModalApp(a);
                      setOfferForm({
                        program_or_grade: a.course_or_grade || a.target_programme || '',
                        fee_summary: '',
                        scholarship_note: '',
                        valid_days: '14',
                      });
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold cursor-pointer"
                  >
                    Issue Offer
                  </button>
                  <select value={a.status} onChange={async (e) => { await api.patch(`/applications/${a.id}/`, { status: e.target.value }); loadSectionData(); }} className="px-2 py-1 text-[11px] rounded bg-white border border-slate-300 text-slate-900">
                    {['submitted', 'pending', 'called', 'not_called', 'callback_scheduled', 'under_review', 'shortlisted', 'interview_scheduled', 'offer_issued', 'enrolled', 'rejected'].map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                  <button onClick={() => handleDeleteRow('/applications/', a.id, 'Application')} className="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] cursor-pointer">Delete</button>
                </div>
              </div>
            ))}

          {offerModalApp && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setOfferBusy(true);
                setErr('');
                try {
                  await api.post('/parent/offers/', {
                    user_id: offerModalApp.user,
                    application_id: offerModalApp.id,
                    college_id: offerModalApp.college || undefined,
                    boarding_school_id: offerModalApp.boarding_school || undefined,
                    institution_name: offerModalApp.institution_name || myInstDetail?.name || 'Partner Institution',
                    program_or_grade: offerForm.program_or_grade,
                    fee_summary: offerForm.fee_summary,
                    scholarship_note: offerForm.scholarship_note,
                    valid_days: Number(offerForm.valid_days || 14),
                  });
                  await api.patch(`/applications/${offerModalApp.id}/`, { status: 'offer_issued' }).catch(() => null);
                  setOfferModalApp(null);
                  setMsg(`Admission Offer issued to ${offerModalApp.applicant_name}!`);
                  loadSectionData();
                } catch (error: any) {
                  setErr(error?.response?.data?.error || 'Could not issue offer.');
                } finally {
                  setOfferBusy(false);
                }
              }}
              className="mt-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-950">
                  Issue Official Admission Offer — {offerModalApp.applicant_name}
                </span>
                <button type="button" onClick={() => setOfferModalApp(null)} className="text-[11px] text-slate-600 underline cursor-pointer">
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={offerForm.program_or_grade}
                  onChange={(e) => setOfferForm({ ...offerForm, program_or_grade: e.target.value })}
                  placeholder="Course / Grade Offered *"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={offerForm.fee_summary}
                  onChange={(e) => setOfferForm({ ...offerForm, fee_summary: e.target.value })}
                  placeholder="Annual Fee Summary (e.g. ₹1,85,000/yr)"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={offerForm.scholarship_note}
                  onChange={(e) => setOfferForm({ ...offerForm, scholarship_note: e.target.value })}
                  placeholder="Scholarship / Merit Note (optional)"
                  className={inputCls}
                />
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={offerForm.valid_days}
                  onChange={(e) => setOfferForm({ ...offerForm, valid_days: e.target.value })}
                  placeholder="Validity Days (default 14)"
                  className={inputCls}
                />
              </div>
              <button type="submit" disabled={offerBusy} className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                {offerBusy ? 'Sending...' : 'Send Admission Offer to Student'}
              </button>
            </form>
          )}
        </div>
      )}

      {section === 'visits' && (
        <div className={`${cardCls} p-4 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold text-slate-900">Campus Visits &amp; Tours ({visits.length})</h2>
              <p className="text-[11px] text-slate-500">Confirm, reschedule, or mark scheduled campus tours complete.</p>
            </div>
            <DataActionsBar rows={visits} filename="owner_visits" title="Campus Visits" onRefresh={loadSectionData} />
          </div>
          {visits.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No campus visits scheduled yet.</p>
          ) : (
            visits.map((v) => (
              <div key={v.id} className={`p-3 ${rowCls} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                <div>
                  <div className="font-semibold text-slate-900">
                    {v.visitor_name || v.student_name || 'Student Visitor'} &rarr; {v.institution_name}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {v.visit_date ? new Date(v.visit_date).toLocaleString('en-IN') : 'TBD'}
                    {v.notes ? ` · ${v.notes}` : ''}
                    {v.phone ? (v.contact_locked || isFreePlan ? ` · 🔒 ${v.phone}` : ` · ${v.phone}`) : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={v.status || 'requested'}
                    onChange={async (e) => {
                      await api.patch(`/visits/${v.id}/`, { status: e.target.value });
                      setMsg(`Visit #${v.id} updated to ${e.target.value}.`);
                      loadSectionData();
                    }}
                    className="px-2 py-1 text-[11px] rounded bg-white border border-slate-300 text-slate-900"
                  >
                    {['requested', 'confirmed', 'rescheduled', 'completed', 'cancelled'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'reviews' && (
        <div className={`${cardCls} p-4 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-slate-900">Institution Reviews ({reviews.length})</h2>
            <DataActionsBar rows={reviews} filename="owner_reviews" title="Reviews" onRefresh={loadSectionData} />
          </div>
          {reviews.map((r) => (
            <div key={r.id} className={`p-3 ${rowCls} text-xs space-y-2`}>
              <div className="flex justify-between"><strong className="text-slate-900">{r.title}</strong><span className="text-amber-600 font-semibold">{r.rating}&#9733; &bull; {r.status}</span></div>
              <p className="text-[11px] text-slate-600 mt-1">{r.comment}</p>
              {r.owner_reply && (
                <div className="rounded bg-blue-50 border border-blue-200 px-2.5 py-1.5 text-[11px] text-blue-900">
                  <strong>Your Reply:</strong> {r.owner_reply}
                </div>
              )}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const inp = form.elements.namedItem('reply_text') as HTMLInputElement | null;
                  const reply = (inp?.value || '').trim();
                  if (!reply) return;
                  try {
                    await api.post(`/reviews/${r.id}/reply/`, { reply });
                    setMsg('Review reply posted.');
                    if (inp) inp.value = '';
                    loadSectionData();
                  } catch (err: any) {
                    setErr(err?.response?.data?.error || 'Could not post review reply.');
                  }
                }}
                className="flex flex-col sm:flex-row gap-2 pt-1"
              >
                <input
                  name="reply_text"
                  type="text"
                  defaultValue=""
                  placeholder={r.owner_reply ? 'Update official response...' : 'Write official institution response...'}
                  className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white text-slate-900"
                />
                <button type="submit" className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer">
                  Post Reply
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      {(section === 'subscription' || section === 'checkout') && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-900 flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong>Verified Subscription Activation:</strong> Each plan unlocks its configured student lead allowance automatically upon verified payment completion or Super Admin assignment.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Promo / Coupon Code"
                className="px-2.5 py-1 rounded-lg border border-blue-300 bg-white text-xs text-slate-900 uppercase w-40"
              />
              <button
                type="button"
                onClick={async () => {
                  const code = couponCode.trim().toUpperCase();
                  if (!code) {
                    setCouponResult(null);
                    setCouponMsg('');
                    return;
                  }
                  try {
                    const paidPlan = plans.find((x) => Number(x.price_inr) > 0);
                    const res = await api.post('/billing/validate-coupon/', {
                      code,
                      amount_inr: Number(paidPlan?.price_inr || 1000),
                    });
                    if (res.data?.valid) {
                      setCouponResult(res.data);
                      setCouponMsg(`Applied ${res.data.code}: ${res.data.discount_percent ? `${res.data.discount_percent}% off` : `₹${res.data.discount_amount_inr} off`}`);
                    }
                  } catch (e: any) {
                    setCouponResult(null);
                    setCouponMsg(e?.response?.data?.error || 'Invalid coupon code.');
                  }
                }}
                className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
              >
                Apply Coupon
              </button>
              {couponMsg && (
                <span className={`text-[11px] font-semibold ${couponResult ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {couponMsg}
                </span>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((p) => {
              const isCurrent = subs.some((s) => s.status === 'active' && (s.plan === p.id || s.plan_name === p.name));
              const isFreeTier = Number(p.price_inr || 0) <= 0;
              const leadQuotaLabel = Number(p.max_leads) < 0 ? 'Unlimited Student Leads' : `${Number(p.max_leads || 0)} Student Leads Included`;
              return (
                <div key={p.id} className={`${cardCls} p-5 flex flex-col justify-between ${isCurrent ? 'ring-2 ring-emerald-500 border-emerald-400' : ''}`}>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{p.name}</h3>
                      {isCurrent && <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase">Active Plan</span>}
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900 mt-2">&#8377;{Number(p.price_inr).toLocaleString('en-IN')}<span className="text-[11px] font-normal text-slate-500">/{p.billing_cycle}</span></div>
                    <div className="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold">
                      {leadQuotaLabel}
                    </div>
                    <ul className="mt-3 space-y-1 text-[11px] text-slate-600">{(p.features || []).map((f: string, idx: number) => <li key={idx}>&#10003; {f}</li>)}</ul>
                  </div>
                  <button
                    onClick={() => {
                      if (isFreeTier) {
                        handleActivateFreePlan(p.id);
                      } else {
                        setCheckoutPlan(p);
                      }
                    }}
                    disabled={checkingOutId === p.id || isCurrent}
                    className={`mt-4 w-full py-2 rounded-lg text-white text-xs font-semibold ${isCurrent ? 'bg-emerald-600 opacity-80 cursor-default' : 'bg-gradient-to-r from-blue-600 to-cyan-600 cursor-pointer'}`}
                  >
                    {isCurrent ? 'Currently Active ✓' : checkingOutId === p.id ? 'Processing...' : isFreeTier ? 'Activate Free Plan' : 'Subscribe & Pay'}
                  </button>
                </div>
              );
            })}
          </div>
          {checkoutPlan && (
            <div className={`${cardCls} p-5 border-2 border-blue-200 space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Complete Payment — {checkoutPlan.name}</h3>
                  <p className="text-[11px] text-slate-500">Base Price: &#8377;{Number(checkoutPlan.price_inr).toLocaleString('en-IN')} (+ applicable GST &amp; coupon discount)</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <UnifiedGatewayCheckout
                purpose="subscription"
                planId={checkoutPlan.id}
                amountInr={Number(checkoutPlan.price_inr || 0)}
                description={`${checkoutPlan.name} Subscription`}
                couponCode={couponResult?.code}
                payerName={user?.name || user?.username || 'Institution Owner'}
                payerEmail={user?.email || 'owner@admissionquest.com'}
                payerPhone={user?.phone || '9999999999'}
                returnPath="/owner/checkout"
                onSuccess={(res) => {
                  setCheckoutPlan(null);
                  setMsg(`Payment verified! "${checkoutPlan.name}" activated (Invoice: ${res.invoice_number || res.transaction_id}).`);
                  loadSectionData();
                }}
                onPendingUpi={(res) => {
                  setCheckoutPlan(null);
                  setMsg(res.message || 'UPI UTR submitted for Super Admin verification.');
                  loadSectionData();
                }}
                onError={(e) => setErr(e)}
              />
            </div>
          )}
          {subs.some((s) => s.status === 'active') && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-emerald-800">
              <span>
                Active Subscriptions: {subs.filter((s) => s.status === 'active').map((s) => s.plan_name).join(', ')} (Your institution is auto-Featured ★)
              </span>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Deactivate your active subscription plan? Your account will revert to the Free tier.')) return;
                  try {
                    await api.post('/subscriptions/deactivate/');
                    setSubs((prev) => prev.map((s) => ({ ...s, status: 'cancelled' })));
                    loadSectionData();
                  } catch {
                    alert('Could not deactivate plan.');
                  }
                }}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Deactivate Plan
              </button>
            </div>
          )}
        </div>
      )}

      {section === 'billing' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 overflow-x-auto`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-xs font-bold text-slate-900">Invoices &amp; Receipts ({invoices.length})</h2>
              <DataActionsBar rows={invoices} filename="owner_invoices" title="Invoices" onRefresh={loadSectionData} />
            </div>
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead className="text-[11px] text-slate-500 border-b border-slate-200"><tr><th className="py-2 pr-3">Invoice #</th><th className="py-2 pr-3">Amount</th><th className="py-2">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-200">{invoices.map((i) => <tr key={i.id}><td className="py-2 pr-3 font-semibold text-slate-900">{i.invoice_number}</td><td className="py-2 pr-3 text-slate-700">&#8377;{i.total_inr}</td><td className="py-2 text-emerald-600 font-semibold uppercase">{i.status}</td></tr>)}</tbody>
            </table>
          </div>
          <div className={`${cardCls} p-4 flex flex-wrap items-center justify-between gap-2 text-xs`}>
            <div>
              <div className="font-bold text-slate-900">Subscription Billing &amp; Gateways</div>
              <div className="text-slate-500">Renew or upgrade your partner subscription securely via our active payment gateways.</div>
            </div>
            <Link href="/owner/subscription" className="px-3.5 py-2 rounded-lg bg-[#0B1C3D] hover:bg-blue-700 text-white font-semibold">
              Manage Subscription &amp; Pay &rarr;
            </Link>
          </div>
        </div>
      )}

      {section === 'team' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleCreateTeamMember} className={`${cardCls} p-4 space-y-2.5`}>
            <h2 className="text-xs font-bold text-slate-900">Add Owner Team Member</h2>
            <input type="text" required value={teamForm.name} onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })} placeholder="Member Name" className={inputCls} />
            <input type="email" required value={teamForm.email} onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })} placeholder="Email" className={inputCls} />
            <input type="text" value={teamForm.role_title} onChange={(e) => setTeamForm({ ...teamForm, role_title: e.target.value })} placeholder="Role Title" className={inputCls} />
            <input type="password" value={teamForm.password} onChange={(e) => setTeamForm({ ...teamForm, password: e.target.value })} placeholder="Initial Password" className={inputCls} />
            <div className="text-[11px] font-semibold text-slate-700 pt-1">Assign Permissions:</div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {OWNER_PERM_OPTIONS.map((p) => (
                <label key={p} className="flex items-center gap-1.5 text-slate-700">
                  <input
                    type="checkbox"
                    checked={teamForm.permissions.includes(p)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...teamForm.permissions, p]
                        : teamForm.permissions.filter((x) => x !== p);
                      setTeamForm({ ...teamForm, permissions: next });
                    }}
                  />
                  <span>{p}</span>
                </label>
              ))}
            </div>
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">Create Team Member</button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className={`${cardCls} p-4 space-y-2`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-slate-900">Team Members ({team.length})</h2>
                <DataActionsBar rows={team} filename="owner_team" title="Owner Team" onRefresh={loadSectionData} />
              </div>
              {team.map((tm) => (
                <div key={tm.id} className={`p-3 ${rowCls} flex items-center justify-between text-xs`}>
                  <div>
                    <div className="font-semibold text-slate-900">{tm.name} ({tm.role_title})</div>
                    <div className="text-[11px] text-slate-500">{tm.email} &bull; Perms: {(tm.permissions || []).join(', ') || 'None'}</div>
                  </div>
                  <button onClick={() => handleDeleteRow('/auth/team-members/', tm.id, 'Team Member')} className="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] cursor-pointer">Remove</button>
                </div>
              ))}
            </div>

            {permRequests.length > 0 && (
              <div className={`${cardCls} p-4 space-y-2`}>
                <h2 className="text-xs font-bold text-slate-900">Team Permission Requests ({permRequests.length})</h2>
                {permRequests.map((pr) => (
                  <div key={pr.id} className={`p-3 ${rowCls} flex items-center justify-between text-xs`}>
                    <div>
                      <div className="font-semibold text-slate-900">{pr.member_name} requests <span className="text-blue-600">{pr.requested_permission}</span></div>
                      <div className="text-[11px] text-slate-500">{pr.reason} &bull; Status: {pr.status}</div>
                    </div>
                    {pr.status === 'pending' && (
                      <div className="space-x-1.5">
                        <button onClick={async () => { await api.post(`/auth/permission-requests/${pr.id}/approve/`); loadSectionData(); }} className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] cursor-pointer">Approve</button>
                        <button onClick={async () => { await api.post(`/auth/permission-requests/${pr.id}/reject/`); loadSectionData(); }} className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] cursor-pointer">Reject</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'my_profile' && (
        <div className="max-w-2xl space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setMsg('');
              setErr('');
              try {
                await api.post('/auth/owner-changes/', {
                  target_type: 'owner_profile',
                  action: 'update',
                  title: `Owner Profile Update: ${ownerProfileForm.name || ownerProfileForm.organization_name}`,
                  payload: ownerProfileForm,
                });
                setMsg('Owner profile & DP update submitted for Super Admin approval!');
                loadSectionData();
              } catch (e: any) {
                setErr(e?.response?.data?.error || 'Could not submit owner profile update.');
              }
            }}
            className={`${cardCls} p-5 space-y-3`}
          >
            <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
              Changes to your Owner Name, DP (Photo), Phone, or Organization require <strong>Super Admin Approval</strong> before updating live.
            </div>
            <h2 className="text-sm font-bold text-slate-900">My Owner Account Profile &amp; DP</h2>
            <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
              {ownerProfileForm.avatar_url ? (
                <img src={ownerProfileForm.avatar_url} alt="Owner DP" className="w-16 h-16 rounded-full object-cover border-2 border-blue-300 bg-white shrink-0" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 font-extrabold text-lg flex items-center justify-center shrink-0">
                  {(ownerProfileForm.name || ownerProfileForm.organization_name || 'O').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="text-xs">
                <div className="font-bold text-slate-900 text-sm">{ownerProfileForm.name || 'Owner Name'}</div>
                <div className="text-slate-600">{ownerProfileForm.designation || 'Institution Partner'} · {ownerProfileForm.organization_name || 'Organization'}</div>
                <div className="text-slate-500 text-[11px]">{ownerProfileForm.email}</div>
              </div>
            </div>
            <ImageUploadField
              label="Owner Profile Photo (DP)"
              value={ownerProfileForm.avatar_url}
              onChange={(val) => setOwnerProfileForm({ ...ownerProfileForm, avatar_url: val })}
              placeholder="Upload DP or paste photo URL"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input type="text" required value={ownerProfileForm.name} onChange={(e) => setOwnerProfileForm({ ...ownerProfileForm, name: e.target.value })} placeholder="Full Name *" className={inputCls} />
              <input type="email" value={ownerProfileForm.email} disabled className={`${inputCls} opacity-70`} />
              <input type="tel" value={ownerProfileForm.phone} onChange={(e) => setOwnerProfileForm({ ...ownerProfileForm, phone: e.target.value })} placeholder="Phone Number" className={inputCls} />
              <input type="text" value={ownerProfileForm.designation} onChange={(e) => setOwnerProfileForm({ ...ownerProfileForm, designation: e.target.value })} placeholder="Designation (e.g. Director, Principal)" className={inputCls} />
            </div>
            <input type="text" value={ownerProfileForm.organization_name} onChange={(e) => setOwnerProfileForm({ ...ownerProfileForm, organization_name: e.target.value })} placeholder="Organization / Institution Name" className={inputCls} />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold cursor-pointer">
              Submit Profile &amp; DP Update for Super Admin Approval
            </button>
          </form>
          <AccountSecurityCard
            variant="light"
            email={ownerProfileForm.email || user?.email || ''}
            onEmailUpdated={(em) => setOwnerProfileForm((prev) => ({ ...prev, email: em }))}
          />
        </div>
      )}

      {section === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={async (e) => { e.preventDefault(); await api.post('/auth/tickets/', ticketForm); setTicketForm({ subject: '', category: 'enquiry', message: '' }); setMsg('Enquiry ticket sent straight to Super Admin!'); loadSectionData(); }} className={`${cardCls} p-4 space-y-3`}>
            <h2 className="text-xs font-bold text-slate-900">Enquiry Ticket (Direct to Super Admin)</h2>
            <input type="text" required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Subject" className={inputCls} />
            <textarea rows={3} required value={ticketForm.message} onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} placeholder="Message straight to Super Admin..." className={inputCls} />
            <button type="submit" className="w-full py-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold cursor-pointer">Send Ticket</button>
          </form>
          <div className={`md:col-span-2 ${cardCls} p-4 space-y-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-slate-900">Enquiry Tickets ({tickets.length})</h2>
              <DataActionsBar rows={tickets} filename="owner_tickets" title="Owner Enquiry Tickets" onRefresh={loadSectionData} />
            </div>
            {tickets.map((t) => (
              <div key={t.id} className={`p-3 ${rowCls} text-xs flex flex-wrap items-center justify-between gap-2`}>
                <div>
                  <div className="font-semibold text-slate-900">{t.subject} <span className="text-[10px] text-blue-600 uppercase">[{t.status}]</span></div>
                  <div className="text-[11px] text-slate-600">{t.message}</div>
                  {t.admin_reply && <div className="text-[11px] text-emerald-700 font-medium mt-1">Super Admin Reply: {t.admin_reply}</div>}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.post(`/auth/tickets/${t.id}/undo/`);
                      setMsg(`Ticket #${t.id} reopened (Undo).`);
                      loadSectionData();
                    }}
                    className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold cursor-pointer"
                  >
                    Undo / Reopen
                  </button>
                  <button onClick={() => handleDeleteRow('/auth/tickets/', t.id, 'Ticket')} className="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] cursor-pointer">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'notifications' && (
        <div className={`${cardCls} p-5 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Owner Notifications ({ownerNotes.length})</h2>
              <p className="text-[11px] text-slate-500">Live updates for new student leads, reviews, and approval decisions.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNoteFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  noteFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All ({ownerNotes.length})
              </button>
              <button
                type="button"
                onClick={() => setNoteFilter('unread')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  noteFilter === 'unread' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Unread ({ownerNotes.filter((n) => !n.is_read).length})
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.post('/auth/notifications/mark-all-read/').catch(() => null);
                  setOwnerNotes((prev) => prev.map((n) => ({ ...n, is_read: true })));
                  setMsg('All notifications marked as read.');
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
              >
                Mark All Read
              </button>
            </div>
          </div>
          {(noteFilter === 'unread' ? ownerNotes.filter((n) => !n.is_read) : ownerNotes).length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
              {noteFilter === 'unread' ? 'All caught up! No unread notifications.' : 'No notifications yet.'}
            </div>
          ) : (
            <div className="space-y-2">
              {(noteFilter === 'unread' ? ownerNotes.filter((n) => !n.is_read) : ownerNotes).map((n) => (
                <div
                  key={n.id}
                  onClick={async () => {
                    if (!n.is_read) {
                      await api.patch(`/auth/notifications/${n.id}/`, { is_read: true }).catch(() => null);
                      setOwnerNotes((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
                    }
                    if (n.link && typeof window !== 'undefined') window.location.href = n.link;
                  }}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start justify-between gap-3 ${
                    n.is_read ? 'bg-white border-slate-200 hover:bg-slate-50' : 'bg-blue-50/70 border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                      <span className="text-xs font-bold text-slate-900">{n.title}</span>
                    </div>
                    {n.body && <p className="text-[11px] text-slate-600 mt-1">{n.body}</p>}
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'appearance' && (
        <div className={`max-w-xl ${cardCls} p-5 space-y-4`}>
          <div className="px-2.5 py-1.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800">
            Light theme settings apply <strong>immediately</strong> to your Partner Portal.
          </div>
          <h2 className="text-sm font-bold text-slate-900">Partner Portal Appearance (Light Themes)</h2>
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-700">Light Background Palette</div>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'sky', label: 'Soft Sky Light' },
                { key: 'mint', label: 'Soft Mint Light' },
                { key: 'lavender', label: 'Soft Lavender Light' },
                { key: 'ivory', label: 'Warm Ivory Light' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    const next = { ...themeCfg, bg: opt.key };
                    setThemeCfg(next);
                    if (typeof window !== 'undefined') {
                      localStorage.setItem('aq_owner_theme_cfg', JSON.stringify(next));
                      window.dispatchEvent(new Event('aq-owner-theme-change'));
                    }
                    api.patch('/auth/security-account/', { appearance_prefs: { owner_theme_cfg: next } }).catch(() => null);
                    setMsg(`Theme "${opt.label}" saved to your account.`);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${themeCfg.bg === opt.key ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Font Size</label>
              <select
                value={themeCfg.fontSize}
                onChange={(e) => {
                  const next = { ...themeCfg, fontSize: e.target.value };
                  setThemeCfg(next);
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('aq_owner_theme_cfg', JSON.stringify(next));
                    window.dispatchEvent(new Event('aq-owner-theme-change'));
                  }
                  api.patch('/auth/security-account/', { appearance_prefs: { owner_theme_cfg: next } }).catch(() => null);
                }}
                className={inputCls}
              >
                <option value="small">Compact (Small)</option>
                <option value="normal">Standard (Normal)</option>
                <option value="large">Comfortable (Large)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Font Family</label>
              <select
                value={themeCfg.fontFamily}
                onChange={(e) => {
                  const next = { ...themeCfg, fontFamily: e.target.value };
                  setThemeCfg(next);
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('aq_owner_theme_cfg', JSON.stringify(next));
                    window.dispatchEvent(new Event('aq-owner-theme-change'));
                  }
                  api.patch('/auth/security-account/', { appearance_prefs: { owner_theme_cfg: next } }).catch(() => null);
                }}
                className={inputCls}
              >
                <option value="Inter">Inter</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Poppins">Poppins</option>
                <option value="system-ui">System Default</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={themeCfg.gradient}
              onChange={(e) => {
                const next = { ...themeCfg, gradient: e.target.checked };
                setThemeCfg(next);
                if (typeof window !== 'undefined') {
                  localStorage.setItem('aq_owner_theme_cfg', JSON.stringify(next));
                  window.dispatchEvent(new Event('aq-owner-theme-change'));
                }
                api.patch('/auth/security-account/', { appearance_prefs: { owner_theme_cfg: next } }).catch(() => null);
              }}
            />
            <span>Use Soft Light Gradient Background</span>
          </label>
        </div>
      )}
      {showInstPreview && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 text-xs text-slate-700 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Institution Profile Preview</h3>
              <button type="button" onClick={() => setShowInstPreview(false)} className="px-3 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs cursor-pointer">Close</button>
            </div>
            {instForm.cover_image_url && <img src={instForm.cover_image_url} alt="Cover" className="w-full h-40 object-cover rounded-xl" />}
            <div className="flex items-center gap-3">
              {instForm.logo_url && <img src={instForm.logo_url} alt="Logo" className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 p-1 object-contain" />}
              <div>
                <div className="text-base font-extrabold text-slate-900">{instForm.institution_name || 'Institution Name'}</div>
                <div className="text-blue-600 font-medium">{[instForm.city, instForm.state, instForm.pincode].filter(Boolean).join(', ') || 'City, State'} · {instForm.ownership}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Category</div><div className="font-bold text-slate-900 capitalize">{instForm.section.replace('_', ' ')}</div></div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Annual Fee</div><div className="font-bold text-slate-900">{instForm.annual_fee_min_inr ? `₹${Number(instForm.annual_fee_min_inr).toLocaleString('en-IN')}` : '—'} – {instForm.annual_fee_max_inr ? `₹${Number(instForm.annual_fee_max_inr).toLocaleString('en-IN')}` : '—'}</div></div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Boards / Est.</div><div className="font-bold text-slate-900">{instForm.boards} · {instForm.established_year || '—'}</div></div>
            </div>
            {instForm.facilities && <div><span className="font-bold text-slate-900">Facilities:</span> {instForm.facilities}</div>}
            {instForm.description && <p className="text-slate-600 whitespace-pre-line">{instForm.description}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
