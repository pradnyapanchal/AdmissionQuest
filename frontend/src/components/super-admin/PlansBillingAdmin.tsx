'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';

export const PlansBillingAdmin: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [subTab, setSubTab] = useState<'plans' | 'subscriptions' | 'payments' | 'invoices'>('plans');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    price_inr: 0,
    billing_cycle: 'yearly',
    max_listings: 1,
    max_leads: 100,
    featured_boost: false,
    description: '',
    featuresText: '',
  });

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadAll() {
    try {
      const [p, s, pay, inv] = await Promise.all([
        api.get('/plans/'),
        api.get('/subscriptions/'),
        api.get('/payments/'),
        api.get('/invoices/'),
      ]);
      setPlans(pick(p.data));
      setSubs(pick(s.data));
      setPayments(pick(pay.data));
      setInvoices(pick(inv.data));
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

  function startEdit(plan: any) {
    setEditingId(plan.id);
    setForm({
      name: plan.name || '',
      slug: plan.slug || '',
      price_inr: plan.price_inr || 0,
      billing_cycle: plan.billing_cycle || 'yearly',
      max_listings: plan.max_listings || 1,
      max_leads: plan.max_leads || 100,
      featured_boost: !!plan.featured_boost,
      description: plan.description || '',
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm({
      name: '',
      slug: '',
      price_inr: 0,
      billing_cycle: 'yearly',
      max_listings: 1,
      max_leads: 100,
      featured_boost: false,
      description: '',
      featuresText: '',
    });
  }

  async function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    const payload = {
      name: form.name,
      slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      price_inr: Number(form.price_inr),
      billing_cycle: form.billing_cycle,
      max_listings: Number(form.max_listings),
      max_leads: Number(form.max_leads),
      featured_boost: form.featured_boost,
      description: form.description,
      features: form.featuresText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
    };
    try {
      if (editingId) {
        await api.patch(`/plans/${editingId}/`, payload);
        setMsg('Plan updated.');
      } else {
        await api.post('/plans/', payload);
        setMsg('Plan created.');
      }
      resetForm();
      loadAll();
    } catch (error: any) {
      setErr(error?.response?.data?.detail || JSON.stringify(error?.response?.data || 'Failed to save plan'));
    }
  }

  async function handleToggleActive(plan: any) {
    setMsg('');
    setErr('');
    try {
      const res = await api.post(`/plans/${plan.id}/toggle-active/`);
      setMsg(`Plan "${plan.name}" is now ${res.data?.is_active ? 'Active' : 'Deactivated'}.`);
      loadAll();
    } catch {
      setErr('Could not toggle plan status.');
    }
  }

  async function handleDeletePlan(plan: any) {
    if (!confirm(`Delete plan "${plan.name}"? (Blocked if active subscribers exist)`)) return;
    setMsg('');
    setErr('');
    try {
      await api.delete(`/plans/${plan.id}/`);
      setMsg(`Plan "${plan.name}" deleted.`);
      loadAll();
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Cannot delete plan with active subscribers. Deactivate it instead.');
    }
  }

  async function handleRefund(paymentId: number) {
    const reason = prompt('Refund reason (e.g. Duplicate test charge):', 'Test refund') || 'Admin refund';
    try {
      await api.post(`/payments/${paymentId}/refund/`, { reason });
      setMsg('Refund processed.');
      loadAll();
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Refund failed.');
    }
  }

  async function handleDeleteRecord(endpoint: string, id: number, label: string) {
    if (!confirm(`Delete ${label} #${id}?`)) return;
    try {
      await api.delete(`${endpoint}${id}/`);
      setMsg(`${label} #${id} deleted.`);
      loadAll();
    } catch (error: any) {
      setErr(error?.response?.data?.error || `Could not delete ${label}.`);
    }
  }

  return (
    <div className="space-y-4 text-xs text-slate-800">
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
        {[
          { id: 'plans', label: `Plans CRUD (${plans.length})` },
          { id: 'subscriptions', label: `Subscriptions (${subs.length})` },
          { id: 'payments', label: `Payments & Refunds (${payments.length})` },
          { id: 'invoices', label: `Invoices (${invoices.length})` },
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
      {err && <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">{err}</div>}

      {subTab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleSavePlan} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{editingId ? 'Edit Subscription Plan' : 'Create Subscription Plan'}</h3>
              {editingId && (
                <button type="button" onClick={resetForm} className="text-[11px] text-blue-600 underline">
                  + New
                </button>
              )}
            </div>
            <input
              type="text"
              required
              placeholder="Plan Name (e.g. Growth Pro)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
            <input
              type="text"
              placeholder="Slug (auto if blank)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                placeholder="Price INR"
                value={form.price_inr}
                onChange={(e) => setForm({ ...form, price_inr: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
              />
              <select
                value={form.billing_cycle}
                onChange={(e) => setForm({ ...form, billing_cycle: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Max Listings"
                value={form.max_listings}
                onChange={(e) => setForm({ ...form, max_listings: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
              />
              <input
                type="number"
                placeholder="Max Leads"
                value={form.max_leads}
                onChange={(e) => setForm({ ...form, max_leads: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-[11px] text-slate-700">
              <input
                type="checkbox"
                checked={form.featured_boost}
                onChange={(e) => setForm({ ...form, featured_boost: e.target.checked })}
              />
              <span>Featured Search Boost</span>
            </label>
            <textarea
              rows={3}
              placeholder="Features (one per line)"
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
            <button type="submit" className="w-full py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold">
              {editingId ? 'Update Plan' : 'Create Plan'}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <span className="font-bold text-slate-900">Plans ({plans.length})</span>
              <DataActionsBar rows={plans} filename="subscription_plans" title="Subscription Plans" onRefresh={loadAll} />
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Plan</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Limits</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plans.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">
                      {p.name}
                      <div className="text-[10px] font-normal text-slate-400">{p.slug}</div>
                    </td>
                    <td className="px-3 py-2.5">&#8377;{p.price_inr}/{p.billing_cycle}</td>
                    <td className="px-3 py-2.5 text-slate-600">{p.max_listings} listings &bull; {p.max_leads} leads</td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {p.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button onClick={() => startEdit(p)} className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[11px]">
                        Edit
                      </button>
                      <button onClick={() => handleToggleActive(p)} className="px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-800 text-[11px]">
                        {p.is_active ? 'Deactivate' : 'Reactivate'}
                      </button>
                      <button onClick={() => handleDeletePlan(p)} className="px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 text-[11px]">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'subscriptions' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold text-slate-900">Subscriptions ({subs.length})</span>
            <DataActionsBar rows={subs} filename="subscriptions" title="Subscriptions" onRefresh={loadAll} />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Owner</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Test Mode</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subs.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2 font-medium">{s.owner_name || `Owner #${s.owner}`}</td>
                  <td className="px-3 py-2">{s.plan_name}</td>
                  <td className="px-3 py-2 uppercase text-emerald-700 font-semibold">{s.status}</td>
                  <td className="px-3 py-2">{s.is_test_mode ? 'Sandbox' : 'Live'}</td>
                  <td className="px-3 py-2 text-right">
                    <button onClick={() => handleDeleteRecord('/subscriptions/', s.id, 'Subscription')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold text-slate-900">Payments &amp; Refunds ({payments.length})</span>
            <DataActionsBar rows={payments} filename="payments" title="Payments & Refunds" onRefresh={loadAll} />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Txn ID</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Gateway</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2 font-mono text-[11px]">{p.transaction_id}</td>
                  <td className="px-3 py-2">&#8377;{p.amount_inr}</td>
                  <td className="px-3 py-2">{p.gateway}</td>
                  <td className="px-3 py-2 uppercase">{p.status}</td>
                  <td className="px-3 py-2 text-right space-x-1">
                    {p.status === 'paid' && (
                      <button onClick={() => handleRefund(p.id)} className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[11px]">
                        Refund
                      </button>
                    )}
                    <button onClick={() => handleDeleteRecord('/payments/', p.id, 'Payment')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'invoices' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold text-slate-900">Invoices ({invoices.length})</span>
            <DataActionsBar rows={invoices} filename="invoices" title="Invoices" onRefresh={loadAll} />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Invoice #</th>
                <th className="px-3 py-2">Total</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((i) => (
                <tr key={i.id}>
                  <td className="px-3 py-2 font-semibold">{i.invoice_number}</td>
                  <td className="px-3 py-2">&#8377;{i.total_inr}</td>
                  <td className="px-3 py-2 uppercase text-emerald-700">{i.status}</td>
                  <td className="px-3 py-2 text-slate-500">{String(i.issued_at || '').slice(0, 10)}</td>
                  <td className="px-3 py-2 text-right">
                    <button onClick={() => handleDeleteRecord('/invoices/', i.id, 'Invoice')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px]">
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
