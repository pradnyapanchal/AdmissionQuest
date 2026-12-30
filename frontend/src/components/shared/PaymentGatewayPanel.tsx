'use client';

import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  AlertTriangle,
  Power,
  Plus,
  Trash2,
  CheckCircle2,
  Landmark,
  Building2,
  ArrowRightLeft,
} from 'lucide-react';
import { api } from '@/lib/api';

const METHOD_OPTIONS = ['UPI', 'Cards', 'NetBanking', 'Wallets', 'EMI'];

export function PaymentGatewayPanel({ title = 'Payment Gateway & Beneficiary Management' }: { title?: string }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState('razorpay');
  const [displayName, setDisplayName] = useState('AdmissionQuest Razorpay');
  const [keyId, setKeyId] = useState('');
  const [keySecret, setKeySecret] = useState('');
  const [salt, setSalt] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [checkoutMode, setCheckoutMode] = useState<'single' | 'multi'>('multi');
  const [upiId, setUpiId] = useState('');
  const [beneficiaryType, setBeneficiaryType] = useState('platform');
  const [beneficiaryName, setBeneficiaryName] = useState('AdmissionQuest EduTech Pvt Ltd');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [gstin, setGstin] = useState('');
  const [settlementCycle, setSettlementCycle] = useState('T+2');
  const [supportedMethods, setSupportedMethods] = useState<string[]>(['UPI', 'Cards', 'NetBanking', 'Wallets']);
  const [isSandbox, setIsSandbox] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [res, modeRes] = await Promise.all([
        api.get('/payment-gateways/'),
        api.get('/payment-gateways/checkout-mode/').catch(() => ({ data: { checkout_mode: 'multi' } })),
      ]);
      setItems(Array.isArray(res.data) ? res.data : res.data?.results || res.data?.items || []);
      if (modeRes.data?.checkout_mode) setCheckoutMode(modeRes.data.checkout_mode === 'single' ? 'single' : 'multi');
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleMethod = (m: string) => {
    setSupportedMethods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      await api.post('/payment-gateways/', {
        provider,
        gateway: provider,
        display_name: displayName,
        key_id: keyId,
        key_secret: keySecret,
        salt,
        webhook_secret: webhookSecret,
        upi_id: upiId,
        beneficiary_type: beneficiaryType,
        beneficiary_name: beneficiaryName,
        bank_name: bankName,
        account_number: accountNumber,
        ifsc_code: ifscCode,
        gstin,
        settlement_cycle: settlementCycle,
        supported_methods: supportedMethods,
        is_sandbox: isSandbox,
        is_active: true,
      });
      setMsg('Payment gateway & beneficiary account configured and validated.');
      setKeyId('');
      setKeySecret('');
      setSalt('');
      setWebhookSecret('');
      setUpiId('');
      setAccountNumber('');
      await load();
    } catch (e: any) {
      const d = e?.response?.data;
      setErr(d?.error || d?.detail || (typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Validation failed.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (gw: any) => {
    setMsg('');
    setErr('');
    try {
      const res = await api.post(`/payment-gateways/${gw.id}/toggle/`, {});
      setMsg(`${gw.display_name} is now ${res.data?.is_active ? 'Active' : 'Inactive'}.`);
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not toggle gateway.');
    }
  };

  const handleValidate = async (gw: any) => {
    setMsg('');
    setErr('');
    try {
      const res = await api.post(`/payment-gateways/${gw.id}/test/`, {});
      setMsg(res.data?.message || 'Gateway connection verified.');
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Gateway validation failed.');
      await load();
    }
  };

  const handleSetDefault = async (gw: any) => {
    setMsg('');
    setErr('');
    try {
      await api.post(`/payment-gateways/${gw.id}/set-default/`, {});
      setMsg(`${gw.display_name} set as Platform Default.`);
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not set default gateway.');
    }
  };

  const handleCheckoutModeChange = async (mode: 'single' | 'multi') => {
    setCheckoutMode(mode);
    try {
      await api.post('/payment-gateways/checkout-mode/', { checkout_mode: mode });
      setMsg(`Checkout mode switched to ${mode === 'single' ? 'Single Default Gateway' : 'Multi-Gateway Picker'}.`);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update checkout mode.');
    }
  };

  const handleDelete = async (gw: any) => {
    if (!confirm(`Delete payment gateway "${gw.display_name}"?`)) return;
    try {
      await api.delete(`/payment-gateways/${gw.id}/`);
      setMsg('Gateway deleted.');
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not delete gateway.');
    }
  };

  const activePlatformGw = items.find((g) => g.is_active && (!g.owner || g.beneficiary_type === 'platform'));
  const activeInstGw = items.find((g) => g.is_active && g.owner && g.beneficiary_type !== 'platform');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2 m-0">
            <CreditCard className="w-4 h-4 text-blue-600" /> {title}
          </h3>
          <p className="text-xs text-slate-500 mt-1 mb-0">
            Configure Razorpay, Instamojo (with Private Salt), PayU (with Salt), Cashfree, Stripe, or Direct UPI QR and choose your active checkout mode.
          </p>
        </div>
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => handleCheckoutModeChange('multi')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition ${
              checkoutMode === 'multi' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Multi-Gateway Options
          </button>
          <button
            type="button"
            onClick={() => handleCheckoutModeChange('single')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition ${
              checkoutMode === 'single' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Single Default Only
          </button>
        </div>
      </div>

      {/* Who Receives Payment? Routing Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              Platform Payments (Subscriptions, Boosts, Counselling)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
              {activePlatformGw ? 'Active' : 'Not Active'}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 m-0">
            <strong>Who receives money:</strong>{' '}
            {activePlatformGw
              ? `${activePlatformGw.beneficiary_name || 'AdmissionQuest Platform'} (${activePlatformGw.gateway?.toUpperCase()}${activePlatformGw.upi_id ? ` • ${activePlatformGw.upi_id}` : ''}${activePlatformGw.account_number_masked ? ` • A/C ${activePlatformGw.account_number_masked}` : ''})`
              : 'AdmissionQuest Platform Default Merchant Account (configure & activate below)'}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900">
              <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-600" />
              Institution Payments (Application &amp; Admission Fees)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
              {activeInstGw ? 'Custom Active' : 'Fallback to Platform'}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 m-0">
            <strong>Who receives money:</strong>{' '}
            {activeInstGw
              ? `${activeInstGw.beneficiary_name || activeInstGw.owner_name} (${activeInstGw.gateway?.toUpperCase()}${activeInstGw.upi_id ? ` • ${activeInstGw.upi_id}` : ''})`
              : 'Settled directly to the Institution Owner gateway if configured in Owner Panel, otherwise routed to Platform Default.'}
          </p>
        </div>
      </div>

      {msg && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}
      {err && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {err}
        </div>
      )}

      <form onSubmit={handleCreate} className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            >
              <option value="razorpay">Razorpay</option>
              <option value="instamojo">Instamojo (API + Auth + Salt)</option>
              <option value="payu">PayU (Merchant Key + Salt)</option>
              <option value="cashfree">Cashfree</option>
              <option value="stripe">Stripe</option>
              <option value="upi">UPI / Direct QR</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gateway Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Who Receives Payment</label>
            <select
              value={beneficiaryType}
              onChange={(e) => setBeneficiaryType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            >
              <option value="platform">AdmissionQuest Platform</option>
              <option value="institution">Institution / School Account</option>
              <option value="split">Platform + Institution Split</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Beneficiary / Payee Name</label>
            <input
              type="text"
              value={beneficiaryName}
              onChange={(e) => setBeneficiaryName(e.target.value)}
              placeholder="e.g. AdmissionQuest / School Trust"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {provider === 'upi' ? (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">UPI ID (Required)</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="admissionquest@icici"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                required
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {provider === 'razorpay'
                    ? 'Key ID (rzp_test_... / rzp_live_...)'
                    : provider === 'instamojo'
                      ? 'Instamojo API Key (X-Api-Key)'
                      : provider === 'payu'
                        ? 'PayU Merchant Key'
                        : provider === 'stripe'
                          ? 'Publishable Key (pk_test_...)'
                          : 'Merchant / App ID'}
                </label>
                <input
                  type="text"
                  value={keyId}
                  onChange={(e) => setKeyId(e.target.value)}
                  placeholder={provider === 'razorpay' ? 'rzp_test_12345678' : 'Enter Key / Merchant ID'}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {provider === 'instamojo'
                    ? 'Auth Token (X-Auth-Token) *'
                    : provider === 'payu'
                      ? 'Merchant Key Alt / Secret (Optional)'
                      : 'Key Secret *'}
                </label>
                <input
                  type="password"
                  value={keySecret}
                  onChange={(e) => setKeySecret(e.target.value)}
                  placeholder="Enter secret / auth token"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  required={provider !== 'payu'}
                />
              </div>
              {(provider === 'instamojo' || provider === 'payu') && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {provider === 'instamojo' ? 'Private Salt (MAC Verification) *' : 'Merchant Salt (v1 / v2) *'}
                  </label>
                  <input
                    type="password"
                    value={salt}
                    onChange={(e) => setSalt(e.target.value)}
                    placeholder="Enter Private / Merchant Salt"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    required
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Webhook Secret (Optional)</label>
                <input
                  type="password"
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  placeholder="whsec_..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Settlement UPI ID (Optional)</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="optional@icici"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                />
              </div>
            </>
          )}
        </div>

        {/* Bank / Payout Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1 border-t border-slate-200">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bank Name</label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. HDFC Bank"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Account Number</label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="Bank A/C No."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">IFSC Code</label>
            <input
              type="text"
              value={ifscCode}
              onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
              placeholder="HDFC0001234"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">GSTIN (Optional)</label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              placeholder="27AAACA..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Settlement Cycle</label>
            <select
              value={settlementCycle}
              onChange={(e) => setSettlementCycle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            >
              <option value="Instant">Instant</option>
              <option value="T+1">T+1 Business Day</option>
              <option value="T+2">T+2 Business Days</option>
              <option value="Weekly">Weekly</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-600 mr-1">Enabled Methods:</span>
            {METHOD_OPTIONS.map((m) => (
              <label key={m} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={supportedMethods.includes(m)}
                  onChange={() => toggleMethod(m)}
                  className="accent-blue-600"
                />
                {m}
              </label>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={isSandbox} onChange={(e) => setIsSandbox(e.target.checked)} />
              Sandbox / Test Mode
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> {saving ? 'Validating...' : 'Save & Validate Gateway'}
            </button>
          </div>
        </div>
      </form>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-3 py-2.5">Gateway</th>
              <th className="px-3 py-2.5">Who Receives (Beneficiary &amp; Bank/UPI)</th>
              <th className="px-3 py-2.5">Scope</th>
              <th className="px-3 py-2.5">Methods &amp; Payout</th>
              <th className="px-3 py-2.5">Mode</th>
              <th className="px-3 py-2.5">Validation</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">Loading gateways...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">No payment gateways configured yet.</td></tr>
            ) : (
              items.map((gw) => (
                <tr key={gw.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{gw.display_name}</span>
                      {gw.is_default && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold uppercase">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] uppercase text-slate-500 font-bold">
                      {gw.provider} {gw.salt_masked ? `• Salt ${gw.salt_masked}` : ''}
                    </div>
                    {gw.last_error && <div className="text-[11px] font-normal text-rose-600">{gw.last_error}</div>}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">
                    <div className="font-semibold text-slate-900 flex items-center gap-1">
                      <Landmark className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>{gw.beneficiary_name || gw.owner_name || 'AdmissionQuest Platform'}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {[
                        gw.bank_name,
                        gw.account_number_masked ? `A/C ${gw.account_number_masked}` : '',
                        gw.ifsc_code ? `IFSC ${gw.ifsc_code}` : '',
                        gw.upi_id ? `UPI: ${gw.upi_id}` : '',
                      ]
                        .filter(Boolean)
                        .join(' • ') || 'Merchant Settlement Account'}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                      {gw.owner_name || 'Platform Default'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {(Array.isArray(gw.supported_methods) && gw.supported_methods.length > 0
                        ? gw.supported_methods
                        : ['UPI', 'Cards']
                      ).map((m: string) => (
                        <span key={m} className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
                          {m}
                        </span>
                      ))}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Payout: {gw.settlement_cycle || 'T+2'}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${gw.is_sandbox ? 'bg-amber-50 text-amber-700' : 'bg-indigo-50 text-indigo-700'}`}>
                      {gw.is_sandbox ? 'Sandbox' : 'Live'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${gw.validation_status === 'valid' ? 'bg-emerald-50 text-emerald-700' : gw.validation_status === 'invalid' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                      {gw.validation_status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${gw.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                      {gw.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                    {!gw.is_default && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(gw)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold cursor-pointer"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggle(gw)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${gw.is_active ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100' : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'}`}
                    >
                      <Power className="w-3 h-3" /> {gw.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleValidate(gw)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold cursor-pointer"
                    >
                      <ShieldCheck className="w-3 h-3" /> Test API
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(gw)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
