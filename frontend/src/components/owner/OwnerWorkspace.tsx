'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, getStoredUser } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';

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
  | 'reviews'
  | 'subscription'
  | 'checkout'
  | 'billing'
  | 'team'
  | 'support'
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
  const [team, setTeam] = useState<any[]>([]);
  const [permRequests, setPermRequests] = useState<any[]>([]);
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
  const [changeForm, setChangeForm] = useState({ title: '', details: '' });
  const [teamForm, setTeamForm] = useState({ name: '', email: '', role_title: 'Admissions Counsellor', password: '', permissions: ['view_leads'] as string[] });
  const [permReason, setPermReason] = useState('');
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'enquiry', message: '' });
  const [themeAccent, setThemeAccent] = useState('cyan-blue');

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadSectionData() {
    try {
      const tasks: Promise<any>[] = [];
      if (section === 'overview' || section === 'analytics') tasks.push(api.get('/owner/overview/').then((r) => setOverview(r.data)));
      if (section === 'institutions' || section === 'overview' || section === 'approvals')
        tasks.push(api.get('/auth/registrations/').then((r) => setRegistrations(pick(r.data))));
      if (section === 'approvals' || section === 'profile' || section === 'media' || section === 'results' || section === 'announcements')
        tasks.push(api.get('/auth/owner-changes/').then((r) => setChangeRequests(pick(r.data))));
      if (section === 'leads' || section === 'enquiries' || section === 'overview' || section === 'analytics')
        tasks.push(
          api.get('/leads/').then((r) => {
            setLeads(pick(r.data));
            setLeadsUpgradeRequired(Boolean(r.data?.upgrade_required));
          })
        );
      if (section === 'enquiries')
        tasks.push(api.get('/auth/tickets/').then((r) => setTickets(pick(r.data))));
      if (section === 'admissions' || section === 'selection')
        tasks.push(api.get('/applications/').then((r) => setApps(pick(r.data))));
      if (section === 'reviews')
        tasks.push(api.get('/reviews/').then((r) => setReviews(pick(r.data))));
      if (section === 'subscription' || section === 'checkout') {
        tasks.push(api.get('/plans/', { params: { active_only: 'true' } }).then((r) => setPlans(pick(r.data))));
        tasks.push(api.get('/subscriptions/').then((r) => setSubs(pick(r.data))));
      }
      if (section === 'billing')
        tasks.push(api.get('/invoices/').then((r) => setInvoices(pick(r.data))));
      if (section === 'team') {
        tasks.push(api.get('/auth/team-members/', { params: { scope: 'owner' } }).then((r) => setTeam(pick(r.data))));
        tasks.push(api.get('/auth/permission-requests/').then((r) => setPermRequests(pick(r.data))));
      }
      if (section === 'support')
        tasks.push(api.get('/auth/tickets/').then((r) => setTickets(pick(r.data))));
      await Promise.all(tasks);
    } catch { /* ignore */ }
  }

  useEffect(() => {
    setUser(getStoredUser());
    loadSectionData();
    const id = setInterval(loadSectionData, 12000);
    window.addEventListener('focus', loadSectionData);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', loadSectionData);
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
    await api.post('/auth/owner-changes/', {
      target_type: targetType,
      action: 'update',
      title: changeForm.title,
      payload: { details: changeForm.details },
    });
    setChangeForm({ title: '', details: '' });
    setMsg('Submitted for Super Admin approval! Changes go live only after Super Admin approves.');
    loadSectionData();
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
    await api.delete(`${endpoint}${id}/`);
    setMsg(`${label} #${id} deleted.`);
    loadSectionData();
  }

  async function handleTestCheckout(planId: number) {
    setCheckingOutId(planId);
    setMsg('');
    try {
      const res = await api.post('/subscriptions/test-checkout/', { plan_id: planId });
      setMsg(`Test Payment Successful! Plan "${res.data?.plan}" activated. Invoice: ${res.data?.invoice_number}`);
      loadSectionData();
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Checkout failed.');
    } finally {
      setCheckingOutId(null);
    }
  }

  if (isRestricted) {
    return (
      <div className="max-w-lg bg-[#071633] border border-amber-400/30 rounded-2xl p-6 space-y-3">
        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-semibold uppercase">
          Permission Required
        </span>
        <h2 className="text-sm font-bold text-white">Access Restricted ({requiredPerm})</h2>
        <p className="text-xs text-slate-300">
          Your team account does not currently have permission to access this section. Request permission from the Institution Owner below:
        </p>
        {msg && <div className="px-3 py-2 rounded bg-emerald-500/15 text-emerald-300 text-xs">{msg}</div>}
        <textarea
          rows={2}
          value={permReason}
          onChange={(e) => setPermReason(e.target.value)}
          placeholder="Reason for requesting access..."
          className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
        />
        <button onClick={handleRequestPermission} className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold">
          Request Permission
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-[11px] underline">Close</button>
        </div>
      )}
      {err && (
        <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{err}</div>
      )}

      {(section === 'overview' || section === 'analytics') && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Leads', val: overview?.total_leads ?? leads.length, color: 'text-cyan-400' },
              { label: 'Applications', val: overview?.total_applications ?? 0, color: 'text-emerald-400' },
              { label: 'Submissions', val: registrations.length, color: 'text-amber-400' },
              { label: 'Active Plan', val: overview?.active_plan || 'None', color: 'text-violet-400' },
            ].map((k) => (
              <div key={k.label} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4">
                <div className="text-[11px] text-slate-400">{k.label}</div>
                <div className={`text-lg font-bold mt-1 ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>
          <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-xs font-bold text-white">Recent Leads ({leads.length})</h2>
              <DataActionsBar rows={leads} filename="owner_overview_leads" title="Owner Leads" onRefresh={loadSectionData} dark />
            </div>
            {leads.slice(0, 6).map((l) => (
              <div key={l.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs mb-1.5">
                <span><strong className="text-white">{l.name}</strong> &bull; {l.phone}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase">{l.stage}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(section === 'institutions' || section === 'new_school') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleSubmitInstitution} className="lg:col-span-2 bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">Add / Claim School or College Branch (All Fields)</h2>
              <button
                type="button"
                onClick={() => setShowInstPreview(true)}
                className="px-3 py-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 text-cyan-200 text-xs font-semibold hover:bg-cyan-500/20 cursor-pointer"
              >
                👁 Preview Before Submitting
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input type="text" required value={instForm.institution_name} onChange={(e) => setInstForm({ ...instForm, institution_name: e.target.value })} placeholder="Institution / School Name *" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <select value={instForm.section} onChange={(e) => setInstForm({ ...instForm, section: e.target.value })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                <option value="boarding_school">Boarding School</option>
                <option value="engineering">Engineering College</option>
                <option value="management">Management College</option>
              </select>
              <input type="text" required value={instForm.city} onChange={(e) => setInstForm({ ...instForm, city: e.target.value })} placeholder="City *" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" required value={instForm.state} onChange={(e) => setInstForm({ ...instForm, state: e.target.value })} placeholder="State *" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={instForm.address} onChange={(e) => setInstForm({ ...instForm, address: e.target.value })} placeholder="Full Campus Address" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={instForm.pincode} onChange={(e) => setInstForm({ ...instForm, pincode: e.target.value })} placeholder="Pincode" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="email" value={instForm.official_email} onChange={(e) => setInstForm({ ...instForm, official_email: e.target.value })} placeholder="Official Email" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="tel" value={instForm.official_phone} onChange={(e) => setInstForm({ ...instForm, official_phone: e.target.value })} placeholder="Official Phone" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="url" value={instForm.website} onChange={(e) => setInstForm({ ...instForm, website: e.target.value })} placeholder="Official Website URL (https://...)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={instForm.established_year} onChange={(e) => setInstForm({ ...instForm, established_year: e.target.value })} placeholder="Established Year (e.g. 1998)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="text" value={instForm.boards} onChange={(e) => setInstForm({ ...instForm, boards: e.target.value })} placeholder={instForm.section === 'boarding_school' ? 'Boards (CBSE, ICSE, IB)' : 'Accreditation (AICTE, NAAC, NBA)'} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <select value={instForm.ownership} onChange={(e) => setInstForm({ ...instForm, ownership: e.target.value })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                <option value="Private">Private</option>
                <option value="Government">Government</option>
                <option value="Trust / Society">Trust / Society</option>
              </select>
              {instForm.section === 'boarding_school' && (
                <>
                  <select value={instForm.boarding_type} onChange={(e) => setInstForm({ ...instForm, boarding_type: e.target.value })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                    <option value="Full Boarding">Full Boarding</option>
                    <option value="Day Cum Boarding">Day Cum Boarding</option>
                    <option value="Weekly Boarding">Weekly Boarding</option>
                    <option value="Day Boarding">Day Boarding</option>
                  </select>
                  <select value={instForm.gender_type} onChange={(e) => setInstForm({ ...instForm, gender_type: e.target.value })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                    <option value="Co-ed">Co-ed</option>
                    <option value="Boys">Boys</option>
                    <option value="Girls">Girls</option>
                  </select>
                  <input type="text" value={instForm.grades_offered} onChange={(e) => setInstForm({ ...instForm, grades_offered: e.target.value })} placeholder="Grades Offered (e.g. Class IV to XII)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                </>
              )}
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={instForm.annual_fee_min_inr} onChange={(e) => setInstForm({ ...instForm, annual_fee_min_inr: e.target.value })} placeholder="Min Annual Fee (₹)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                <input type="number" value={instForm.annual_fee_max_inr} onChange={(e) => setInstForm({ ...instForm, annual_fee_max_inr: e.target.value })} placeholder="Max Annual Fee (₹)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              </div>
              <input type="url" value={instForm.logo_url} onChange={(e) => setInstForm({ ...instForm, logo_url: e.target.value })} placeholder="Logo Image URL" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              <input type="url" value={instForm.cover_image_url} onChange={(e) => setInstForm({ ...instForm, cover_image_url: e.target.value })} placeholder="Cover Banner URL" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            </div>
            <input type="text" value={instForm.facilities} onChange={(e) => setInstForm({ ...instForm, facilities: e.target.value })} placeholder="Key Facilities (comma-separated, e.g. Smart Classrooms, Hostel, Swimming Pool, Labs)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <textarea rows={3} value={instForm.description} onChange={(e) => setInstForm({ ...instForm, description: e.target.value })} placeholder="About / Campus Overview & Highlights..." className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-semibold cursor-pointer">Submit for Super Admin Approval</button>
          </form>
          <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-xs font-bold text-white">Submitted Institutions ({registrations.length})</h2>
              <DataActionsBar rows={registrations} filename="owner_institutions" title="Submitted Institutions" onRefresh={loadSectionData} dark />
            </div>
            {registrations.map((r) => (
              <div key={r.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs mb-2">
                <div>
                  <div className="font-semibold text-white">{r.institution_name}</div>
                  <div className="text-[11px] text-slate-400">{r.section} &bull; {r.city}, {r.state}</div>
                  {r.rejection_reason && <div className="text-[11px] text-rose-400 mt-0.5">Rejection Reason: {r.rejection_reason}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 uppercase">{r.status}</span>
                  <button onClick={() => handleDeleteRow('/auth/registrations/', r.id, 'Submission')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(section === 'profile' || section === 'media' || section === 'results' || section === 'announcements') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={(e) => handleSubmitChangeRequest(e, section)} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
            <div className="px-2.5 py-1.5 rounded bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-200">
              All changes here require <strong>Super Admin Approval</strong> before going live.
            </div>
            <h2 className="text-xs font-bold text-white capitalize">Submit {section} Change Request</h2>
            <input type="text" required value={changeForm.title} onChange={(e) => setChangeForm({ ...changeForm, title: e.target.value })} placeholder={`Summary of ${section} update`} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <textarea rows={4} required value={changeForm.details} onChange={(e) => setChangeForm({ ...changeForm, details: e.target.value })} placeholder="Paste updated fees, gallery URLs, placement results, or announcement text..." className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <button type="submit" className="w-full py-2 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-semibold">
              Submit for Approval
            </button>
          </form>
          <div className="lg:col-span-2 bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-white">Change Requests &amp; Status ({changeRequests.length})</h2>
              <DataActionsBar rows={changeRequests} filename="owner_change_requests" title="Owner Change Requests" onRefresh={loadSectionData} dark />
            </div>
            {changeRequests.map((cr) => (
              <div key={cr.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-white">{cr.title} <span className="text-[10px] text-cyan-300">[{cr.target_type}]</span></div>
                  {cr.rejection_reason && <div className="text-[11px] text-rose-400 mt-0.5">Rejected Reason: {cr.rejection_reason}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase ${cr.status === 'approved' ? 'bg-emerald-500/20 text-emerald-300' : cr.status === 'rejected' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>{cr.status}</span>
                  <button onClick={() => handleDeleteRow('/auth/owner-changes/', cr.id, 'Change Request')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'approvals' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">All Super Admin Approvals &amp; Rejections ({changeRequests.length + registrations.length})</h2>
            <DataActionsBar rows={[...changeRequests, ...registrations]} filename="owner_approvals" title="Owner Approvals" onRefresh={loadSectionData} dark />
          </div>
          {[...changeRequests, ...registrations].map((item, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-white">{item.title || item.institution_name}</div>
                {item.rejection_reason && <div className="text-[11px] text-rose-400">Reason: {item.rejection_reason}</div>}
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-amber-300 uppercase">{item.status}</span>
            </div>
          ))}
        </div>
      )}

      {(section === 'leads' || section === 'enquiries') && (
        <div className="space-y-4">
          {leadsUpgradeRequired && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/40 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-amber-200">Free Plan — Lead Contact Details Locked</div>
                <p className="text-[11px] text-amber-100/80 mt-0.5">
                  On the Free plan you can preview only 1 institution counselling lead and student phone/email are hidden. Upgrade your subscription plan to unlock all leads &amp; contact details.
                </p>
              </div>
              <Link href="/owner/subscription" className="px-3.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs hover:bg-amber-300">
                Upgrade Plan →
              </Link>
            </div>
          )}
          <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-xs font-bold text-white">
                {section === 'enquiries' ? `Counselling Enquiries (${leads.length})` : `Leads CRM (${leads.length})`}
              </h2>
              <DataActionsBar rows={leads} filename="owner_leads" title="Leads CRM" onRefresh={loadSectionData} dark />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                  <tr><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Phone</th><th className="py-2 pr-3">Email</th><th className="py-2 pr-3">Interest</th><th className="py-2 pr-3">Stage</th><th className="py-2 text-right">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-3 font-medium text-white">{l.name}</td>
                      <td className="py-2 pr-3 text-slate-300">
                        {l.contact_locked ? <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">Upgrade plan to view</span> : l.phone}
                      </td>
                      <td className="py-2 pr-3 text-slate-300">
                        {l.contact_locked ? <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">Upgrade plan to view</span> : (l.email || '—')}
                      </td>
                      <td className="py-2 pr-3 text-slate-400">{l.stream_interest || l.message || '—'}</td>
                      <td className="py-2 pr-3">
                        <select value={l.stage} onChange={async (e) => { await api.patch(`/leads/${l.id}/`, { stage: e.target.value }); loadSectionData(); }} className="px-2 py-1 text-[11px] rounded bg-slate-950 border border-slate-700 text-white">
                          {['new', 'contacted', 'counselled', 'applied', 'enrolled'].map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </td>
                      <td className="py-2 text-right"><button onClick={() => handleDeleteRow('/leads/', l.id, 'Lead')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {section === 'enquiries' && (
            <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-white">Direct Support &amp; Partner Enquiries ({tickets.length})</h3>
                <Link href="/owner/support" className="text-xs text-cyan-300 hover:underline">+ New Enquiry Ticket</Link>
              </div>
              {tickets.length === 0 ? (
                <p className="text-xs text-slate-400">No support enquiries yet. Click &ldquo;+ New Enquiry Ticket&rdquo; to submit one.</p>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs flex justify-between gap-2">
                    <div>
                      <div className="font-semibold text-white">{t.subject}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{t.message}</div>
                    </div>
                    <span className="px-2 py-0.5 h-fit rounded bg-blue-500/20 text-blue-300 uppercase text-[10px]">{t.status}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {(section === 'admissions' || section === 'selection') && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-xs font-bold text-white">{section === 'selection' ? 'Selection Queue' : 'Student Applications'} ({apps.length})</h2>
            <DataActionsBar rows={apps} filename={`owner_${section}`} title={section} onRefresh={loadSectionData} dark />
          </div>
          {apps.map((a) => (
            <div key={a.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
              <div><strong className="text-white">{a.applicant_name}</strong> &rarr; {a.institution_name} ({a.course_or_grade})</div>
              <div className="flex items-center gap-2">
                <select value={a.status} onChange={async (e) => { await api.patch(`/applications/${a.id}/`, { status: e.target.value }); loadSectionData(); }} className="px-2 py-1 text-[11px] rounded bg-slate-900 border border-slate-700 text-white">
                  {['submitted', 'under_review', 'shortlisted', 'offer_issued', 'enrolled', 'rejected'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <button onClick={() => handleDeleteRow('/applications/', a.id, 'Application')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'reviews' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">Institution Reviews ({reviews.length})</h2>
            <DataActionsBar rows={reviews} filename="owner_reviews" title="Reviews" onRefresh={loadSectionData} dark />
          </div>
          {reviews.map((r) => (
            <div key={r.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
              <div className="flex justify-between"><strong className="text-white">{r.title}</strong><span className="text-amber-400">{r.rating}&#9733; &bull; {r.status}</span></div>
              <p className="text-[11px] text-slate-400 mt-1">{r.comment}</p>
            </div>
          ))}
        </div>
      )}

      {(section === 'subscription' || section === 'checkout') && (
        <div className="space-y-4">
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200">
            <strong>Testing Payment Mode Active:</strong> Activate any plan in sandbox mode to generate instant invoices.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((p) => (
              <div key={p.id} className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">{p.name}</h3>
                  <div className="text-2xl font-extrabold text-white mt-2">&#8377;{Number(p.price_inr).toLocaleString('en-IN')}<span className="text-[11px] font-normal text-slate-400">/{p.billing_cycle}</span></div>
                  <ul className="mt-3 space-y-1 text-[11px] text-slate-300">{(p.features || []).map((f: string, idx: number) => <li key={idx}>&#10003; {f}</li>)}</ul>
                </div>
                <button onClick={() => handleTestCheckout(p.id)} disabled={checkingOutId === p.id} className="mt-4 w-full py-2 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-semibold">
                  {checkingOutId === p.id ? 'Processing...' : 'Activate with Test Payment'}
                </button>
              </div>
            ))}
          </div>
          {subs.length > 0 && <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 text-xs text-emerald-300">Active Subscriptions: {subs.map((s) => s.plan_name).join(', ')}</div>}
        </div>
      )}

      {section === 'billing' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-xs font-bold text-white">Invoices &amp; Receipts ({invoices.length})</h2>
            <DataActionsBar rows={invoices} filename="owner_invoices" title="Invoices" onRefresh={loadSectionData} dark />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-slate-400 border-b border-slate-800"><tr><th className="py-2 pr-3">Invoice #</th><th className="py-2 pr-3">Amount</th><th className="py-2">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-800">{invoices.map((i) => <tr key={i.id}><td className="py-2 pr-3 font-semibold text-white">{i.invoice_number}</td><td className="py-2 pr-3">&#8377;{i.total_inr}</td><td className="py-2 text-emerald-400 uppercase">{i.status}</td></tr>)}</tbody>
          </table>
        </div>
      )}

      {section === 'team' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleCreateTeamMember} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold text-white">Add Owner Team Member</h2>
            <input type="text" required value={teamForm.name} onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })} placeholder="Member Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <input type="email" required value={teamForm.email} onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })} placeholder="Email" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <input type="text" value={teamForm.role_title} onChange={(e) => setTeamForm({ ...teamForm, role_title: e.target.value })} placeholder="Role Title" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <input type="password" value={teamForm.password} onChange={(e) => setTeamForm({ ...teamForm, password: e.target.value })} placeholder="Initial Password" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <div className="text-[11px] font-semibold text-slate-300 pt-1">Assign Permissions:</div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {OWNER_PERM_OPTIONS.map((p) => (
                <label key={p} className="flex items-center gap-1.5 text-slate-300">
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
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">Create Team Member</button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-white">Team Members ({team.length})</h2>
                <DataActionsBar rows={team} filename="owner_team" title="Owner Team" onRefresh={loadSectionData} dark />
              </div>
              {team.map((tm) => (
                <div key={tm.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">{tm.name} ({tm.role_title})</div>
                    <div className="text-[11px] text-slate-400">{tm.email} &bull; Perms: {(tm.permissions || []).join(', ') || 'None'}</div>
                  </div>
                  <button onClick={() => handleDeleteRow('/auth/team-members/', tm.id, 'Team Member')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">Remove</button>
                </div>
              ))}
            </div>

            {permRequests.length > 0 && (
              <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
                <h2 className="text-xs font-bold text-white">Team Permission Requests ({permRequests.length})</h2>
                {permRequests.map((pr) => (
                  <div key={pr.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white">{pr.member_name} requests <span className="text-cyan-300">{pr.requested_permission}</span></div>
                      <div className="text-[11px] text-slate-400">{pr.reason} &bull; Status: {pr.status}</div>
                    </div>
                    {pr.status === 'pending' && (
                      <div className="space-x-1.5">
                        <button onClick={async () => { await api.post(`/auth/permission-requests/${pr.id}/approve/`); loadSectionData(); }} className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px]">Approve</button>
                        <button onClick={async () => { await api.post(`/auth/permission-requests/${pr.id}/reject/`); loadSectionData(); }} className="px-2 py-1 rounded bg-rose-600 text-white text-[10px]">Reject</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={async (e) => { e.preventDefault(); await api.post('/auth/tickets/', ticketForm); setTicketForm({ subject: '', category: 'enquiry', message: '' }); setMsg('Enquiry ticket sent straight to Super Admin!'); loadSectionData(); }} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Enquiry Ticket (Direct to Super Admin)</h2>
            <input type="text" required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Subject" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <textarea rows={3} required value={ticketForm.message} onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} placeholder="Message straight to Super Admin..." className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <button type="submit" className="w-full py-2 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-semibold">Send Ticket</button>
          </form>
          <div className="md:col-span-2 bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-white">Enquiry Tickets ({tickets.length})</h2>
              <DataActionsBar rows={tickets} filename="owner_tickets" title="Owner Enquiry Tickets" onRefresh={loadSectionData} dark />
            </div>
            {tickets.map((t) => (
              <div key={t.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs flex items-center justify-between">
                <div>
                  <div className="font-semibold text-white">{t.subject} <span className="text-[10px] text-cyan-300 uppercase">[{t.status}]</span></div>
                  <div className="text-[11px] text-slate-400">{t.message}</div>
                </div>
                <button onClick={() => handleDeleteRow('/auth/tickets/', t.id, 'Ticket')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'appearance' && (
        <div className="max-w-md bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
          <div className="px-2.5 py-1.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[11px] text-emerald-200">
            Appearance settings apply <strong>immediately</strong> without Super Admin approval.
          </div>
          <h2 className="text-xs font-bold text-white">Partner Portal Appearance</h2>
          <div className="flex gap-2">
            {['cyan-blue', 'royal-navy', 'emerald'].map((t) => (
              <button key={t} type="button" onClick={() => { setThemeAccent(t); setMsg(`Appearance theme "${t}" applied live.`); }} className={`px-3 py-2 rounded-lg text-xs border ${themeAccent === t ? 'border-cyan-400 bg-cyan-500/20 text-white' : 'border-slate-700 text-slate-300'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
      )}
      {showInstPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#071633] border border-blue-400/30 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 text-xs text-slate-200">
            <div className="flex items-center justify-between border-b border-blue-400/20 pb-3">
              <h3 className="text-sm font-bold text-white">Institution Profile Preview</h3>
              <button type="button" onClick={() => setShowInstPreview(false)} className="px-3 py-1 rounded-lg border border-blue-400/30 text-xs cursor-pointer">Close</button>
            </div>
            {instForm.cover_image_url && <img src={instForm.cover_image_url} alt="Cover" className="w-full h-40 object-cover rounded-xl" />}
            <div className="flex items-center gap-3">
              {instForm.logo_url && <img src={instForm.logo_url} alt="Logo" className="w-12 h-12 rounded-xl bg-white p-1 object-contain" />}
              <div>
                <div className="text-base font-extrabold text-white">{instForm.institution_name || 'Institution Name'}</div>
                <div className="text-cyan-300">{[instForm.city, instForm.state, instForm.pincode].filter(Boolean).join(', ') || 'City, State'} · {instForm.ownership}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800"><div className="text-[10px] text-slate-400">Category</div><div className="font-bold text-white capitalize">{instForm.section.replace('_', ' ')}</div></div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800"><div className="text-[10px] text-slate-400">Annual Fee</div><div className="font-bold text-white">{instForm.annual_fee_min_inr ? `₹${Number(instForm.annual_fee_min_inr).toLocaleString('en-IN')}` : '—'} – {instForm.annual_fee_max_inr ? `₹${Number(instForm.annual_fee_max_inr).toLocaleString('en-IN')}` : '—'}</div></div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800"><div className="text-[10px] text-slate-400">Boards / Est.</div><div className="font-bold text-white">{instForm.boards} · {instForm.established_year || '—'}</div></div>
            </div>
            {instForm.facilities && <div><span className="font-bold text-white">Facilities:</span> {instForm.facilities}</div>}
            {instForm.description && <p className="text-slate-300 whitespace-pre-line">{instForm.description}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
