import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { Briefcase, CheckCircle2 } from 'lucide-react';

export default function CareersPage() {
  return (
    <PublicPageShell
      title="Careers at AdmissionQuest"
      subtitle="Join our mission to make Engineering, Management, and Boarding School discovery transparent for families across India."
      badge="We're Hiring"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { title: 'Senior Academic Counsellor (Engineering & MBA)', loc: 'Bengaluru / Remote', type: 'Full-Time' },
          { title: 'Boarding School Admissions Advisor', loc: 'Dehradun / Delhi NCR', type: 'Full-Time' },
          { title: 'Full-Stack Engineer (Next.js & Django)', loc: 'Remote', type: 'Full-Time' },
          { title: 'SEO & Higher-Ed Content Strategist', loc: 'Remote', type: 'Full-Time' },
        ].map((role) => (
          <div key={role.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-2">
                <Briefcase className="w-4 h-4" /> {role.type} · {role.loc}
              </div>
              <h3 className="text-lg font-bold text-slate-900">{role.title}</h3>
              <p className="text-sm text-slate-600 mt-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Competitive pay, flexible work, and high ownership.
              </p>
            </div>
            <div className="mt-5">
              <Link href="/register" className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-blue-700">
                Apply via Portal
              </Link>
            </div>
          </div>
        ))}
      </div>
    </PublicPageShell>
  );
}
