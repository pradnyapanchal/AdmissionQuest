import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { Calendar, CheckCircle, Award, ArrowRight } from 'lucide-react';

export default function AdmissionsPage() {
  return (
    <PublicPageShell
      title="Admissions Guide 2026–27"
      subtitle="Everything you need for Engineering, Management, and Boarding School admissions: timelines, common applications, and scholarships."
      badge="Admissions Hub"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/admissions/dates" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg hover:border-[#7db4ff] transition-colors">
          <Calendar className="w-7 h-7 text-[#7db4ff] mb-3" />
          <h3 className="font-bold text-white">Important Dates &amp; Deadlines</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">Track application windows, counselling rounds, and campus interview dates.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#7db4ff]">View Calendar <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/admissions/process" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg hover:border-[#7db4ff] transition-colors">
          <CheckCircle className="w-7 h-7 text-cyan-300 mb-3" />
          <h3 className="font-bold text-white">Step-by-Step Process</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">From shortlisting and Common Application submission to offer acceptance.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#7db4ff]">See Steps <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/admissions/scholarships" className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg hover:border-[#7db4ff] transition-colors">
          <Award className="w-7 h-7 text-teal-300 mb-3" />
          <h3 className="font-bold text-white">Scholarships &amp; Fee Waivers</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">Explore merit-based, need-based, and partner institution scholarships.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#7db4ff]">Explore Aid <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
      </div>
    </PublicPageShell>
  );
}
