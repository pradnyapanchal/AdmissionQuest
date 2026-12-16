'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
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
    <PublicPageShell
      badge="Free Expert Guidance"
      title="1-on-1 Admission Counselling"
      subtitle="Get personalized shortlisting, cutoff guidance, fee comparison, and campus visit coordination across top Engineering Colleges, Management Colleges, and Boarding Schools."
    >
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="md:col-span-2 bg-white border border-[#bfdbfe] rounded-2xl p-6 shadow-sm">
            <span className="inline-block px-3 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-[11px] font-bold uppercase tracking-wide mb-3">
              Why Talk to Us
            </span>
            <h2 className="text-xl font-bold text-[#0b1e4d] mb-2">
              Personalized Shortlisting
            </h2>
            <p className="text-sm text-[#36507a] leading-relaxed mb-4">
              Our counsellors help you compare verified fees, cutoffs, placements, and hostel facilities without bias.
            </p>
            <ul className="space-y-3 text-sm text-[#0b1e4d]">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-[#1d4ed8] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
                <span>JEE, CET, CAT, XAT &amp; Boarding Admission timelines</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-[#0b1e4d] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
                <span>Verified fee structures &amp; scholarship eligibility</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-[#f97316] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
                <span>Direct campus visit &amp; admission office connect</span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 bg-white border border-[#bfdbfe] rounded-2xl p-6 shadow-sm text-[#0b1e4d]">
            {done && (
              <div className="mb-4 p-3 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] text-[#0b1e4d] text-xs font-medium">
                Request received! Our academic counsellor will contact you shortly.{' '}
                <Link href="/register" className="underline font-bold text-[#1d4ed8]">Create a Student Account</Link> to track progress.
              </div>
            )}
            {err && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {err}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#0b1e4d] mb-1">Student / Parent Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#f8fbff] border border-[#bfdbfe] text-[#0b1e4d]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#0b1e4d] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#f8fbff] border border-[#bfdbfe] text-[#0b1e4d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#0b1e4d] mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#f8fbff] border border-[#bfdbfe] text-[#0b1e4d]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#0b1e4d] mb-1">Category</label>
                  <select
                    value={stream}
                    onChange={(e) => setStream(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#f8fbff] border border-[#bfdbfe] text-[#0b1e4d]"
                  >
                    <option value="Engineering Colleges">Engineering Colleges</option>
                    <option value="Management Colleges">Management Colleges</option>
                    <option value="Boarding Schools">Boarding Schools</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#0b1e4d] mb-1">Preferred City / State</label>
                  <input
                    type="text"
                    value={cityPreference}
                    onChange={(e) => setCityPreference(e.target.value)}
                    placeholder="Pune, Bengaluru, Dehradun..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#f8fbff] border border-[#bfdbfe] text-[#0b1e4d]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#0b1e4d] mb-1">Annual Fee Budget</label>
                  <select
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#f8fbff] border border-[#bfdbfe] text-[#0b1e4d]"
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
                <label className="block text-[11px] font-bold text-[#0b1e4d] mb-1">Notes / Exam Scores</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share target course, grade, JEE/CAT score or questions..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#f8fbff] border border-[#bfdbfe] text-[#0b1e4d]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#0b1e4d] hover:brightness-110 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                {loading ? 'Booking Session...' : 'Book Free Counselling'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </PublicPageShell>
  );
}
