'use client';

import React, { useState } from 'react';
import { Send, CheckCircle2, ShieldCheck, Sparkles, UserCheck, Phone, Mail } from 'lucide-react';

interface Props {
  initialCategory?: string;
  institutionName?: string;
  courseName?: string;
  level?: string;
  isNavyCard?: boolean;
}

export default function CounsellingForm({
  initialCategory,
  institutionName,
  courseName,
  level,
  isNavyCard = false,
}: Props) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    category: initialCategory || 'engineering_college',
    state: 'Karnataka',
    session: '2027–28',
    consent: true,
  });

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [leadId, setLeadId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const statesList = [
    'Karnataka',
    'Maharashtra',
    'Tamil Nadu',
    'Uttarakhand',
    'Delhi NCR',
    'Rajasthan',
    'Himachal Pradesh',
    'Telangana',
    'Kerala',
    'Gujarat',
    'West Bengal',
    'Punjab',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.name || !formData.phone || !formData.email) {
      setErrorMsg('Please enter your Name, Phone Number, and Email.');
      return;
    }

    if (!formData.consent) {
      setErrorMsg('Please confirm your consent to be contacted.');
      return;
    }

    setLoading(true);

    try {
      let res: Response;
      try {
        res = await fetch('http://localhost:8000/api/leads/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            phone: formData.phone,
            email: formData.email,
            category: formData.category,
            state: formData.state,
            session: formData.session,
            consent: formData.consent,
            institution_name: institutionName,
            course_name: courseName,
            level,
          }),
        });
      } catch {
        res = await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            institutionId: institutionName,
            courseId: courseName,
            level,
          }),
        });
      }

      const data = await res.json();

      if (res.ok) {
        setSubmitted(true);
        setLeadId(data.leadId || 'AQ-LEAD-2027');
      } else {
        setErrorMsg(data.error || 'Failed to submit counselling enquiry');
      }
    } catch (err) {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div
        className={`p-6 rounded-3xl text-center shadow-xl border ${
          isNavyCard
            ? 'bg-[#0f1f42] text-[#F4EDE0] border-[#f59a0b]/40'
            : 'bg-[#FBF7EE] text-[#0a1a33] border-[#0a1a33]/15'
        }`}
      >
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center mb-3">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <span className="text-[10px] font-bold tracking-widest uppercase bg-[#f59a0b]/20 text-[#ffc766] px-3 py-0.5 rounded-full">
          Request Confirmed
        </span>
        <h4 className="font-serif text-xl font-bold mt-2 mb-1">
          Thank you, {formData.name}!
        </h4>
        <p className="text-xs text-[#a9b8d0] mb-4 leading-relaxed">
          Your admission request (Ref: <b>{leadId}</b>) has been routed to our certified academic
          counsellor. We will call you at <b>{formData.phone}</b> shortly.
        </p>
        <button
          onClick={() => {
            setSubmitted(false);
            setFormData({
              name: '',
              phone: '',
              email: '',
              category: initialCategory || 'engineering_college',
              state: 'Karnataka',
              session: '2027–28',
              consent: true,
            });
          }}
          className="btn px-4 py-2 text-xs font-bold bg-[#f59a0b] text-[#0a1a33] rounded-xl"
        >
          Submit Another Request
        </button>
      </div>
    );
  }

  // Navy Sidebar Card Variant
  if (isNavyCard) {
    return (
      <div className="bg-[#0f1f42] border border-[#f59a0b]/30 rounded-3xl p-6 text-[#F4EDE0] shadow-2xl relative overflow-hidden">
        {/* Glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#f59a0b]/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div>
            <span className="pill text-[11px] font-bold text-[#ffc766] bg-[#f59a0b]/20 border border-[#f59a0b]/35 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f59a0b]" />
              Official Admissions 2027–28
            </span>
            <h3 className="font-serif text-xl font-bold text-[#F4EDE0]">
              {institutionName ? `Enquire at ${institutionName}` : 'Request a Callback'}
            </h3>
            <p className="text-xs text-[#a9b8d0] mt-1">
              Speak with an official campus admission officer directly.
            </p>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#a9b8d0] mb-1">
                Your Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul Verma"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#a9b8d0]/25 bg-[#0a1a33] text-[#F4EDE0] text-xs outline-none focus:border-[#f59a0b]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#a9b8d0] mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#a9b8d0]/25 bg-[#0a1a33] text-[#F4EDE0] text-xs outline-none focus:border-[#f59a0b]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#a9b8d0] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="rahul@example.com"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#a9b8d0]/25 bg-[#0a1a33] text-[#F4EDE0] text-xs outline-none focus:border-[#f59a0b]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#a9b8d0] mb-1">
                Your State *
              </label>
              <select
                value={formData.state}
                onChange={e => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#a9b8d0]/25 bg-[#0a1a33] text-[#F4EDE0] text-xs outline-none focus:border-[#f59a0b] cursor-pointer"
              >
                {statesList.map(st => (
                  <option key={st} value={st} className="bg-[#0a1a33]">
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {courseName && (
              <div className="p-2.5 rounded-xl bg-[#0a1a33] border border-[#a9b8d0]/20 text-xs">
                <span className="text-[10px] uppercase font-bold text-[#ffc766] block">
                  Enquiring Course:
                </span>
                <span className="text-[#F4EDE0] font-semibold">{courseName}</span>
                {level && (
                  <span className="text-[#a9b8d0] ml-1 capitalize">({level})</span>
                )}
              </div>
            )}

            <div className="pt-1">
              <label className="flex items-start gap-2 cursor-pointer text-[11px] text-[#a9b8d0] leading-tight">
                <input
                  type="checkbox"
                  checked={formData.consent}
                  onChange={e => setFormData({ ...formData, consent: e.target.checked })}
                  className="mt-0.5 accent-[#f59a0b] w-3.5 h-3.5 cursor-pointer flex-shrink-0"
                />
                <span>
                  I agree to receive admission updates & call from AdmissionQuest counselling desk.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn w-full py-3 min-h-[44px] text-xs font-bold text-[#0a1a33] bg-[#f59a0b] hover:bg-[#dc8700] rounded-xl shadow-md transition flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Submitting...</span>
              ) : (
                <>
                  <span>Request Callback</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-[#a9b8d0]/15 text-[11px] text-[#a9b8d0] space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#ffc766]" />
              <span>100% Free • Verified counselling • Zero spam</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Standard Two-Column Variant (For Home / Standalone)
  return (
    <div className="cf bg-white rounded-3xl border border-[#0a1a33]/15 overflow-hidden shadow-[var(--sh-paper)]">
      {/* Left Pitch Banner */}
      <div className="l bg-[#0a1a33] text-[#F4EDE0] p-8 lg:p-12 space-y-5">
        <span className="pill text-xs font-bold text-[#ffc766] bg-[#f59a0b]/20 border border-[#f59a0b]/35 px-3 py-1 rounded-full inline-flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#f59a0b]" />
          100% Free Academic Guidance
        </span>

        <h3 className="text-3xl font-serif font-bold text-[#F4EDE0] leading-tight">
          Confused about college cutoffs, fees or branches?
        </h3>

        <p className="text-sm text-[#a9b8d0] leading-relaxed">
          Speak directly with our senior educational advisors. We match your entrance exam
          percentile and budget with verified, approved institutions across India.
        </p>

        <div className="space-y-2.5 pt-4 text-xs text-[#F4EDE0]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#f59a0b]" />
            <span>Zero agent commission — 100% transparent counsel</span>
          </div>
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#f59a0b]" />
            <span>Personalized seat eligibility & cutoff analysis</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#f59a0b]" />
            <span>Scholarship guidance and hostel verification</span>
          </div>
        </div>
      </div>

      {/* Right Form Card */}
      <form onSubmit={handleSubmit} className="r p-6 lg:p-10 bg-[#FBF7EE] text-[#0a1a33]">
        <h4 className="font-serif text-2xl font-bold text-[#0a1a33] mb-1">
          {institutionName ? `Enquire with ${institutionName}` : 'Get Free Expert Counselling'}
        </h4>
        <p className="text-xs text-[#4a5675] mb-5">
          Fill in your details for Session 2027–28 guidance.
        </p>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-100 border border-red-300 text-red-800 text-xs mb-4">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4a5675] mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Ananya Sharma"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0a1a33]/15 bg-white text-[#0a1a33] text-sm focus:border-[#f59a0b] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4a5675] mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0a1a33]/15 bg-white text-[#0a1a33] text-sm focus:border-[#f59a0b] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4a5675] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="ananya@example.com"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0a1a33]/15 bg-white text-[#0a1a33] text-sm focus:border-[#f59a0b] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4a5675] mb-1">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0a1a33]/15 bg-white text-[#0a1a33] text-sm focus:border-[#f59a0b] focus:outline-none cursor-pointer"
              >
                <option value="engineering_college">Engineering Colleges</option>
                <option value="management_college">Management Colleges</option>
                <option value="boarding_school">Boarding Schools</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4a5675] mb-1">
                Preferred State *
              </label>
              <select
                value={formData.state}
                onChange={e => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0a1a33]/15 bg-white text-[#0a1a33] text-sm focus:border-[#f59a0b] focus:outline-none cursor-pointer"
              >
                {statesList.map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#4a5675]">
              <input
                type="checkbox"
                checked={formData.consent}
                onChange={e => setFormData({ ...formData, consent: e.target.checked })}
                className="mt-0.5 accent-[#f59a0b] w-4 h-4 cursor-pointer"
              />
              <span>
                I agree to be contacted by verified AdmissionQuest counsellors via phone / WhatsApp
                regarding academic admissions 2027–28.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn w-full mt-2 py-3 text-sm font-bold text-[#0a1a33] bg-[#f59a0b] hover:bg-[#dc8700] rounded-xl shadow-md transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Submitting Enquiry...</span>
            ) : (
              <>
                <span>Request Free Academic Call</span>
                <Send className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
