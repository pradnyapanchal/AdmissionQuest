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
        <Link href="/admissions/dates" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-blue-500 transition-colors">
          <Calendar className="w-7 h-7 text-blue-600 mb-3" />
          <h3 className="font-bold text-slate-900">Important Dates &amp; Deadlines</h3>
          <p className="text-sm text-slate-600 mt-1">Track application windows, counselling rounds, and campus interview dates.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">View Calendar <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/admissions/process" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-blue-500 transition-colors">
          <CheckCircle className="w-7 h-7 text-cyan-600 mb-3" />
          <h3 className="font-bold text-slate-900">Step-by-Step Process</h3>
          <p className="text-sm text-slate-600 mt-1">From shortlisting and Common Application submission to offer acceptance.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">See Steps <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
        <Link href="/admissions/scholarships" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-blue-500 transition-colors">
          <Award className="w-7 h-7 text-indigo-600 mb-3" />
          <h3 className="font-bold text-slate-900">Scholarships &amp; Fee Waivers</h3>
          <p className="text-sm text-slate-600 mt-1">Explore merit-based, need-based, and partner institution scholarships.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">Explore Aid <ArrowRight className="w-3.5 h-3.5" /></span>
        </Link>
      </div>
    </PublicPageShell>
  );
}
