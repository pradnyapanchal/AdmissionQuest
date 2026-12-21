'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { api } from '@/lib/api';
import { Calendar, CheckCircle2, Award, ArrowRight, FileCheck2, Sparkles, BookOpen } from 'lucide-react';

interface EditorialItem {
  id: number;
  kind: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  media_url?: string;
  is_published: boolean;
}

export default function AdmissionsPage() {
  const [guides, setGuides] = useState<EditorialItem[]>([]);

  useEffect(() => {
    api
      .get('/sections/editorial-content/', { params: { kind: 'guide', _t: Date.now() } })
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setGuides(list.filter((x: EditorialItem) => x.is_published !== false));
      })
      .catch(() => setGuides([]));
  }, []);

  return (
    <PublicPageShell
      title="Admissions Guide 2026–27"
      subtitle="Everything you need for Engineering, Management, and Boarding School admissions: timelines, step-by-step process, documents, and scholarships."
      badge="Admissions Hub"
    >
      <div className="space-y-10">
        {/* Step-by-Step Admissions Process */}
        <section id="process" className="bg-white rounded-2xl border border-[#bfdbfe] p-7 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0d9488] mb-2">
            <CheckCircle2 className="w-4 h-4" /> Step-by-Step Admissions Process
          </div>
          <h2 className="text-2xl font-extrabold text-[#0b1e4d] mb-5">From Shortlisting to Confirmed Admission</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { step: '01', title: 'Discover & Compare', desc: 'Filter institutions by exam cutoffs, fees, location, hostel life, and placement outcomes.' },
              { step: '02', title: 'Free Counselling', desc: 'Book a 1-on-1 call with an AdmissionQuest counsellor to shortlist best-fit campuses.' },
              { step: '03', title: 'Apply & Upload Docs', desc: 'Submit enquiries or Common Applications with academic transcripts and entrance scores.' },
              { step: '04', title: 'Interviews & Seat Lock', desc: 'Complete GD/PI or school interaction rounds, avail scholarships, and confirm admission.' },
            ].map((s) => (
              <div key={s.step} className="rounded-xl bg-[#f4f8ff] border border-[#bfdbfe] p-4">
                <div className="text-xs font-black text-[#1d4ed8] tracking-widest">STEP {s.step}</div>
                <h3 className="font-bold text-[#0b1e4d] text-sm mt-1">{s.title}</h3>
                <p className="text-xs text-[#334e7b] mt-1.5 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Important Dates & Timelines */}
        <section id="dates" className="bg-white rounded-2xl border border-[#bfdbfe] p-7 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1d4ed8] mb-2">
            <Calendar className="w-4 h-4" /> Important Dates &amp; Deadlines (2026–27)
          </div>
          <h2 className="text-2xl font-extrabold text-[#0b1e4d] mb-4">Admission Windows by Category</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-xl bg-[#f8fbff] border border-[#bfdbfe] p-5">
              <h3 className="font-bold text-[#0b1e4d]">Engineering (B.Tech / M.Tech)</h3>
              <ul className="mt-3 space-y-2 text-xs text-[#334e7b]">
                <li>• JEE Main Session 1 &amp; 2: Jan – Apr</li>
                <li>• State &amp; Private Entrance Tests: Apr – Jun</li>
                <li>• JoSAA / State Counselling: Jun – Jul</li>
                <li>• Spot &amp; Direct Merit Rounds: Jul – Aug</li>
              </ul>
            </div>
            <div className="rounded-xl bg-[#f8fbff] border border-[#bfdbfe] p-5">
              <h3 className="font-bold text-[#0b1e4d]">Management (MBA / PGDM)</h3>
              <ul className="mt-3 space-y-2 text-xs text-[#334e7b]">
                <li>• CAT / XAT / SNAP / NMAT: Nov – Jan</li>
                <li>• B-School Shortlist &amp; WAT/PI: Feb – Apr</li>
                <li>• Final Merit &amp; Offer Acceptance: Apr – May</li>
                <li>• Batch Commencement: Jun – Jul</li>
              </ul>
            </div>
            <div className="rounded-xl bg-[#f8fbff] border border-[#bfdbfe] p-5">
              <h3 className="font-bold text-[#0b1e4d]">Residential Boarding Schools</h3>
              <ul className="mt-3 space-y-2 text-xs text-[#334e7b]">
                <li>• Registration Opens: Sep – Dec</li>
                <li>• Campus Visits &amp; Entrance Assessments: Nov – Feb</li>
                <li>• Parent-Principal Interaction: Jan – Mar</li>
                <li>• Academic Session Begins: Apr / Jul</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Document Checklist & Scholarships */}
        <section id="scholarships" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#bfdbfe] p-6 shadow-sm">
            <FileCheck2 className="w-6 h-6 text-[#1d4ed8] mb-3" />
            <h2 className="text-lg font-bold text-[#0b1e4d]">Required Document Checklist</h2>
            <ul className="mt-3 space-y-2 text-xs text-[#334e7b] leading-relaxed">
              <li>• Marksheets (Class 10, Class 12 / Graduation / Previous 2 Years Report Cards)</li>
              <li>• Entrance Exam Scorecards (JEE, GATE, CAT, XAT, CMAT, MAT)</li>
              <li>• Transfer Certificate (TC), Migration &amp; Character Certificate</li>
              <li>• Identity Proof (Aadhaar / Passport) &amp; Passport-size Photographs</li>
            </ul>
          </div>
          <div className="bg-white rounded-2xl border border-[#bfdbfe] p-6 shadow-sm">
            <Award className="w-6 h-6 text-[#0d9488] mb-3" />
            <h2 className="text-lg font-bold text-[#0b1e4d]">Scholarships &amp; Fee Waivers</h2>
            <ul className="mt-3 space-y-2 text-xs text-[#334e7b] leading-relaxed">
              <li>• Merit-Cum-Means Scholarships for top entrance rankers &amp; board toppers</li>
              <li>• Partner Institution Tuition Waivers &amp; Early-Bird Fee Concessions</li>
              <li>• Sports, Cultural &amp; Defence Personnel Quota Scholarships</li>
              <li>• Education Loan &amp; Zero-Cost EMI Guidance via Partner Banks</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/scholarships" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d4ed8] hover:underline">
                Browse Scholarships Directory <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/counselling" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d9488] hover:underline">
                Talk to an Admissions Counsellor <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Dynamic Guides from Super Admin About Us & Guides CRUD */}
        {guides.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
              <Sparkles className="w-4 h-4" /> Official Admission Guides
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {guides.map((g) => (
                <article key={g.id} className="bg-white rounded-2xl border border-[#bfdbfe] p-6 shadow-sm space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1d4ed8]">
                    <BookOpen className="w-3.5 h-3.5" /> Guide
                  </div>
                  <h3 className="text-lg font-bold text-[#0b1e4d]">{g.title}</h3>
                  {g.summary && <p className="text-sm text-[#334e7b] leading-relaxed">{g.summary}</p>}
                  {g.body && (
                    <div className="text-xs text-[#475569] leading-relaxed whitespace-pre-line pt-2 border-t border-slate-100">
                      {g.body}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicPageShell>
  );
}
