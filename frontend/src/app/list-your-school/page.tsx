import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { Building2, ShieldCheck, BarChart3, Users, ArrowRight } from 'lucide-react';

export default function ListYourSchoolPage() {
  return (
    <PublicPageShell
      title="Partner With AdmissionQuest"
      subtitle="Showcase your Engineering College, Management B-School, or Residential Boarding School to high-intent students and parents."
      badge="For Institutions"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <ShieldCheck className="w-8 h-8 text-blue-600 mb-3" />
          <h3 className="font-bold text-slate-900">Verified Institution Badge</h3>
          <p className="text-sm text-slate-600 mt-1">All profile edits and campus data undergo Super Admin verification so parents trust every detail.</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <BarChart3 className="w-8 h-8 text-cyan-600 mb-3" />
          <h3 className="font-bold text-slate-900">Leads &amp; Applications CRM</h3>
          <p className="text-sm text-slate-600 mt-1">Manage counselling leads, interview slots, admission offers, and enquiries from one Owner Panel.</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <Users className="w-8 h-8 text-indigo-600 mb-3" />
          <h3 className="font-bold text-slate-900">Role-Based Staff Teams</h3>
          <p className="text-sm text-slate-600 mt-1">Invite admissions officers with granular permissions and permission-request controls.</p>
        </div>
      </div>

      <div className="bg-gradient-to-r from-[#0B1C3D] to-[#1D4ED8] text-white rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-6 h-6 text-cyan-300" /> Ready to Register Your Institution?
          </h2>
          <p className="text-slate-200 text-sm mt-1">
            Submit your registration with Email OTP verification and activate your Owner Portal.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/institution/register" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-cyan-50">
            Register Institution <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/owner/login" className="px-5 py-3 rounded-xl border border-white/30 text-white font-semibold text-sm hover:bg-white/10">
            Owner Login
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
