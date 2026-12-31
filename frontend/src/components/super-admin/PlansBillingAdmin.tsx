'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';
import { pushPanelNotification } from '@/components/NotificationBell';
import { PaymentGatewayPanel } from '@/components/shared/PaymentGatewayPanel';

export const PlansBillingAdmin: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [salesRows, setSalesRows] = useState<any[]>([]);
  const [salesSummary, setSalesSummary] = useState({ total_revenue_inr: 0, active_subscriptions: 0, expired_subscriptions: 0 });
  const [salesSearch, setSalesSearch] = useState('');
  const [includeSandbox, setIncludeSandbox] = useState(false);
  const [instUsers, setInstUsers] = useState<any[]>([]);
  const [instFilter, setInstFilter] = useState<'all' | 'active' | 'expired' | 'free'>('all');
  const [instSearch, setInstSearch] = useState('');
  const [assignModal, setAssignModal] = useState<{ owner_id: number; organization_name: string; plan_id: string; duration_days: number } | null>(null);
  const [subTab, setSubTab] = useState<'plans' | 'sales-report' | 'institution-plans' | 'subscriptions' | 'payments' | 'invoices' | 'gateways' | 'settings' | 'coupons' | 'history'>('plans');
  const [planSettings, setPlanSettings] = useState<any>({ default_tier: 'free', default_trial_days: 14, grace_period_days: 7, tax_rate_percent: 18, tax_label: 'GST', invoice_prefix: 'AQ-INV-', invoice_next_seq: 1001, auto_downgrade_to_free: true });
  const [coupons, setCoupons] = useState<any[]>([]);
  const [couponForm, setCouponForm] = useState({ code: '', discount_percent: 20, max_uses: 100 });
  const [subHistory, setSubHistory] = useState<any[]>([]);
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
      const [p, s, pay, inv, sr, ip, ps, cpn, hist] = await Promise.all([
        api.get('/plans/'),
        api.get('/subscriptions/'),
        api.get('/payments/'),
        api.get('/invoices/'),
        api.get(`/sales-report/?include_sandbox=${includeSandbox ? '1' : '0'}`).catch(() => ({ data: { results: [] } })),
        api.get(`/institution-plans/?filter=${instFilter}`).catch(() => ({ data: { results: [] } })),
        api.get('/billing/plan-settings/').catch(() => ({ data: null })),
        api.get('/billing/coupons/').catch(() => ({ data: { items: [] } })),
        api.get('/billing/history/').catch(() => ({ data: { items: [] } })),
      ]);
      setPlans(pick(p.data));
      setSubs(pick(s.data));
      setPayments(pick(pay.data));
      setInvoices(pick(inv.data));
      setSalesRows(sr.data?.results || []);
      setSalesSummary({
        total_revenue_inr: sr.data?.total_revenue_inr || 0,
        active_subscriptions: sr.data?.active_subscriptions || 0,
        expired_subscriptions: sr.data?.expired_subscriptions || 0,
      });
      setInstUsers(ip.data?.results || []);
      if (ps.data) setPlanSettings(ps.data);
      setCoupons(cpn.data?.items || []);
      setSubHistory(hist.data?.items || []);
    } catch { /* ignore */ }
  }

  useEffect(() => {
    loadAll();
    const id = setInterval(loadAll, 30000);
    window.addEventListener('focus', loadAll);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', loadAll);
    };
  }, [includeSandbox]);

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
      await api.post(`/billing/payments/${paymentId}/refund/`, { reason });
      setMsg('Refund processed & logged to Subscription History.');
      loadAll();
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Refund failed.');
    }
  }

  async function handleSubLifecycle(subId: number, action: 'trial' | 'extend' | 'cancel', days = 14) {
    setMsg('');
    setErr('');
    try {
      await api.post(`/billing/subscriptions/${subId}/${action}/`, { days });
      setMsg(`Subscription #${subId} ${action} applied.`);
      loadAll();
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Action failed.');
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
          { id: 'sales-report', label: `Sales Report (${salesRows.length})` },
          { id: 'institution-plans', label: `Institution User Plans (${instUsers.length})` },
          { id: 'subscriptions', label: `Subscriptions (${subs.length})` },
          { id: 'payments', label: `Payments & Refunds (${payments.length})` },
          { id: 'invoices', label: `Invoices (${invoices.length})` },
          { id: 'gateways', label: 'Payment Gateways' },
          { id: 'settings', label: 'Plan Settings Engine' },
          { id: 'coupons', label: `Coupons (${coupons.length})` },
          { id: 'history', label: `History & Audit (${subHistory.length})` },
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

      {msg && (() => { pushPanelNotification('Plans & Billing', msg); setMsg(''); return null; })()}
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
                min={-1}
                placeholder="Max Leads (-1 = Unlimited)"
                title="Lead allowance per plan (-1 for Unlimited)"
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
                    <td className="px-3 py-2.5 text-slate-600">{p.max_listings} listings &bull; {Number(p.max_leads) < 0 ? 'Unlimited' : p.max_leads} leads</td>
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
                  <td className="px-3 py-2 text-right space-x-1 whitespace-nowrap">
                    <button onClick={() => handleSubLifecycle(s.id, 'trial', 14)} className="px-2 py-1 rounded bg-blue-50 text-blue-700 text-[11px] cursor-pointer">
                      Trial 14d
                    </button>
                    <button onClick={() => handleSubLifecycle(s.id, 'extend', 30)} className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-[11px] cursor-pointer">
                      Extend 30d
                    </button>
                    <button onClick={() => handleSubLifecycle(s.id, 'cancel', 0)} className="px-2 py-1 rounded bg-amber-50 text-amber-700 text-[11px] cursor-pointer">
                      Cancel
                    </button>
                    <button onClick={() => handleDeleteRecord('/subscriptions/', s.id, 'Subscription')} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] cursor-pointer">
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
                <th className="px-3 py-2">Txn ID / UTR</th>
                <th className="px-3 py-2">Payer</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Gateway</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2 font-mono text-[11px]">
                    <div>{p.transaction_id}</div>
                    {p.utr_number && <div className="text-[10px] text-indigo-700">UTR: {p.utr_number}</div>}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{p.owner_name || p.payer_name || 'Direct Payer'}</td>
                  <td className="px-3 py-2 font-semibold">&#8377;{p.amount_inr}</td>
                  <td className="px-3 py-2 uppercase">{p.gateway_provider || p.payment_method}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : p.status === 'pending' ? 'bg-amber-50 text-amber-800' : 'bg-rose-50 text-rose-700'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right space-x-1 whitespace-nowrap">
                    {p.status === 'pending' && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api.post(`/super-admin/payments/${p.id}/approve-upi/`, { decision: 'approve' });
                            setMsg(`Payment #${p.id} approved & invoice generated.`);
                            loadAll();
                          } catch (e: any) {
                            setErr(e?.response?.data?.error || 'Could not approve payment.');
                          }
                        }}
                        className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Approve UPI
                      </button>
                    )}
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

      {subTab === 'sales-report' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-emerald-700">Total Revenue</div>
              <div className="text-xl font-extrabold text-emerald-900">&#8377;{salesSummary.total_revenue_inr.toLocaleString('en-IN')}</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-blue-700">Active Subscriptions</div>
              <div className="text-xl font-extrabold text-blue-900">{salesSummary.active_subscriptions}</div>
            </div>
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-rose-700">Expired Subscriptions</div>
              <div className="text-xl font-extrabold text-rose-900">{salesSummary.expired_subscriptions}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              value={salesSearch}
              onChange={(e) => setSalesSearch(e.target.value)}
              placeholder="Search institution, plan, or transaction ID..."
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-72 bg-white"
            />
            <button
              type="button"
              onClick={() => {
                const headers = ['Institution Name', 'Plan Name', 'Payment Mode', 'Activated Date', 'Expiry Date', 'Duration', 'Amount', 'Grand Total', 'Current Plan', 'Status'];
                const filtered = salesRows.filter((r) => !salesSearch.trim() || `${r.institution_name} ${r.plan_name} ${r.transaction_id}`.toLowerCase().includes(salesSearch.toLowerCase()));
                const csv = [headers.join(','), ...filtered.map((r) => [
                  `"${(r.institution_name || '').replace(/"/g, '""')}"`,
                  `"${(r.plan_name || '').replace(/"/g, '""')}"`,
                  r.payment_mode,
                  String(r.activated_at || '').slice(0, 10),
                  String(r.expires_at || '').slice(0, 10),
                  r.duration,
                  r.amount_inr,
                  r.grand_total_inr,
                  r.is_current_plan ? 'Yes' : 'No',
                  r.status,
                ].join(','))].join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `admissionquest-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              Export Sales CSV
            </button>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSandbox}
                onChange={(e) => setIncludeSandbox(e.target.checked)}
              />
              <span>Include Test Sandbox Rows</span>
            </label>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Institution Name</th>
                  <th className="px-3 py-2">Plan Name</th>
                  <th className="px-3 py-2">Payment Mode</th>
                  <th className="px-3 py-2">Activated Date</th>
                  <th className="px-3 py-2">Expiry Date</th>
                  <th className="px-3 py-2">Duration</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Grand Total</th>
                  <th className="px-3 py-2">Current Plan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesRows
                  .filter((r) => includeSandbox || (r.payment_mode !== 'test_sandbox' && !String(r.institution_name || '').toLowerCase().includes('test engineering')))
                  .filter((r) => !salesSearch.trim() || `${r.institution_name} ${r.plan_name} ${r.transaction_id}`.toLowerCase().includes(salesSearch.toLowerCase()))
                  .map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-bold text-slate-900">{r.institution_name}</td>
                      <td className="px-3 py-2 font-semibold text-blue-700">{r.plan_name}</td>
                      <td className="px-3 py-2">{r.payment_mode}</td>
                      <td className="px-3 py-2 text-slate-600">{String(r.activated_at || '').slice(0, 10) || '—'}</td>
                      <td className="px-3 py-2 text-slate-600">{String(r.expires_at || '').slice(0, 10) || '—'}</td>
                      <td className="px-3 py-2 capitalize">{r.duration}</td>
                      <td className="px-3 py-2">&#8377;{r.amount_inr}</td>
                      <td className="px-3 py-2 font-bold">&#8377;{r.grand_total_inr}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.is_current_plan ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {r.is_current_plan ? 'Yes' : 'No'}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'institution-plans' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                ['all', 'All Institution Users'],
                ['active', 'Active Paid Plans'],
                ['expired', 'Plan Expired'],
                ['free', 'Free / No Plan'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={async () => {
                    setInstFilter(id as any);
                    try {
                      const res = await api.get(`/institution-plans/?filter=${id}`);
                      setInstUsers(res.data?.results || []);
                    } catch {}
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    instFilter === id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              value={instSearch}
              onChange={(e) => setInstSearch(e.target.value)}
              placeholder="Search organization or email..."
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64 bg-white"
            />
          </div>

          {assignModal && (
            <div className="border border-blue-200 bg-blue-50/70 rounded-xl p-4 space-y-3">
              <div className="font-bold text-slate-900">Assign / Edit Plan for {assignModal.organization_name}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={assignModal.plan_id}
                  onChange={(e) => setAssignModal({ ...assignModal, plan_id: e.target.value })}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="">Select Plan...</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} (&#8377;{p.price_inr}/{p.billing_cycle})</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={assignModal.duration_days}
                  onChange={(e) => setAssignModal({ ...assignModal, duration_days: Number(e.target.value) || 365 })}
                  placeholder="Duration (days)"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!assignModal.plan_id) return;
                      await api.post('/institution-plans/', {
                        owner_id: assignModal.owner_id,
                        plan_id: Number(assignModal.plan_id),
                        duration_days: assignModal.duration_days,
                      });
                      setMsg(`Assigned plan to ${assignModal.organization_name}.`);
                      setAssignModal(null);
                      loadAll();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Plan
                  </button>
                  <button type="button" onClick={() => setAssignModal(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white cursor-pointer">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Organization / Institution</th>
                  <th className="px-3 py-2">Owner Email</th>
                  <th className="px-3 py-2">Current Plan</th>
                  <th className="px-3 py-2">Lead Usage</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Expiry Date</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {instUsers
                  .filter((u) => !instSearch.trim() || `${u.organization_name} ${u.email}`.toLowerCase().includes(instSearch.toLowerCase()))
                  .map((u) => (
                    <tr key={u.owner_id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-bold text-slate-900">{u.organization_name}</td>
                      <td className="px-3 py-2 text-slate-600">{u.email}</td>
                      <td className="px-3 py-2 font-semibold text-blue-700">{u.plan_name}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-800">
                            {u.unlimited
                              ? `${u.leads_used ?? 0} / Unlimited`
                              : `${u.leads_used ?? 0} / ${u.lead_limit ?? 0}`}
                          </span>
                          {!u.unlimited && (
                            <span className="text-[10px] text-slate-500">
                              ({u.leads_remaining ?? 0} left)
                            </span>
                          )}
                          {u.over_limit && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold uppercase">
                              Over Limit
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.plan_status === 'active' ? 'bg-emerald-50 text-emerald-700' : u.plan_status === 'expired' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {u.plan_status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-500">{String(u.expires_at || '').slice(0, 10) || '—'}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setAssignModal({
                            owner_id: u.owner_id,
                            organization_name: u.organization_name,
                            plan_id: u.plan_id ? String(u.plan_id) : (plans[0]?.id ? String(plans[0].id) : ''),
                            duration_days: 365,
                          })}
                          className="px-2.5 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold cursor-pointer"
                        >
                          {u.plan_id ? 'Edit / Upgrade Plan' : 'Assign Plan'}
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await api.patch('/billing/plan-settings/', planSettings);
            setMsg('Plan Settings Engine saved & logged to History.');
            loadAll();
          }}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 max-w-2xl"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900">Plan Settings Engine</h3>
            <p className="text-[11px] text-slate-500">Configure default onboarding tier, trial duration, grace period, tax rules, and sequential invoice formatting.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Onboarding Tier</label>
              <input value={planSettings.default_tier || 'free'} onChange={(e) => setPlanSettings({ ...planSettings, default_tier: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Trial Days</label>
              <input type="number" value={planSettings.default_trial_days || 14} onChange={(e) => setPlanSettings({ ...planSettings, default_trial_days: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Grace Period (Days)</label>
              <input type="number" value={planSettings.grace_period_days || 7} onChange={(e) => setPlanSettings({ ...planSettings, grace_period_days: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tax Rate (%)</label>
              <input type="number" step="0.1" value={planSettings.tax_rate_percent ?? 18} onChange={(e) => setPlanSettings({ ...planSettings, tax_rate_percent: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tax Label</label>
              <input value={planSettings.tax_label || 'GST'} onChange={(e) => setPlanSettings({ ...planSettings, tax_label: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sequential Invoice Prefix</label>
              <input value={planSettings.invoice_prefix || 'AQ-INV-'} onChange={(e) => setPlanSettings({ ...planSettings, invoice_prefix: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Next Invoice Sequence #</label>
              <input type="number" value={planSettings.invoice_next_seq || 1001} onChange={(e) => setPlanSettings({ ...planSettings, invoice_next_seq: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold pt-5 cursor-pointer">
              <input type="checkbox" checked={Boolean(planSettings.auto_downgrade_to_free)} onChange={(e) => setPlanSettings({ ...planSettings, auto_downgrade_to_free: e.target.checked })} />
              Auto-downgrade expired plans to Free
            </label>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
            Save Plan Settings
          </button>
        </form>
      )}

      {subTab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/billing/coupons/', couponForm);
              setCouponForm({ code: '', discount_percent: 20, max_uses: 100 });
              setMsg('Coupon saved.');
              loadAll();
            }}
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 h-fit"
          >
            <h3 className="font-bold text-slate-900">Create Coupon</h3>
            <input required value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} placeholder="Code (e.g. WELCOME20)" className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs uppercase" />
            <input type="number" value={couponForm.discount_percent} onChange={(e) => setCouponForm({ ...couponForm, discount_percent: Number(e.target.value) })} placeholder="Discount %" className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            <input type="number" value={couponForm.max_uses} onChange={(e) => setCouponForm({ ...couponForm, max_uses: Number(e.target.value) })} placeholder="Max uses" className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">Save Coupon</button>
          </form>
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                <tr><th className="px-3 py-2">Code</th><th className="px-3 py-2">Discount</th><th className="px-3 py-2">Usage</th><th className="px-3 py-2 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-mono font-bold">{c.code}</td>
                    <td className="px-3 py-2">{c.discount_percent}%</td>
                    <td className="px-3 py-2">{c.used_count} / {c.max_uses}</td>
                    <td className="px-3 py-2 text-right">
                      <button onClick={async () => { await api.delete(`/billing/coupons/?id=${c.id}`); loadAll(); }} className="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[11px] cursor-pointer">Delete</button>
                    </td>
                  </tr>
                ))}
                {coupons.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-slate-400">No coupons created yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'gateways' && <PaymentGatewayPanel />}

      {subTab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <span className="font-bold text-slate-900">Subscription, Plan &amp; Refund History ({subHistory.length})</span>
            <DataActionsBar rows={subHistory} filename="subscription_history" title="Subscription & Billing History" onRefresh={loadAll} />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Institution</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Plan Change</th>
                <th className="px-3 py-2">Notes</th>
                <th className="px-3 py-2">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subHistory.map((h) => (
                <tr key={h.id}>
                  <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(h.created_at).toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2 font-semibold">{h.institution_name || 'Global Settings'}</td>
                  <td className="px-3 py-2 uppercase font-bold text-blue-700">{h.action}</td>
                  <td className="px-3 py-2">{h.previous_plan ? `${h.previous_plan} → ${h.new_plan}` : h.new_plan || '—'}</td>
                  <td className="px-3 py-2 text-slate-600">{h.notes}</td>
                  <td className="px-3 py-2 text-slate-500">{h.actor}</td>
                </tr>
              ))}
              {subHistory.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">No subscription history recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
