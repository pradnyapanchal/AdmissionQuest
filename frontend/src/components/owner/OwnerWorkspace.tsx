'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';

export type OwnerSection =
  | 'overview'
  | 'institutions'
  | 'leads'
  | 'admissions'
  | 'reviews'
  | 'subscription'
  | 'billing'
  | 'support';

export default function OwnerWorkspace({ section }: { section: OwnerSection }) {
  const [overview, setOverview] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [checkingOutId, setCheckingOutId] = useState<number | null>(null);

  // New Institution Registration form
  const [instForm, setInstForm] = useState({
    institution_name: '',
    section: 'engineering',
    city: '',
    state: '',
    official_email: '',
    official_phone: '',
    website: '',
  });
  const [ticketForm, setTicketForm] = useState({ subject: '', message: '' });

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadSectionData() {
    try {
      const tasks: Promise<any>[] = [];
      if (section === 'overview') tasks.push(api.get('/owner/overview/').then((r) => setOverview(r.data)));
      if (section === 'institutions' || section === 'overview')
        tasks.push(api.get('/auth/registrations/').then((r) => setRegistrations(pick(r.data))));
      if (section === 'leads' || section === 'overview')
        tasks.push(api.get('/leads/').then((r) => setLeads(pick(r.data))));
      if (section === 'admissions')
        tasks.push(api.get('/applications/').then((r) => setApps(pick(r.data))));
      if (section === 'reviews')
        tasks.push(api.get('/reviews/').then((r) => setReviews(pick(r.data))));
      if (section === 'subscription') {
        tasks.push(api.get('/plans/', { params: { active_only: 'true' } }).then((r) => setPlans(pick(r.data))));
        tasks.push(api.get('/subscriptions/').then((r) => setSubs(pick(r.data))));
      }
      if (section === 'billing') {
        tasks.push(api.get('/invoices/').then((r) => setInvoices(pick(r.data))));
      }
      if (section === 'support') {
        tasks.push(api.get('/auth/tickets/').then((r) => setTickets(pick(r.data))));
      }
      await Promise.all(tasks);
    } catch { /* ignore */ }
  }

  useEffect(() => {
    loadSectionData();
    const id = setInterval(loadSectionData, 12000);
    window.addEventListener('focus', loadSectionData);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', loadSectionData);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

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
      setMsg(
        `Test Payment Successful! Plan "${res.data?.plan}" activated. Invoice: ${res.data?.invoice_number} (Txn: ${res.data?.transaction_id})`
      );
      loadSectionData();
    } catch (err: any) {
      setMsg(err?.response?.data?.error || 'Checkout failed.');
    } finally {
      setCheckingOutId(null);
    }
  }

  async function handleSubmitInstitution(e: React.FormEvent) {
    e.preventDefault();
    const kind = instForm.section === 'boarding_school' ? 'boarding_school' : 'college';
    await api.post('/auth/registrations/', { ...instForm, kind });
    setInstForm({
      institution_name: '',
      section: 'engineering',
      city: '',
      state: '',
      official_email: '',
      official_phone: '',
      website: '',
    });
    setMsg('Institution submitted for Super Admin review.');
    loadSectionData();
  }

  async function handleLeadStage(id: number, stage: string) {
    await api.patch(`/leads/${id}/`, { stage });
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage } : l)));
  }

  async function handleAppStatus(id: number, statusVal: string) {
    await api.patch(`/applications/${id}/`, { status: statusVal });
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status: statusVal } : a)));
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/auth/tickets/', { ...ticketForm, category: 'owner' });
    setTicketForm({ subject: '', message: '' });
    setMsg('Support ticket sent.');
    loadSectionData();
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-[11px] underline">Close</button>
        </div>
      )}

      {section === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Leads', val: overview?.total_leads ?? leads.length, color: 'text-blue-400' },
              { label: 'Applications', val: overview?.total_applications ?? 0, color: 'text-emerald-400' },
              { label: 'Submissions', val: registrations.length, color: 'text-amber-400' },
              { label: 'Active Plan', val: overview?.active_plan || 'None', color: 'text-violet-400' },
            ].map((k) => (
              <div key={k.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <div className="text-[11px] text-slate-400">{k.label}</div>
                <div className={`text-lg font-bold mt-1 ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-xs font-bold text-white mb-2">Recent Leads</h2>
            {leads.length === 0 ? (
              <p className="text-xs text-slate-400">No leads assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {leads.slice(0, 5).map((l) => (
                  <div key={l.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-white">{l.name}</span> &bull;{' '}
                      <span className="text-slate-400">{l.phone}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase">
                      {l.stage}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'institutions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleSubmitInstitution} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Register / Claim Institution</h2>
            <input
              type="text"
              required
              value={instForm.institution_name}
              onChange={(e) => setInstForm({ ...instForm, institution_name: e.target.value })}
              placeholder="Institution Name"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <select
              value={instForm.section}
              onChange={(e) => setInstForm({ ...instForm, section: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            >
              <option value="engineering">Engineering College</option>
              <option value="management">Management College</option>
              <option value="boarding_school">Boarding School</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={instForm.city}
                onChange={(e) => setInstForm({ ...instForm, city: e.target.value })}
                placeholder="City"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
              <input
                type="text"
                required
                value={instForm.state}
                onChange={(e) => setInstForm({ ...instForm, state: e.target.value })}
                placeholder="State"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <input
              type="email"
              value={instForm.official_email}
              onChange={(e) => setInstForm({ ...instForm, official_email: e.target.value })}
              placeholder="Official Email"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <input
              type="tel"
              value={instForm.official_phone}
              onChange={(e) => setInstForm({ ...instForm, official_phone: e.target.value })}
              placeholder="Phone"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <button type="submit" className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
              Submit for Approval
            </button>
          </form>

          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-xs font-bold text-white">Submitted Institutions ({registrations.length})</h2>
              <DataActionsBar rows={registrations} filename="owner_institutions" title="Submitted Institutions" onRefresh={loadSectionData} dark />
            </div>
            {registrations.length === 0 ? (
              <p className="text-xs text-slate-400">No institution submissions yet.</p>
            ) : (
              <div className="space-y-2">
                {registrations.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-white">{r.institution_name}</div>
                      <div className="text-[11px] text-slate-400">
                        {r.section} &bull; {r.city}, {r.state}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 uppercase">
                        {r.status}
                      </span>
                      <button onClick={() => handleDeleteRow('/auth/registrations/', r.id, 'Submission')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'leads' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-xs font-bold text-white">Leads CRM Pipeline ({leads.length})</h2>
            <DataActionsBar rows={leads} filename="owner_leads" title="Owner Leads CRM" onRefresh={loadSectionData} dark />
          </div>
          {leads.length === 0 ? (
            <p className="text-xs text-slate-400">No leads yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Contact</th>
                    <th className="py-2 pr-3">Interest</th>
                    <th className="py-2 pr-3">Stage</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-3 font-medium text-white">{l.name}</td>
                      <td className="py-2 pr-3 text-slate-300">{l.phone} {l.email ? `• ${l.email}` : ''}</td>
                      <td className="py-2 pr-3 text-slate-400">{l.stream_interest}</td>
                      <td className="py-2 pr-3">
                        <select
                          value={l.stage}
                          onChange={(e) => handleLeadStage(l.id, e.target.value)}
                          className="px-2 py-1 text-[11px] rounded bg-slate-950 border border-slate-700 text-white"
                        >
                          {['new', 'contacted', 'counselled', 'applied', 'enrolled'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 text-right">
                        <button onClick={() => handleDeleteRow('/leads/', l.id, 'Lead')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">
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
      )}

      {section === 'admissions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-xs font-bold text-white">Student Applications ({apps.length})</h2>
            <DataActionsBar rows={apps} filename="owner_admissions" title="Student Applications" onRefresh={loadSectionData} dark />
          </div>
          {apps.length === 0 ? (
            <p className="text-xs text-slate-400">No student applications received yet.</p>
          ) : (
            <div className="space-y-2">
              {apps.map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-white">{a.applicant_name} &rarr; {a.institution_name}</div>
                    <div className="text-[11px] text-slate-400">{a.course_or_grade} &bull; {a.applicant_phone}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={a.status}
                      onChange={(e) => handleAppStatus(a.id, e.target.value)}
                      className="px-2 py-1 text-[11px] rounded bg-slate-900 border border-slate-700 text-white"
                    >
                      {['submitted', 'under_review', 'shortlisted', 'offer_issued', 'enrolled', 'rejected'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <button onClick={() => handleDeleteRow('/applications/', a.id, 'Application')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'reviews' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-xs font-bold text-white">Institution Reviews ({reviews.length})</h2>
            <DataActionsBar rows={reviews} filename="owner_reviews" title="Institution Reviews" onRefresh={loadSectionData} dark />
          </div>
          {reviews.length === 0 ? (
            <p className="text-xs text-slate-400">No reviews yet.</p>
          ) : (
            <div className="space-y-2">
              {reviews.map((r) => (
                <div key={r.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{r.title}</span>
                    <span className="text-amber-400">{r.rating}&#9733; &bull; {r.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'subscription' && (
        <div className="space-y-5">
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200">
            <strong>Testing Payment Mode Active:</strong> Select any plan below to test instant activation, transaction logging, and GST invoice generation. Real payment gateway can be plugged in later.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((p) => (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">{p.name}</h3>
                    {p.featured_boost && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-extrabold text-white mt-2">
                    &#8377;{Number(p.price_inr).toLocaleString('en-IN')}
                    <span className="text-[11px] font-normal text-slate-400">/{p.billing_cycle}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Up to {p.max_listings} listings &bull; {p.max_leads} leads
                  </p>
                  <ul className="mt-3 space-y-1.5 text-[11px] text-slate-300">
                    {(p.features || []).map((f: string, idx: number) => (
                      <li key={idx}>&#10003; {f}</li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => handleTestCheckout(p.id)}
                  disabled={checkingOutId === p.id}
                  className="mt-5 w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {checkingOutId === p.id ? 'Processing Test Checkout...' : 'Activate with Test Payment'}
                </button>
              </div>
            ))}
          </div>

          {subs.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <h3 className="text-xs font-bold text-white mb-2">Active Subscriptions</h3>
              <div className="space-y-2">
                {subs.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-white font-semibold">{s.plan_name}</span>
                    <span className="text-[11px] text-emerald-400 uppercase">{s.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'billing' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-xs font-bold text-white">Invoices &amp; Test Payment Receipts ({invoices.length})</h2>
            <DataActionsBar rows={invoices} filename="owner_invoices" title="Invoices & Receipts" onRefresh={loadSectionData} dark />
          </div>
          {invoices.length === 0 ? (
            <p className="text-xs text-slate-400">No invoices generated yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Invoice #</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Issued At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-2 pr-3 font-semibold text-white">{inv.invoice_number}</td>
                      <td className="py-2 pr-3 text-slate-200">&#8377;{inv.total_inr}</td>
                      <td className="py-2 pr-3 text-emerald-400 uppercase">{inv.status}</td>
                      <td className="py-2 text-slate-400">{String(inv.issued_at || '').slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleCreateTicket} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Contact Partner Support</h2>
            <input
              type="text"
              required
              value={ticketForm.subject}
              onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
              placeholder="Subject"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <textarea
              rows={3}
              required
              value={ticketForm.message}
              onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
              placeholder="Describe your request..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <button type="submit" className="w-full py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
              Submit Ticket
            </button>
          </form>
          <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <h2 className="text-xs font-bold text-white mb-2">Support History</h2>
            {tickets.map((t) => (
              <div key={t.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-white">{t.subject}</span>
                  <span className="text-[10px] text-slate-400 uppercase">{t.status}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{t.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
