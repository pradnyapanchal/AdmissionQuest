'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { PublicPageShell } from '@/components/PublicPageShell';
import { UnifiedGatewayCheckout, UnifiedCheckoutResult } from '@/components/shared/UnifiedGatewayCheckout';
import { api, getStoredUser } from '@/lib/api';
import { CheckCircle2, Clock, Printer, ShieldCheck, Tag } from 'lucide-react';

function PayPageContent() {
  const searchParams = useSearchParams();
  const qAmount = Number(searchParams.get('amount') || 0);
  const qPurpose = searchParams.get('purpose') || '';
  const qRef = searchParams.get('ref') || '';
  const aqRefReturn = searchParams.get('aq_ref') || '';

  const [payerName, setPayerName] = useState(searchParams.get('name') || '');
  const [payerEmail, setPayerEmail] = useState(searchParams.get('email') || '');
  const [payerPhone, setPayerPhone] = useState(searchParams.get('phone') || '');
  const [purposeTitle, setPurposeTitle] = useState(qPurpose || 'Admission & Counselling Fee');
  const [amountInput, setAmountInput] = useState(qAmount > 0 ? String(qAmount) : '2500');
  const [includeGst, setIncludeGst] = useState(true);
  const [couponCode, setCouponCode] = useState('');
  const [couponInfo, setCouponInfo] = useState<{ code: string; discount_percent?: number; discount_amount_inr?: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState('');

  const [taxRate, setTaxRate] = useState(18);
  const [result, setResult] = useState<UnifiedCheckoutResult | null>(null);
  const [errMsg, setErrMsg] = useState('');
  const [verifyingReturn, setVerifyingReturn] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    if (u) {
      if (!payerName) setPayerName(u.name || `${u.first_name || ''} ${u.last_name || ''}`.trim());
      if (!payerEmail) setPayerEmail(u.email || '');
      if (!payerPhone) setPayerPhone(u.phone || '');
    }
    api.get('/payments/active-gateways/').then((res) => {
      if (res.data?.tax_rate_percent !== undefined) setTaxRate(Number(res.data.tax_rate_percent || 0));
    }).catch(() => {});
  }, []);

  // Verify redirect callbacks (Instamojo, PayU, Stripe, Cashfree) when returning to /pay
  useEffect(() => {
    if (!aqRefReturn) return;
    setVerifyingReturn(true);
    const params: Record<string, string> = { order_ref: aqRefReturn };
    ['payment_id', 'payment_request_id', 'stripe_session_id', 'cf_order_id', 'txnid', 'status', 'hash', 'mac', 'amount', 'productinfo', 'firstname', 'email', 'mihpayid'].forEach((k) => {
      const val = searchParams.get(k);
      if (val) params[k] = val;
    });

    const verifyCall =
      params.payment_id || params.stripe_session_id || params.cf_order_id || params.hash
        ? api.post('/payments/verify/', params)
        : api.get(`/payments/status/?ref=${encodeURIComponent(aqRefReturn)}`);

    verifyCall
      .then((res) => {
        setResult(res.data);
      })
      .catch((e) => {
        setErrMsg(e?.response?.data?.error || 'Could not confirm payment return status.');
      })
      .finally(() => setVerifyingReturn(false));
  }, [aqRefReturn, searchParams]);

  const rawAmount = Math.max(0, Number(amountInput) || 0);
  const discountedBase = couponInfo
    ? couponInfo.discount_percent
      ? Math.max(1, rawAmount * (1 - couponInfo.discount_percent / 100))
      : Math.max(1, rawAmount - (couponInfo.discount_amount_inr || 0))
    : rawAmount;
  const gstAmount = includeGst ? Math.round((discountedBase * taxRate) / 100) : 0;
  const estimatedTotal = Math.round(discountedBase + gstAmount);

  const presets = [
    { label: 'Counselling Pass', amt: '999', title: '1-on-1 Priority Counselling' },
    { label: 'Application Assistance', amt: '2500', title: 'Admission Application Support' },
    { label: 'Institution Listing', amt: '4999', title: 'Featured Institution Package' },
  ];

  return (
    <PublicPageShell
      title="Pay Online — Direct & Secure Checkout"
      subtitle="Pay tuition deposits, counselling fees, or institution onboarding charges securely via Razorpay, Instamojo, PayU, Cashfree, Stripe, or UPI."
      badge="Universal Payment Desk"
    >
      <div className="max-w-5xl mx-auto">
        {verifyingReturn ? (
          <div className="rounded-3xl bg-white border border-blue-200 p-10 text-center space-y-3 shadow-sm">
            <p className="text-sm font-bold text-[#0b1e4d]">Verifying gateway signature and generating your receipt...</p>
          </div>
        ) : result ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm max-w-2xl mx-auto space-y-5">
            <div className="flex items-start gap-3">
              {result.status === 'paid' ? (
                <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
              ) : (
                <Clock className="w-10 h-10 text-amber-600 shrink-0" />
              )}
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 m-0">
                  {result.status === 'paid' ? 'Payment Verified & Confirmed' : 'UPI Reference Submitted for Approval'}
                </h2>
                <p className="text-xs text-slate-600 mt-1 mb-0">
                  {result.message || 'Thank you. Your transaction is recorded securely with an official invoice number.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs">
              <div><span className="text-slate-500 block">Order / Txn ID</span><strong className="font-mono text-slate-900">{result.transaction_id || result.order_ref}</strong></div>
              <div><span className="text-slate-500 block">Invoice Number</span><strong className="text-blue-700">{result.invoice_number || 'Pending Approval'}</strong></div>
              <div><span className="text-slate-500 block">Amount</span><strong className="text-slate-900">&#8377;{(result.amount_inr || estimatedTotal).toLocaleString('en-IN')}</strong></div>
              <div><span className="text-slate-500 block">Status</span><strong className="uppercase text-emerald-700">{result.status}</strong></div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print / Save Receipt
              </button>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Make Another Payment
              </button>
              <Link href="/" className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold no-underline">
                Back to Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            {/* Left: Payer & Amount Form */}
            <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-5 text-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-[#0b1e4d] m-0">1. Payer &amp; Payment Details</h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0d9488]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Encrypted Checkout
                </span>
              </div>

              {errMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {errMsg}
                </div>
              )}

              {!qAmount && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Quick Presets</span>
                  <div className="flex flex-wrap gap-2">
                    {presets.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setAmountInput(p.amt);
                          setPurposeTitle(p.title);
                        }}
                        className="px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50/60 hover:bg-blue-100 text-[11px] font-semibold text-blue-900 cursor-pointer"
                      >
                        {p.label} · &#8377;{p.amt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Full Name / Organization *</label>
                  <input
                    required
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="Your Name or Institution"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Email Address (for Receipt) *</label>
                  <input
                    type="email"
                    required
                    value={payerEmail}
                    onChange={(e) => setPayerEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={payerPhone}
                    onChange={(e) => setPayerPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Amount (INR) *</label>
                  <input
                    type="number"
                    min={1}
                    max={5000000}
                    required
                    value={amountInput}
                    readOnly={qAmount > 0}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-blue-600 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Payment Purpose / Remarks</label>
                  <input
                    value={purposeTitle}
                    onChange={(e) => setPurposeTitle(e.target.value)}
                    placeholder="Admission fee, counselling, listing upgrade, or invoice reference"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Coupon Code"
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs uppercase w-32 bg-white text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!couponCode.trim()) return;
                      try {
                        const r = await api.post('/billing/validate-coupon/', { code: couponCode.trim(), amount_inr: rawAmount || 1000 });
                        if (r.data?.valid) {
                          setCouponInfo(r.data);
                          setCouponMsg(`Applied ${r.data.code}`);
                        }
                      } catch (e: any) {
                        setCouponInfo(null);
                        setCouponMsg(e?.response?.data?.error || 'Invalid coupon');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Apply
                  </button>
                  {couponMsg && (
                    <span className={`text-[11px] font-semibold ${couponInfo ? 'text-emerald-700' : 'text-rose-600'}`}>{couponMsg}</span>
                  )}
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={includeGst} onChange={(e) => setIncludeGst(e.target.checked)} />
                  Include {taxRate}% GST Invoice
                </label>
              </div>
            </div>

            {/* Right: Summary & Gateway Chooser */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5 text-slate-800">
              <h2 className="text-base font-extrabold text-[#0b1e4d] m-0 border-b border-slate-100 pb-3">2. Order Summary</h2>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Purpose</span><span className="font-semibold text-slate-900 text-right max-w-[60%] truncate">{purposeTitle}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Base Amount</span><span className="font-semibold text-slate-900">&#8377;{Math.round(discountedBase).toLocaleString('en-IN')}</span></div>
                {includeGst && (
                  <div className="flex justify-between"><span className="text-slate-500">GST ({taxRate}%)</span><span className="font-semibold text-slate-900">&#8377;{gstAmount.toLocaleString('en-IN')}</span></div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold text-[#0b1e4d]">
                  <span>Total Payable</span>
                  <span>&#8377;{estimatedTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <UnifiedGatewayCheckout
                purpose="custom_pay"
                amountInr={Math.round(discountedBase)}
                description={purposeTitle}
                reference={qRef}
                couponCode={couponInfo?.code}
                payerName={payerName}
                payerEmail={payerEmail}
                payerPhone={payerPhone}
                includeGst={includeGst}
                returnPath="/pay"
                disabled={!payerName.trim() || !payerEmail.trim() || rawAmount < 1}
                onSuccess={(res) => setResult(res)}
                onPendingUpi={(res) => setResult(res)}
                onError={(e) => setErrMsg(e)}
              />
            </div>
          </div>
        )}
      </div>
    </PublicPageShell>
  );
}

export default function PublicPayPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0b1e4d] text-white flex items-center justify-center text-sm">Loading secure checkout...</div>}>
      <PayPageContent />
    </Suspense>
  );
}
