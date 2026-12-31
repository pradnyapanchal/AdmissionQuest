'use client';

import { useState } from 'react';
import { api, getStoredUser, setAuthSession } from '@/lib/api';

interface AccountSecurityCardProps {
  email?: string;
  variant?: 'light' | 'dark';
  onEmailUpdated?: (nextEmail: string) => void;
}

/**
 * Reusable Password Change, OTP-Verified Email Change & Session Revocation panel
 * shared by AQ Student (/account/profile) and Owner (/owner/my-profile) portals.
 */
export function AccountSecurityCard({ email = '', variant = 'light', onEmailUpdated }: AccountSecurityCardProps) {
  const isDark = variant === 'dark';

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [emailPw, setEmailPw] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailStep, setEmailStep] = useState<'form' | 'otp'>('form');
  const [emailBusy, setEmailBusy] = useState(false);

  const [sessionBusy, setSessionBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const cardCls = isDark
    ? 'bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-4'
    : 'bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4';
  const inputCls = isDark
    ? 'w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500'
    : 'w-full px-3 py-2 text-xs rounded-lg bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400';
  const subTitleCls = isDark ? 'text-xs font-bold text-white' : 'text-xs font-bold text-slate-900';
  const mutedCls = isDark ? 'text-[11px] text-slate-400' : 'text-[11px] text-slate-500';
  const dividerCls = isDark ? 'border-t border-slate-800 pt-4' : 'border-t border-slate-200 pt-4';

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (newPw !== confirmPw) {
      setErr('New password and confirmation do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const res = await api.post('/auth/change-password/', {
        current_password: curPw,
        new_password: newPw,
      });
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      setMsg(res.data?.message || 'Password updated successfully.');
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not update password.');
    } finally {
      setPwBusy(false);
    }
  }

  async function handleRequestEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setEmailBusy(true);
    try {
      const res = await api.post('/auth/change-email/request/', {
        new_email: newEmail.trim(),
        current_password: emailPw,
      });
      setEmailStep('otp');
      setMsg(res.data?.message || `Verification OTP sent to ${newEmail.trim()}. Check your inbox.`);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not send OTP to new email.');
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleConfirmEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setEmailBusy(true);
    try {
      const res = await api.post('/auth/change-email/confirm/', {
        new_email: newEmail.trim(),
        otp_code: emailOtp.trim(),
      });
      const updated = (res.data?.email || newEmail.trim()).toLowerCase();
      const stored = getStoredUser();
      const token = typeof window !== 'undefined' ? localStorage.getItem('aq_access_token') || '' : '';
      if (stored && token) {
        setAuthSession({ access: token, user: { ...stored, email: updated } });
      }
      onEmailUpdated?.(updated);
      setNewEmail('');
      setEmailPw('');
      setEmailOtp('');
      setEmailStep('form');
      setMsg(`Account email updated & verified to ${updated}.`);
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Invalid or expired OTP.');
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleSignOutOthers() {
    setMsg('');
    setErr('');
    setSessionBusy(true);
    try {
      const res = await api.post('/auth/sign-out-everywhere/', { others_only: true });
      setMsg(res.data?.message || 'Signed out other active sessions.');
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Could not revoke sessions.');
    } finally {
      setSessionBusy(false);
    }
  }

  return (
    <div className={cardCls}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className={isDark ? 'text-sm font-bold text-white' : 'text-sm font-bold text-slate-900'}>
            Account Security &amp; Login Credentials
          </h3>
          <p className={mutedCls}>
            Update password, change your login email with 6-digit OTP verification, or sign out other devices.
          </p>
        </div>
        <button
          type="button"
          disabled={sessionBusy}
          onClick={handleSignOutOthers}
          className={
            isDark
              ? 'px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 text-[11px] font-semibold cursor-pointer'
              : 'px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer'
          }
        >
          {sessionBusy ? 'Revoking...' : 'Sign Out Other Devices'}
        </button>
      </div>

      {msg && (
        <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-semibold">
          {msg}
        </div>
      )}
      {err && (
        <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-semibold">
          {err}
        </div>
      )}

      {/* Change Password */}
      <form onSubmit={handlePasswordUpdate} className="space-y-2.5">
        <div className={subTitleCls}>Change Password</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="password"
            required
            value={curPw}
            onChange={(e) => setCurPw(e.target.value)}
            placeholder="Current Password"
            className={inputCls}
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="New Password (min 8 chars)"
            className={inputCls}
          />
          <input
            type="password"
            required
            minLength={8}
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            placeholder="Confirm New Password"
            className={inputCls}
          />
        </div>
        <button
          type="submit"
          disabled={pwBusy}
          className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {pwBusy ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      {/* Change Email via OTP */}
      <div className={dividerCls}>
        <div className={`${subTitleCls} mb-1`}>
          Change Login Email {email ? `(Current: ${email})` : ''}
        </div>
        {emailStep === 'form' ? (
          <form onSubmit={handleRequestEmailOtp} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="New Email Address"
                className={inputCls}
              />
              <input
                type="password"
                required
                value={emailPw}
                onChange={(e) => setEmailPw(e.target.value)}
                placeholder="Verify Current Password"
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={emailBusy}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {emailBusy ? 'Sending OTP...' : 'Send Verification OTP to New Email'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmEmailOtp} className="space-y-2.5">
            <p className={mutedCls}>
              Enter the 6-digit OTP sent to <strong>{newEmail}</strong>:
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                required
                maxLength={10}
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value)}
                placeholder="6-digit OTP"
                className={`${inputCls} max-w-[180px]`}
              />
              <button
                type="submit"
                disabled={emailBusy}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {emailBusy ? 'Verifying...' : 'Confirm Email Change'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmailStep('form');
                  setEmailOtp('');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-400/40 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
