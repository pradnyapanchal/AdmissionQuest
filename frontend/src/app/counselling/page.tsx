'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function CounsellingPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [stream, setStream] = useState('Engineering Colleges');
  const [cityPreference, setCityPreference] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      await api.post('/leads/', {
        name,
        phone,
        email,
        stream_interest: stream,
        city_preference: cityPreference,
        budget_range: budgetRange,
        message,
        source: 'counselling_page',
      });
      setDone(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (error: any) {
      setErr(error?.response?.data?.detail || 'Could not submit request. Please check your details.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link href="/" className="text-sm font-bold text-white flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-xs font-extrabold">AQ</span>
            <span>AdmissionQuest Counselling</span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/colleges" className="text-slate-300 hover:text-white">Colleges</Link>
            <Link href="/boarding-schools" className="text-slate-300 hover:text-white">Boarding Schools</Link>
            <Link href="/login" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">Login</Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="md:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 text-[10px] font-semibold uppercase tracking-wide mb-3">
              Free Expert Guidance
            </span>
            <h1 className="text-lg font-bold text-white mb-2">
              1-on-1 Admission Counselling
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Get personalized shortlisting, cutoff guidance, fee comparison, and campus visit coordination across top Engineering Colleges, Management Colleges, and Boarding Schools.
            </p>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">&#10003;</span>
                <span>JEE, CET, CAT, XAT &amp; Boarding Admission timelines</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">&#10003;</span>
                <span>Verified fee structures &amp; scholarship eligibility</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">&#10003;</span>
                <span>Direct campus visit &amp; admission office connect</span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6">
            {done && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
                Request received! Our academic counsellor will contact you shortly.{' '}
                <Link href="/register" className="underline font-semibold">Create a Student Account</Link> to track progress.
              </div>
            )}
            {err && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                {err}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Student / Parent Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Category</label>
                  <select
                    value={stream}
                    onChange={(e) => setStream(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="Engineering Colleges">Engineering Colleges</option>
                    <option value="Management Colleges">Management Colleges</option>
                    <option value="Boarding Schools">Boarding Schools</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Preferred City / State</label>
                  <input
                    type="text"
                    value={cityPreference}
                    onChange={(e) => setCityPreference(e.target.value)}
                    placeholder="Pune, Bengaluru, Dehradun..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Annual Fee Budget</label>
                  <select
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="">Flexible / Not decided</option>
                    <option value="Under ₹2 Lakh">Under ₹2 Lakh</option>
                    <option value="₹2 Lakh - ₹5 Lakh">₹2 Lakh - ₹5 Lakh</option>
                    <option value="₹5 Lakh - ₹12 Lakh">₹5 Lakh - ₹12 Lakh</option>
                    <option value="Above ₹12 Lakh">Above ₹12 Lakh</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Notes / Exam Scores</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share target course, grade, JEE/CAT score or questions..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
              >
                {loading ? 'Booking Session...' : 'Book Free Counselling'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
