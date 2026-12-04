'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';

export const ApprovalsCrmAdmin: React.FC = () => {
  const [subTab, setSubTab] = useState<'registrations' | 'reviews' | 'users' | 'tickets' | 'broadcasts' | 'audit'>('registrations');
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const [bTitle, setBTitle] = useState('');
  const [bBody, setBBody] = useState('');
  const [bTarget, setBTarget] = useState('all');

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadAll() {
    try {
      const [reg, rev, usr, tkt, brd, aud] = await Promise.all([
        api.get('/auth/registrations/').catch(() => ({ data: [] })),
        api.get('/reviews/').catch(() => ({ data: [] })),
        api.get('/auth/users/').catch(() => ({ data: [] })),
        api.get('/auth/tickets/').catch(() => ({ data: [] })),
        api.get('/auth/broadcasts/').catch(() => ({ data: [] })),
        api.get('/auth/audit-logs/').catch(() => ({ data: [] })),
      ]);
      setRegistrations(pick(reg.data));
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

  async function handleApproveReg(id: number, action: 'approve' | 'reject') {
    await api.post(`/auth/registrations/${id}/${action}/`);
    setMsg(`Registration #${id} ${action}d.`);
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
          { id: 'registrations', label: `Institution Approvals (${registrations.length})` },
          { id: 'reviews', label: `Reviews (${reviews.length})` },
          { id: 'users', label: `Users & Owners (${users.length})` },
          { id: 'tickets', label: `Support Tickets (${tickets.length})` },
          { id: 'broadcasts', label: `Broadcasts (${broadcasts.length})` },
          { id: 'audit', label: `Audit Log (${auditLogs.length})` },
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
                <th className="px-3 py-2">Institution</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Location</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrations.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-semibold">{r.institution_name}</td>
                  <td className="px-3 py-2">{r.section}</td>
                  <td className="px-3 py-2">{r.city}, {r.state}</td>
                  <td className="px-3 py-2 uppercase">{r.status}</td>
                  <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                    <button onClick={() => handleApproveReg(r.id, 'approve')} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px]">
                      Approve
                    </button>
                    <button onClick={() => handleApproveReg(r.id, 'reject')} className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[11px]">
                      Reject
                    </button>
                    <button onClick={() => handleDelete('/auth/registrations/', r.id, 'Registration')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'reviews' && (
        <div className="space-y-2">
          <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">Reviews ({reviews.length})</span>
            <DataActionsBar rows={reviews} filename="reviews" title="Reviews Moderation" onRefresh={loadAll} />
          </div>
          {reviews.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
              <div>
                <div className="font-semibold">{r.title} ({r.rating}&#9733;) <span className="text-[10px] uppercase text-slate-400">[{r.status}]</span></div>
                <div className="text-[11px] text-slate-500">{r.comment}</div>
              </div>
              <div className="space-x-1.5 shrink-0">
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
