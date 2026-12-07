'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';

export const ApprovalsCrmAdmin: React.FC = () => {
  const [subTab, setSubTab] = useState<'registrations' | 'owner-changes' | 'team' | 'reviews' | 'users' | 'tickets' | 'broadcasts' | 'audit'>('registrations');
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
  const [inspectReg, setInspectReg] = useState<any | null>(null);
  const [inspectChange, setInspectChange] = useState<any | null>(null);

  const [staffForm, setStaffForm] = useState({ name: '', email: '', role_title: 'Content & SEO Editor', password: '', permissions: ['manage_seo', 'manage_blogs'] as string[] });
  const [bTitle, setBTitle] = useState('');
  const [bBody, setBBody] = useState('');
  const [bTarget, setBTarget] = useState('all');

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadAll() {
    try {
      const [reg, oc, tm, pr, rev, usr, tkt, brd, aud] = await Promise.all([
        api.get('/auth/registrations/').catch(() => ({ data: [] })),
        api.get('/auth/owner-changes/').catch(() => ({ data: [] })),
        api.get('/auth/team-members/', { params: { scope: 'admin' } }).catch(() => ({ data: [] })),
        api.get('/auth/permission-requests/').catch(() => ({ data: [] })),
        api.get('/reviews/').catch(() => ({ data: [] })),
        api.get('/auth/users/').catch(() => ({ data: [] })),
        api.get('/auth/tickets/').catch(() => ({ data: [] })),
        api.get('/auth/broadcasts/').catch(() => ({ data: [] })),
        api.get('/auth/audit-logs/').catch(() => ({ data: [] })),
      ]);
      setRegistrations(pick(reg.data));
      setOwnerChanges(pick(oc.data));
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
    loadAll();
    const id = setInterval(loadAll, 12000);
    window.addEventListener('focus', loadAll);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', loadAll);
    };
  }, []);

  async function handleDelete(endpoint: string, id: number, label: string) {
    if (!confirm(`Delete ${label} #${id}?`)) return;
    await api.delete(`${endpoint}${id}/`);
    setMsg(`${label} #${id} deleted.`);
    loadAll();
  }

  async function handleClearAuditLogs() {
    if (!confirm('Clear ALL audit logs?')) return;
    await api.post('/auth/audit-logs/clear-all/');
    setMsg('Audit logs cleared.');
    loadAll();
  }

  async function handleApproveReg(id: number, action: 'approve' | 'reject' | 'revert') {
    if (action === 'reject') {
      const reason = prompt('Enter rejection reason (optional — leave blank to reject without reason):', '');
      if (reason === null) return;
      await api.post(`/auth/registrations/${id}/reject/`, { reason: reason.trim() });
    } else if (action === 'revert') {
      await api.post(`/auth/registrations/${id}/revert/`, {});
    } else {
      await api.post(`/auth/registrations/${id}/approve/`);
    }
    setMsg(`Registration #${id} ${action === 'revert' ? 'reverted to pending' : action + 'd'}.`);
    loadAll();
  }

  async function handleOwnerChange(id: number, action: 'approve' | 'reject' | 'revert') {
    if (action === 'reject') {
      const reason = prompt('Enter rejection reason (optional — leave blank to reject without reason):', '');
      if (reason === null) return;
      await api.post(`/auth/owner-changes/${id}/reject/`, { reason: reason.trim() });
    } else if (action === 'revert') {
      const note = prompt('Enter revert note (optional):', 'Reverted by Super Admin') || 'Reverted by Super Admin';
      await api.post(`/auth/owner-changes/${id}/revert/`, { note });
    } else {
      await api.post(`/auth/owner-changes/${id}/approve/`);
    }
    setMsg(`Owner change request #${id} ${action === 'revert' ? 'reverted to pending' : action + 'd'}.`);
    loadAll();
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

  return (
    <div className="space-y-4 text-xs text-slate-800">
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
        {[
          { id: 'registrations', label: `Institutions (${registrations.length})` },
          { id: 'owner-changes', label: `Owner Changes (${ownerChanges.length})` },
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

      {msg && <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">{msg}</div>}

      {subTab === 'registrations' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold">Institution Approvals ({registrations.length})</span>
            <DataActionsBar rows={registrations} filename="institution_registrations" title="Institution Registrations" onRefresh={loadAll} />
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
              {registrations.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2">
                    <div className="font-semibold text-slate-900">{r.institution_name}</div>
                    <div className="text-[11px] text-slate-500">
                      Owner: {r.owner_full_name || r.owner_name || 'Partner'} {r.owner_designation ? `(${r.owner_designation})` : ''}
                    </div>
                    <div className="text-[10px] text-slate-400">{r.owner_email || r.official_email}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium capitalize">{r.section} ({r.kind})</div>
                    <div className="text-[11px] text-slate-500">{r.owner_phone || r.official_phone || '—'}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div>{r.city}, {r.state} {r.pincode ? `(${r.pincode})` : ''}</div>
                    {(r.annual_fee_min_inr || r.annual_fee_max_inr) && (
                      <div className="text-[10px] text-slate-500">
                        Fees: ₹{r.annual_fee_min_inr || '—'} – ₹{r.annual_fee_max_inr || '—'}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 uppercase font-semibold">{r.status}</td>
                  <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                    <button onClick={() => setInspectReg(r)} className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer">
                      View Details
                    </button>
                    <button onClick={() => handleApproveReg(r.id, 'approve')} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px] cursor-pointer">
                      Approve
                    </button>
                    <button onClick={() => handleApproveReg(r.id, 'reject')} className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[11px] cursor-pointer">
                      Reject
                    </button>
                    {r.status !== 'pending' && (
                      <button onClick={() => handleApproveReg(r.id, 'revert')} className="px-2 py-1 rounded bg-indigo-100 text-indigo-700 text-[11px] cursor-pointer">
                        Revert
                      </button>
                    )}
                    <button onClick={() => handleDelete('/auth/registrations/', r.id, 'Registration')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] cursor-pointer">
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
                <h3 className="text-base font-extrabold text-slate-900">{inspectReg.institution_name}</h3>
                <p className="text-[11px] text-slate-500">Full Submitted Registration &amp; Owner Information</p>
              </div>
              <button type="button" onClick={() => setInspectReg(null)} className="px-3 py-1 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Close</button>
            </div>
            {inspectReg.cover_image_url && <img src={inspectReg.cover_image_url} alt="Cover" className="w-full h-36 object-cover rounded-xl" />}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">Owner Contact</div>
                <div><strong>Name:</strong> {inspectReg.owner_full_name || inspectReg.owner_name || '—'}</div>
                <div><strong>Designation:</strong> {inspectReg.owner_designation || '—'}</div>
                <div><strong>Email:</strong> {inspectReg.owner_email || '—'}</div>
                <div><strong>Phone:</strong> {inspectReg.owner_phone || '—'}</div>
                <div><strong>Owner Status:</strong> <span className="uppercase font-semibold">{inspectReg.owner_status || '—'}</span></div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">Institution Details</div>
                <div><strong>Category / Kind:</strong> {inspectReg.section} ({inspectReg.kind})</div>
                <div><strong>Location:</strong> {[inspectReg.address, inspectReg.city, inspectReg.state, inspectReg.pincode].filter(Boolean).join(', ') || '—'}</div>
                <div><strong>Official Email:</strong> {inspectReg.official_email || '—'}</div>
                <div><strong>Official Phone:</strong> {inspectReg.official_phone || '—'}</div>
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
                <div className="text-[10px] font-bold uppercase text-slate-400">Fees &amp; Media</div>
                <div><strong>Annual Fee Range:</strong> ₹{inspectReg.annual_fee_min_inr || '—'} – ₹{inspectReg.annual_fee_max_inr || '—'}</div>
                <div><strong>Logo URL:</strong> {inspectReg.logo_url || '—'}</div>
                <div><strong>Cover URL:</strong> {inspectReg.cover_image_url || '—'}</div>
                <div><strong>Submission Status:</strong> <span className="uppercase font-semibold">{inspectReg.status}</span></div>
              </div>
            </div>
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
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button onClick={() => { handleApproveReg(inspectReg.id, 'approve'); setInspectReg(null); }} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">Approve &amp; Send Email</button>
              <button onClick={() => { handleApproveReg(inspectReg.id, 'reject'); setInspectReg(null); }} className="px-4 py-2 rounded-lg bg-amber-500 text-white font-bold cursor-pointer">Reject</button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'owner-changes' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold">Owner Edit &amp; Change Approvals ({ownerChanges.length})</span>
            <DataActionsBar rows={ownerChanges} filename="owner_change_requests" title="Owner Change Approvals" onRefresh={loadAll} />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b text-[10px] uppercase text-slate-500">
              <tr><th className="px-3 py-2">Owner</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Change Summary</th><th className="px-3 py-2">Status</th><th className="px-3 py-2 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ownerChanges.map((cr) => (
                <tr key={cr.id}>
                  <td className="px-3 py-2 font-semibold">{cr.owner_name}</td>
                  <td className="px-3 py-2">{cr.target_type}</td>
                  <td className="px-3 py-2">{cr.title}{cr.rejection_reason ? <div className="text-[10px] text-rose-600">Reason: {cr.rejection_reason}</div> : null}</td>
                  <td className="px-3 py-2 uppercase">{cr.status}</td>
                  <td className="px-3 py-2 text-right space-x-1 whitespace-nowrap">
                    <button onClick={() => setInspectChange(cr)} className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer">View Payload</button>
                    <button onClick={() => handleOwnerChange(cr.id, 'approve')} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px] cursor-pointer">Approve</button>
                    <button onClick={() => handleOwnerChange(cr.id, 'reject')} className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[11px] cursor-pointer">Reject</button>
                    {cr.status !== 'pending' && (
                      <button onClick={() => handleOwnerChange(cr.id, 'revert')} className="px-2 py-1 rounded bg-indigo-100 text-indigo-700 text-[11px] cursor-pointer">Revert</button>
                    )}
                    <button onClick={() => handleDelete('/auth/owner-changes/', cr.id, 'Change Request')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {inspectChange && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{inspectChange.title}</h3>
                <p className="text-[11px] text-slate-500">Owner: {inspectChange.owner_name} · Type: {inspectChange.target_type}</p>
              </div>
              <button type="button" onClick={() => setInspectChange(null)} className="px-3 py-1 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Close</button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              {Object.entries(inspectChange.payload || {}).map(([k, v]) => (
                <div key={k} className="border-b border-slate-200/70 pb-1.5 last:border-b-0">
                  <span className="font-bold text-slate-700 uppercase text-[10px]">{k}: </span>
                  <span className="text-slate-800 break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => { handleOwnerChange(inspectChange.id, 'approve'); setInspectChange(null); }} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">Approve &amp; Publish</button>
              <button onClick={() => { handleOwnerChange(inspectChange.id, 'reject'); setInspectChange(null); }} className="px-4 py-2 rounded-lg bg-amber-500 text-white font-bold cursor-pointer">Reject</button>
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
        <div className="space-y-3">
          <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">Reviews ({reviews.length})</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const kind = prompt('Institution type: enter "college" or "boarding_school":', 'college');
                  if (!kind) return;
                  const instId = prompt('Enter Institution ID (numeric):');
                  if (!instId || isNaN(Number(instId))) return;
                  const reviewerName = prompt('Reviewer Name:', 'Verified Student');
                  if (!reviewerName) return;
                  const title = prompt('Review Headline:', 'Great campus & infrastructure') || '';
                  const rating = Number(prompt('Rating (1-5):', '4.5') || '4.5');
                  const pros = prompt('Likes / Pros:', 'Good infrastructure and faculty') || '';
                  const cons = prompt('Dislikes / Cons (optional):', '') || '';
                  const comment = prompt('Review Comment:');
                  if (!comment) return;
                  await api.post('/reviews/', {
                    [kind === 'boarding_school' ? 'boarding_school' : 'college']: Number(instId),
                    reviewer_name: reviewerName,
                    reviewer_role: 'Verified User',
                    rating,
                    rating_parameters: { academics: rating, faculty: rating, infrastructure: rating, outcomes: rating, value: rating },
                    title,
                    pros,
                    cons,
                    comment,
                    status: 'approved',
                  });
                  setMsg('New user review added & published.');
                  loadAll();
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold"
              >
                + Add User Review
              </button>
              <DataActionsBar rows={reviews} filename="reviews" title="Reviews Moderation" onRefresh={loadAll} />
            </div>
          </div>
          {reviews.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
              <div>
                <div className="font-semibold">{r.title} ({r.rating}&#9733;) <span className="text-[10px] uppercase text-slate-400">[{r.status}]</span></div>
                <div className="text-[11px] text-slate-500">{r.comment}</div>
              </div>
              <div className="space-x-1.5 shrink-0">
                <button
                  onClick={async () => {
                    const newRating = prompt('Edit rating (1-5):', String(r.rating || 4.5));
                    if (newRating === null) return;
                    const newComment = prompt('Edit review comment:', r.comment || '');
                    if (newComment === null) return;
                    const newReply = prompt('Edit official reply (optional):', r.owner_reply || '');
                    await api.patch(`/reviews/${r.id}/`, {
                      rating: Number(newRating) || r.rating,
                      comment: newComment,
                      owner_reply: newReply ?? r.owner_reply,
                    });
                    setMsg(`Review #${r.id} updated.`);
                    loadAll();
                  }}
                  className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-[11px]"
                >
                  Edit
                </button>
                <button onClick={() => handleReviewAction(r.id, 'approved')} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px]">Approve</button>
                <button onClick={() => handleReviewAction(r.id, 'rejected')} className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[11px]">Reject</button>
                <button onClick={() => handleDelete('/reviews/', r.id, 'Review')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">Delete</button>
              </div>
            </div>
          ))}
        </div>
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
              <div className="space-x-1.5 shrink-0">
                <button onClick={() => handleTicketReply(t.id)} className="px-2.5 py-1 rounded bg-blue-600 text-white text-[11px]">
                  Reply
                </button>
                <button onClick={() => handleDelete('/auth/tickets/', t.id, 'Ticket')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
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
