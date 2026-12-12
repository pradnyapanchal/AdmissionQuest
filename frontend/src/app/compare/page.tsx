'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GitCompare, MapPin, Star, IndianRupee, Lock, LogIn } from 'lucide-react';
import { api, getStoredUser, setAuthSession } from '@/lib/api';
import { PublicPageShell } from '@/components/PublicPageShell';
import { PortalLoadingLogo } from '@/components/PortalLoadingLogo';
import { ImageCaptchaField } from '@/components/ImageCaptchaField';

interface CompareItem {
  id: number | string;
  name: string;
  slug?: string;
  city?: string;
  state?: string;
  stream?: string;
  rating?: number | string;
  fees_display?: string;
  avg_package?: string;
  board?: string;
}

export default function ComparePage() {
  const [user, setUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [colleges, setColleges] = useState<CompareItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [loading, setLoading] = useState(false);

  // Inline Login State for guests
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    setUser(u);
    setAuthChecked(true);
    if (u) loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [colRes, savedRes] = await Promise.allSettled([
        api.get('/colleges/?limit=24'),
        api.get('/saved/'),
      ]);
      const list =
        colRes.status === 'fulfilled'
          ? Array.isArray(colRes.value.data)
            ? colRes.value.data
            : colRes.value.data?.results || []
          : [];
      setColleges(list);
      const savedList =
        savedRes.status === 'fulfilled'
          ? Array.isArray(savedRes.value.data)
            ? savedRes.value.data
            : savedRes.value.data?.results || []
          : [];
      const preSelected = savedList
        .filter((s: any) => s.in_compare && s.college)
        .map((s: any) => s.college);
      if (preSelected.length > 0) {
        setSelectedIds(preSelected.slice(0, 3));
      } else if (list.length >= 2) {
        setSelectedIds([list[0].id, list[1].id]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    setLoginBusy(true);
    try {
      const res = await api.post('/auth/portal-login/', {
        email: identifier.trim(),
        username: identifier.trim(),
        password,
        captcha_token: captchaToken,
        captcha_code: captchaCode,
      });
      setAuthSession(res.data);
      setUser(res.data?.user || getStoredUser());
      loadData();
    } catch (err: any) {
      setLoginErr(err?.response?.data?.error || 'Invalid credentials or security code.');
    } finally {
      setLoginBusy(false);
    }
  };

  const toggleSelect = async (id: string | number) => {
    const exists = selectedIds.includes(id);
    const next = exists
      ? selectedIds.filter((x) => x !== id)
      : selectedIds.length >= 3
      ? [...selectedIds.slice(1), id]
      : [...selectedIds, id];
    setSelectedIds(next);
    try {
      await api.post('/saved/toggle/', { college: id, in_compare: !exists });
    } catch {}
  };

  const compared = colleges.filter((c) => selectedIds.includes(c.id));

  return (
    <PublicPageShell
      title="Compare Institutions Side-by-Side"
      subtitle="Evaluate Engineering Colleges, Management B-Schools, and Boarding Schools — synced directly with your Student Portal."
      badge="Decision Tool"
    >
      {!authChecked || loading ? (
        <PortalLoadingLogo inline label="Loading Comparison Workspace..." />
      ) : !user ? (
        <div className="max-w-md mx-auto bg-[#08193d] border border-blue-400/25 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4">
          <div className="flex items-center gap-2 text-[#7db4ff] text-xs font-bold uppercase tracking-wider">
            <Lock className="w-4 h-4" /> Login Required to Compare
          </div>
          <h2 className="text-xl font-extrabold text-white">Sign in to Compare &amp; Save Shortlists</h2>
          <p className="text-xs text-slate-300">
            Your compared institutions are automatically saved to your personal <b className="text-white">/account/compare</b> dashboard.
          </p>
          {loginErr && <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs">{loginErr}</div>}
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Email or username"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <ImageCaptchaField token={captchaToken} code={captchaCode} onTokenChange={setCaptchaToken} onCodeChange={setCaptchaCode} />
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-4 h-4" /> {loginBusy ? 'Signing in...' : 'Sign In & Open Compare'}
            </button>
          </form>
          <div className="text-center text-xs text-slate-300 pt-2 border-t border-white/10">
            New to AdmissionQuest?{' '}
            <Link href="/register" className="text-[#7db4ff] font-bold hover:underline">Create Account</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg mb-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-[#7db4ff]" /> Select up to 3 institutions (auto-saved to your panel)
              </h2>
              <Link href="/account/compare" className="text-xs font-bold text-[#7db4ff] hover:underline">
                Open My Saved Comparisons &rarr;
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {colleges.slice(0, 12).map((c) => {
                const active = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleSelect(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white border-cyan-300/40'
                        : 'bg-[#04112c] text-slate-200 border-blue-400/25 hover:border-[#7db4ff]'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {compared.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {compared.map((c) => (
                <div key={c.id} className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg flex flex-col gap-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">{c.stream || c.board || 'Institution'}</div>
                  <h3 className="text-lg font-bold text-white">{c.name}</h3>
                  <div className="text-sm text-slate-300 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#7db4ff]" /> {[c.city, c.state].filter(Boolean).join(', ') || 'India'}
                  </div>
                  <div className="border-t border-blue-400/20 pt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Rating</span>
                      <span className="font-semibold flex items-center gap-1 text-amber-400">
                        {Number(c.rating) > 0 ? <><Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {Number(c.rating).toFixed(1)}</> : <span className="text-xs text-slate-400">No reviews yet</span>}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Annual / Program Fee</span>
                      <span className="font-semibold flex items-center gap-0.5 text-white">
                        <IndianRupee className="w-3.5 h-3.5" /> {c.fees_display || 'On Request'}
                      </span>
                    </div>
                    {c.avg_package && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Avg Package</span>
                        <span className="font-semibold text-emerald-400">{c.avg_package}</span>
                      </div>
                    )}
                  </div>
                  <div className="pt-3 mt-auto">
                    <Link
                      href={`/college/${c.slug || c.id}`}
                      className="block text-center w-full py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-sm font-bold"
                    >
                      View Full Profile
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-10 text-center text-slate-300">
              Select institutions above to compare side-by-side.
            </div>
          )}
        </>
      )}
    </PublicPageShell>
  );
}
