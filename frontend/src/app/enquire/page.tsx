'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { PublicPageShell } from '@/components/PublicPageShell';
import { api, getStoredUser } from '@/lib/api';
import { getInstitutionProfilePath } from '@/lib/institutionUrl';
import { CheckCircle2, MapPin, Search, Send } from 'lucide-react';

interface InstOption {
  id: number;
  slug: string;
  name: string;
  city: string;
  state: string;
  kind: 'college' | 'boarding_school';
  sections?: string[];
  badge: string;
}

function EnquireContent() {
  const searchParams = useSearchParams();
  const qType = (searchParams.get('type') || '').toLowerCase();
  const qSlug = searchParams.get('slug') || searchParams.get('college') || searchParams.get('boarding_school') || '';
  const qId = searchParams.get('id') || '';
  const qName = searchParams.get('name') || '';

  const [institutions, setInstitutions] = useState<InstOption[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [instSearch, setInstSearch] = useState('');
  const [selected, setSelected] = useState<InstOption | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [streamOrClass, setStreamOrClass] = useState('B.Tech / Engineering');
  const [preferredBoard, setPreferredBoard] = useState('CBSE');
  const [cityPref, setCityPref] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [message, setMessage] = useState(
    'Please share complete admission details, eligibility criteria, fee structure, and important application dates.'
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState<{ instName: string; instHref: string; leadId?: number } | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    if (u) {
      setIsLoggedIn(true);
      setName(u.name || `${u.first_name || ''} ${u.last_name || ''}`.trim());
      setEmail(u.email || '');
      setPhone(u.phone || '');
      setCityPref(u.city || u.student_profile?.preferred_location || '');
      if (u.student_profile?.preferred_class) setStreamOrClass(u.student_profile.preferred_class);
      if (u.student_profile?.preferred_board) setPreferredBoard(u.student_profile.preferred_board);
    }

    Promise.all([
      api.get('/colleges/?page_size=36').catch(() => ({ data: [] })),
      api.get('/boarding-schools/?page_size=36').catch(() => ({ data: [] })),
    ])
      .then(async ([cRes, sRes]) => {
        const cols = (Array.isArray(cRes.data) ? cRes.data : cRes.data?.results || []).map((c: any): InstOption => ({
          id: Number(c.id),
          slug: c.slug || String(c.id),
          name: c.name,
          city: c.city || '',
          state: c.state || '',
          kind: 'college',
          sections: Array.isArray(c.sections) ? c.sections : [],
          badge: Array.isArray(c.sections) && c.sections.includes('management') && !c.sections.includes('engineering') ? 'Management' : (c.stream || 'College'),
        }));
        const schs = (Array.isArray(sRes.data) ? sRes.data : sRes.data?.results || []).map((s: any): InstOption => ({
          id: Number(s.id),
          slug: s.slug || String(s.id),
          name: s.name,
          city: s.city || '',
          state: s.state || '',
          kind: 'boarding_school',
          badge: s.board || 'Boarding School',
        }));
        const all = [...cols, ...schs];
        setInstitutions(all);

        if (qSlug || qId || qName) {
          const lowerSlug = qSlug.toLowerCase();
          const lowerName = qName.toLowerCase();
          let match = all.find((it) => {
            if (qType && it.kind !== qType) return false;
            return (
              (lowerSlug && it.slug.toLowerCase() === lowerSlug) ||
              (qId && String(it.id) === qId) ||
              (lowerName && it.name.toLowerCase() === lowerName)
            );
          }) || all.find(
            (it) =>
              (lowerSlug && it.slug.toLowerCase() === lowerSlug) ||
              (qId && String(it.id) === qId) ||
              (lowerName && it.name.toLowerCase().includes(lowerName))
          );

          if (!match && qSlug) {
            try {
              const kindGuess: 'college' | 'boarding_school' = qType === 'boarding_school' ? 'boarding_school' : 'college';
              const ep = kindGuess === 'boarding_school' ? `/boarding-schools/${encodeURIComponent(qSlug)}/` : `/colleges/${encodeURIComponent(qSlug)}/`;
              const detailRes = await api.get(ep);
              const d = detailRes.data;
              if (d && d.id) {
                match = {
                  id: Number(d.id),
                  slug: d.slug || qSlug,
                  name: d.name || qName || 'Selected Institution',
                  city: d.city || '',
                  state: d.state || '',
                  kind: kindGuess,
                  sections: Array.isArray(d.sections) ? d.sections : [],
                  badge: kindGuess === 'boarding_school' ? (d.board || 'Boarding School') : (d.stream || 'College'),
                };
                setInstitutions((prev) => (prev.some((x) => x.id === match!.id && x.kind === match!.kind) ? prev : [match!, ...prev]));
              }
            } catch {
              // ignore if direct lookup fails
            }
          }

          if (match) {
            setSelected(match);
            if (match.kind === 'boarding_school') {
              setStreamOrClass('Class 6 - 12 (Boarding School)');
              if (!preferredBoard) setPreferredBoard('CBSE');
            } else {
              setStreamOrClass(match.badge && match.badge !== 'College' ? match.badge : 'MBA / B.Tech Admission');
              setPreferredBoard('');
            }
            if (match.city && !cityPref) setCityPref(match.city);
          }
        }
      })
      .finally(() => setLoadingList(false));
  }, [qType, qSlug, qId, qName]);

  useEffect(() => {
    const q = instSearch.trim();
    if (q.length < 2) return;
    const timer = setTimeout(() => {
      api.get(`/search/?q=${encodeURIComponent(q)}&limit=24`).then((res) => {
        const rows = Array.isArray(res.data?.results) ? res.data.results : [];
        if (!rows.length) return;
        const mapped: InstOption[] = rows.map((r: any) => {
          const isBs = r.kind === 'boarding_school';
          return {
            id: Number(r.id),
            slug: r.slug || String(r.id),
            name: r.name,
            city: r.city || '',
            state: r.state || '',
            kind: isBs ? 'boarding_school' : 'college',
            sections: Array.isArray(r.sections) ? r.sections : [],
            badge: isBs ? (r.board || 'Boarding School') : (Array.isArray(r.sections) && r.sections.includes('management') ? 'Management' : 'College'),
          };
        });
        setInstitutions((prev) => {
          const seen = new Set(prev.map((x) => `${x.kind}:${x.id}`));
          const extras = mapped.filter((m) => !seen.has(`${m.kind}:${m.id}`));
          return extras.length ? [...extras, ...prev] : prev;
        });
      }).catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [instSearch]);

  const filtered = useMemo(() => {
    const q = instSearch.trim().toLowerCase();
    if (!q) return institutions.slice(0, 24);
    return institutions
      .filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.city.toLowerCase().includes(q) ||
          i.state.toLowerCase().includes(q) ||
          i.badge.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [institutions, instSearch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!selected) {
      setErrorMsg('Please select a college or boarding school to submit your enquiry.');
      return;
    }
    if (!name.trim() || !phone.trim() || phone.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter your full name and a valid 10-digit mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      const payload: Record<string, any> = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        stream_interest: `${streamOrClass}${preferredBoard ? ` (${preferredBoard})` : ''}`.slice(0, 100),
        city_preference: (cityPref.trim() || selected.city || 'India').slice(0, 100),
        budget_range: budgetRange.trim().slice(0, 100),
        message: message.trim(),
        source: 'enquiry_page',
      };
      if (selected.kind === 'college') payload.college = selected.id;
      else payload.boarding_school = selected.id;

      const res = await api.post('/leads/', payload);
      setSubmitted({
        instName: selected.name,
        instHref: getInstitutionProfilePath({ kind: selected.kind, sections: selected.sections, section: selected.badge, slug: selected.slug }),
        leadId: res.data?.id,
      });
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.error ||
          err?.response?.data?.detail ||
          'Could not submit enquiry right now. Please verify your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicPageShell
      title={selected ? `Enquire at ${selected.name}` : 'Submit an Admission Enquiry'}
      subtitle="Send your enquiry directly to the selected college or boarding school admissions desk and track live updates in your Student Panel."
      badge="Official Enquiry Page"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <Link href="/colleges" className="text-cyan-300 hover:underline font-semibold">Browse Colleges</Link>
            <span className="text-slate-600">·</span>
            <Link href="/boarding-schools" className="text-cyan-300 hover:underline font-semibold">Browse Boarding Schools</Link>
          </div>
          <Link href={isLoggedIn ? '/account/enquiries' : '/login?next=/account/enquiries'} className="text-[#7db4ff] font-bold hover:underline">
            Track My Enquiries &rarr;
          </Link>
        </div>

        {submitted ? (
          <div className="rounded-3xl bg-[#08193d] border border-emerald-400/30 p-8 text-center space-y-4 shadow-xl">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h2 className="text-xl font-extrabold text-white">Enquiry Submitted Successfully!</h2>
            <p className="text-sm text-slate-300 max-w-lg mx-auto">
              Your admission enquiry for <strong className="text-white">{submitted.instName}</strong> has been recorded and routed to the admissions team. A confirmation email has been triggered.
            </p>
            {submitted.leadId && (
              <p className="text-xs font-mono text-slate-400">Reference ID: #ENQ-{submitted.leadId}</p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/account/enquiries"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow-md"
              >
                Track in My Enquiries &rarr;
              </Link>
              <Link
                href={submitted.instHref}
                className="px-5 py-2.5 rounded-xl border border-blue-400/30 bg-slate-900/60 text-slate-200 hover:text-white text-xs font-bold"
              >
                View {submitted.instName} Profile
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(null);
                  setSelected(null);
                }}
                className="px-4 py-2.5 rounded-xl border border-cyan-400/30 text-cyan-300 text-xs font-bold cursor-pointer"
              >
                Enquire at Another Institution
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="rounded-3xl bg-[#08193d] border border-blue-400/25 p-6 sm:p-8 shadow-2xl space-y-6">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            {/* Step 1: Institution Picker */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  1. Selected College / Boarding School *
                </label>
                {selected && (
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="text-xs font-bold text-[#7db4ff] hover:underline cursor-pointer"
                  >
                    Change Institution
                  </button>
                )}
              </div>

              {selected ? (
                <div className="p-4 rounded-2xl bg-slate-950/70 border border-cyan-400/30 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                      {selected.badge}
                    </span>
                    <h3 className="text-base font-extrabold text-white mt-1">{selected.name}</h3>
                    <p className="text-xs text-slate-300 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#7db4ff]" />
                      {[selected.city, selected.state].filter(Boolean).join(', ') || 'India'}
                    </p>
                  </div>
                  <Link
                    href={getInstitutionProfilePath({ kind: selected.kind, section: selected.badge, slug: selected.slug })}
                    className="text-xs font-bold text-[#7db4ff] hover:underline"
                  >
                    View Profile &rarr;
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={instSearch}
                      onChange={(e) => setInstSearch(e.target.value)}
                      placeholder="Search any college or boarding school by name, city, or board..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-cyan-400 outline-none"
                    />
                  </div>
                  {loadingList ? (
                    <p className="text-xs text-slate-400">Loading verified institutions...</p>
                  ) : (
                    <div className="max-h-52 overflow-y-auto grid sm:grid-cols-2 gap-2 pr-1">
                      {filtered.map((inst) => (
                        <button
                          key={`${inst.kind}-${inst.id}`}
                          type="button"
                          onClick={() => {
                            setSelected(inst);
                            if (inst.kind === 'boarding_school') {
                              setStreamOrClass('Class 6 - 12 (Boarding School)');
                              if (!preferredBoard) setPreferredBoard('CBSE');
                            } else {
                              setStreamOrClass(inst.badge && inst.badge !== 'College' ? inst.badge : 'MBA / B.Tech Admission');
                              if (preferredBoard === 'CBSE') setPreferredBoard('');
                            }
                            if (inst.city) setCityPref(inst.city);
                          }}
                          className="text-left p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-cyan-400/50 transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-white line-clamp-1">{inst.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {[[inst.city, inst.state].filter(Boolean).join(', ') || 'India', inst.badge].filter(Boolean).join(' · ')}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Student Form */}
            <div className="space-y-3 border-t border-white/10 pt-5">
              <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                2. Student &amp; Admission Requirements
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Student Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Class / Program Seeking Admission *</label>
                  <input
                    required
                    value={streamOrClass}
                    onChange={(e) => setStreamOrClass(e.target.value)}
                    placeholder="e.g. B.Tech CSE / MBA / Class 9"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    {selected?.kind === 'college' ? 'Preferred Entrance Exam / Specialization' : 'Preferred Board / Stream'}
                  </label>
                  <input
                    value={preferredBoard}
                    onChange={(e) => setPreferredBoard(e.target.value)}
                    placeholder={
                      selected?.kind === 'college'
                        ? 'e.g. JEE Main / CAT / XAT / CSE / Finance'
                        : 'e.g. CBSE / ICSE / IB / IGCSE'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Preferred City &amp; Budget</label>
                  <input
                    value={cityPref}
                    onChange={(e) => setCityPref(e.target.value)}
                    placeholder="Preferred city / state"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Counselling Requirements / Message</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
              <p className="text-[11px] text-slate-400">
                Each enquiry is stored as a dedicated record linked to your account &amp; institution.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Submitting...' : 'Submit Official Enquiry'}
              </button>
            </div>
          </form>
        )}
      </div>
    </PublicPageShell>
  );
}

export default function EnquirePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#04112c]" />}>
      <EnquireContent />
    </Suspense>
  );
}
