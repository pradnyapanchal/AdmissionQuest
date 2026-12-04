'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';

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
  }, []);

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
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Institution</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Location</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrations.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-semibold">{r.institution_name}</td>
                  <td className="px-3 py-2">{r.section}</td>
                  <td className="px-3 py-2">{r.city}, {r.state}</td>
                  <td className="px-3 py-2 uppercase">{r.status}</td>
                  <td className="px-3 py-2 text-right space-x-1.5">
                    <button onClick={() => handleApproveReg(r.id, 'approve')} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px]">
                      Approve
                    </button>
                    <button onClick={() => handleApproveReg(r.id, 'reject')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
                      Reject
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
          {reviews.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between">
              <div>
                <div className="font-semibold">{r.title} ({r.rating}&#9733;)</div>
                <div className="text-[11px] text-slate-500">{r.comment}</div>
              </div>
              <div className="space-x-1.5">
                <button onClick={() => handleReviewAction(r.id, 'approved')} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-[11px]">Approve</button>
                <button onClick={() => handleReviewAction(r.id, 'rejected')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">City</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-2 font-semibold">{u.name || u.username}</td>
                  <td className="px-3 py-2">{u.email}</td>
                  <td className="px-3 py-2 uppercase">{u.role}</td>
                  <td className="px-3 py-2">{u.city || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'tickets' && (
        <div className="space-y-2">
          {tickets.map((t) => (
            <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between">
              <div>
                <div className="font-semibold">{t.subject} <span className="text-[10px] uppercase text-slate-400">[{t.status}]</span></div>
                <div className="text-[11px] text-slate-500">{t.message}</div>
              </div>
              <button onClick={() => handleTicketReply(t.id)} className="px-2.5 py-1 rounded bg-blue-600 text-white text-[11px]">
                Reply &amp; Resolve
              </button>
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
            {broadcasts.map((b) => (
              <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-3">
                <div className="font-semibold">{b.title} <span className="text-[10px] text-slate-400">({b.target_role})</span></div>
                <div className="text-[11px] text-slate-600">{b.body}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Target</th>
                <th className="px-3 py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 font-semibold">{a.action}</td>
                  <td className="px-3 py-2">{a.actor_name}</td>
                  <td className="px-3 py-2">{a.target}</td>
                  <td className="px-3 py-2 text-slate-500">{String(a.created_at || '').slice(0, 16)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
