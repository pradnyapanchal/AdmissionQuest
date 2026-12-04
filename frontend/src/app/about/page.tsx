import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { ShieldCheck, Award, Users, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <PublicPageShell
      title="About AdmissionQuest"
      subtitle="India's trusted discovery and admissions platform exclusively built for Engineering Colleges, Management B-Schools, and Residential Boarding Schools."
      badge="Our Mission"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/about/rankings" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-blue-500 transition-colors">
          <Award className="w-7 h-7 text-blue-600 mb-3" />
          <h3 className="font-bold text-slate-900">Ranking Methodology</h3>
          <p className="text-sm text-slate-600 mt-1">How we score institutions across placements, fees, faculty ratio, and verified student reviews.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">Read More <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/about/verification" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-blue-500 transition-colors">
          <ShieldCheck className="w-7 h-7 text-cyan-600 mb-3" />
          <h3 className="font-bold text-slate-900">Verification &amp; Trust</h3>
          <p className="text-sm text-slate-600 mt-1">Every fee update, placement stat, and campus photo is reviewed before going live.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">Read More <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/about/team" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-blue-500 transition-colors">
          <Users className="w-7 h-7 text-indigo-600 mb-3" />
          <h3 className="font-bold text-slate-900">Counselling &amp; Editorial Team</h3>
          <p className="text-sm text-slate-600 mt-1">Meet the academic advisors, researchers, and engineers powering AdmissionQuest.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">Read More <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
      </div>
    </PublicPageShell>
  );
}
