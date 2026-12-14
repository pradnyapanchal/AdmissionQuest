'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Send, RefreshCw, CheckCircle2, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';

interface OtpChangeRequest {
  id: number;
  institution_name: string;
  old_values: Record<string, unknown>;
  new_values: Record<string, unknown>;
  changed_fields: string[];
  status: 'PENDING_OTP' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  otp_expires_at: string | null;
  otp_attempts: number;
  otp_max_attempts: number;
  attempts_remaining: number;
  otp_sent_to: string;
  rejection_reason: string;
  created_at: string;
}

const EDITABLE_FIELDS: Array<{ key: string; label: string; placeholder: string }> = [
  { key: 'phone', label: 'Contact Phone', placeholder: '+91 98765 43210' },
  { key: 'email', label: 'Admissions Email', placeholder: 'admissions@institution.edu' },
  { key: 'website', label: 'Official Website', placeholder: 'https://...' },
  { key: 'address', label: 'Campus Address', placeholder: 'Full campus address' },
  { key: 'annual_fee_min_inr', label: 'Annual Fee Min (INR)', placeholder: 'e.g. 120000' },
  { key: 'annual_fee_max_inr', label: 'Annual Fee Max (INR)', placeholder: 'e.g. 350000' },
  { key: 'short_description', label: 'Short Summary / Tagline', placeholder: 'Brief overview of your institution' },
  { key: 'admission_process', label: 'Admission Process', placeholder: 'Describe admission steps and dates' },
];

const STATUS_BADGE: Record<string, string> = {
  PENDING_OTP: 'bg-amber-100 text-amber-800 border-amber-200',
  PENDING_APPROVAL: 'bg-blue-100 text-blue-800 border-blue-200',
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-red-100 text-red-800 border-red-200',
  EXPIRED: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function OtpChangeApprovalPanel({
  institutionId,
  institutionKind,
}: {
  institutionId?: number | null;
  institutionKind?: string;
}) {
  const [requests, setRequests] = useState<OtpChangeRequest[]>([]);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [activeOtpReq, setActiveOtpReq] = useState<OtpChangeRequest | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ results: OtpChangeRequest[]; has_pending_approval: boolean }>(
        '/auth/otp-change-requests/'
      );
      const list = res.data?.results || [];
      setRequests(list);
      setLocked(Boolean(res.data?.has_pending_approval));
      const pendingOtp = list.find((r) => r.status === 'PENDING_OTP');
      if (pendingOtp && !activeOtpReq) {
        setActiveOtpReq(pendingOtp);
      }
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSubmitChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const changes: Record<string, string> = {};
    for (const [k, v] of Object.entries(formValues)) {
      if (v.trim()) changes[k] = v.trim();
    }
    if (!Object.keys(changes).length) {
      setMsg({ type: 'err', text: 'Enter at least one field you want to change.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post<{ request: OtpChangeRequest; message: string }>('/auth/otp-change-requests/', {
        institution_id: institutionId || undefined,
        institution_kind: institutionKind || undefined,
        changes,
      });
      setActiveOtpReq(res.data.request);
      setOtpInput('');
      setFormValues({});
      setMsg({ type: 'ok', text: res.data.message || '6-digit OTP sent to your registered email.' });
      await load();
    } catch (err: unknown) {
      const text =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Could not submit change request.';
      setMsg({ type: 'err', text });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (reqId: number) => {
    if (otpInput.trim().length !== 6) {
      setMsg({ type: 'err', text: 'Please enter the 6-digit OTP code from your email.' });
      return;
    }
    setVerifying(true);
    setMsg(null);
    try {
      const res = await api.post<{ request: OtpChangeRequest; message: string }>(
        `/auth/otp-change-requests/${reqId}/verify-otp/`,
        { otp: otpInput.trim() }
      );
      setActiveOtpReq(null);
      setOtpInput('');
      setMsg({
        type: 'ok',
        text: res.data.message || 'OTP verified! Your request is now Waiting for Super Admin Approval.',
      });
      await load();
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { error?: string; request?: OtpChangeRequest } } })?.response?.data;
      if (data?.request) setActiveOtpReq(data.request);
      setMsg({ type: 'err', text: data?.error || 'Invalid or expired OTP.' });
      await load();
    } finally {
      setVerifying(false);
    }
  };

  const handleResendOtp = async (reqId: number) => {
    setResending(true);
    setMsg(null);
    try {
      const res = await api.post<{ request: OtpChangeRequest; message: string }>(
        `/auth/otp-change-requests/${reqId}/resend-otp/`,
        {}
      );
      setActiveOtpReq(res.data.request);
      setOtpInput('');
      setMsg({ type: 'ok', text: res.data.message || 'A fresh 6-digit OTP has been emailed to you.' });
      await load();
    } catch (err: unknown) {
      const text =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to resend OTP.';
      setMsg({ type: 'err', text });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Flow summary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              OTP-Verified Profile Change Requests
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes are saved as pending, verified via a 6-digit email OTP (5-min expiry), and sent to Super Admin for approval before going live.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {msg && (
          <div
            className={`mt-3 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              msg.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {msg.text}
          </div>
        )}

        {/* Active OTP Verification Card */}
        {activeOtpReq && (activeOtpReq.status === 'PENDING_OTP' || activeOtpReq.status === 'EXPIRED') && (
          <div className="mt-4 rounded-xl border-2 border-blue-300 bg-blue-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-blue-950">
                Verify 6-Digit OTP for Request #{activeOtpReq.id} ({activeOtpReq.institution_name})
              </div>
              <span className="text-[11px] font-semibold text-blue-700">
                Sent to {activeOtpReq.otp_sent_to} · Attempts left: {activeOtpReq.attempts_remaining}/{activeOtpReq.otp_max_attempts}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                className="w-48 rounded-xl border border-blue-300 bg-white px-3 py-2 text-sm font-mono font-bold tracking-[0.25em] text-center text-slate-900"
              />
              <button
                type="button"
                disabled={verifying || activeOtpReq.status === 'EXPIRED'}
                onClick={() => void handleVerifyOtp(activeOtpReq.id)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
              >
                {verifying ? 'Verifying...' : 'Verify OTP & Submit'}
              </button>
              <button
                type="button"
                disabled={resending}
                onClick={() => void handleResendOtp(activeOtpReq.id)}
                className="px-3 py-2 rounded-xl border border-blue-300 bg-white text-blue-700 text-xs font-bold hover:bg-blue-50 disabled:opacity-50"
              >
                {resending ? 'Sending...' : 'Resend OTP'}
              </button>
            </div>
          </div>
        )}

        {/* Lock Banner when Waiting for Approval */}
        {locked ? (
          <div className="mt-4 rounded-xl bg-blue-50 border border-blue-200 p-4 flex items-start gap-3">
            <Lock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-blue-950">Status: Waiting for Super Admin Approval</div>
              <p className="text-xs text-blue-800 mt-0.5">
                Your verified change request is currently in review. Editing is locked until Super Admin approves or rejects your pending request.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitChanges} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {EDITABLE_FIELDS.map((f) => (
                <div key={f.key}>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{f.label}</label>
                  <input
                    type="text"
                    value={formValues[f.key] || ''}
                    onChange={(e) => setFormValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" /> {submitting ? 'Sending OTP...' : 'Submit Changes & Send 6-Digit OTP'}
            </button>
          </form>
        )}
      </div>

      {/* Request History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h4 className="text-sm font-bold text-slate-900 mb-3">Your Change Request History</h4>
        {loading ? (
          <div className="text-xs text-slate-500 py-4">Loading history...</div>
        ) : requests.length === 0 ? (
          <div className="text-xs text-slate-500 py-4">No OTP change requests submitted yet.</div>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">#{r.id} · {r.institution_name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[r.status] || ''}`}>
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">{new Date(r.created_at).toLocaleString()}</span>
                    {(r.status === 'PENDING_OTP' || r.status === 'EXPIRED') && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOtpReq(r);
                          if (r.status === 'EXPIRED') void handleResendOtp(r.id);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700"
                      >
                        {r.status === 'EXPIRED' ? 'Resend OTP' : 'Enter OTP'}
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-2 text-slate-600">
                  Fields: <strong>{(r.changed_fields || []).join(', ')}</strong>
                </div>
                {r.status === 'PENDING_APPROVAL' && (
                  <div className="mt-1.5 text-blue-700 font-semibold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Waiting for Super Admin Approval
                  </div>
                )}
                {r.status === 'APPROVED' && (
                  <div className="mt-1.5 text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approved & Applied Live
                  </div>
                )}
                {r.status === 'REJECTED' && (
                  <div className="mt-1.5 text-red-700 font-semibold flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Rejected: {r.rejection_reason || 'No reason provided'}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
