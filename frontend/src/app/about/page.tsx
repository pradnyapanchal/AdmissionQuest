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
        <Link href="/about/rankings" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg hover:border-[#7db4ff] transition-colors">
          <Award className="w-7 h-7 text-[#7db4ff] mb-3" />
          <h3 className="font-bold text-white">Ranking Methodology</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">How we score institutions across placements, fees, faculty ratio, and verified student reviews.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#7db4ff]">Read More <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/about/verification" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg hover:border-[#7db4ff] transition-colors">
          <ShieldCheck className="w-7 h-7 text-cyan-300 mb-3" />
          <h3 className="font-bold text-white">Verification &amp; Trust</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">Every fee update, placement stat, and campus photo is reviewed before going live.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#7db4ff]">Read More <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/about/team" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg hover:border-[#7db4ff] transition-colors">
          <Users className="w-7 h-7 text-teal-300 mb-3" />
          <h3 className="font-bold text-white">Counselling &amp; Editorial Team</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">Meet the academic advisors, researchers, and engineers powering AdmissionQuest.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#7db4ff]">Read More <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
      </div>
    </PublicPageShell>
  );
}
