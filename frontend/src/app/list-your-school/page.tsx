import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { Building2, ShieldCheck, BarChart3, Users, ArrowRight } from 'lucide-react';

export default function ListYourSchoolPage() {
  return (
    <PublicPageShell
      title="For Institutions — Partner With AdmissionQuest"
      subtitle="Dedicated Institution Owner Portal for Engineering Colleges, Management B-Schools, and Residential Boarding Schools."
      badge="Institution Owners Only"
      hideStudentAuth
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg">
          <ShieldCheck className="w-8 h-8 text-[#7db4ff] mb-3" />
          <h3 className="font-bold text-white">Verified Institution Badge</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">All profile edits and campus updates undergo Super Admin verification so families trust every detail.</p>
        </div>
        <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg">
          <BarChart3 className="w-8 h-8 text-cyan-300 mb-3" />
          <h3 className="font-bold text-white">Leads &amp; Applications CRM</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">Manage counselling leads, interview slots, admission offers, and enquiries from your Owner Dashboard.</p>
        </div>
        <div className="bg-[#08193d] rounded-2xl border border-blue-400/25 p-6 shadow-lg">
          <Users className="w-8 h-8 text-teal-300 mb-3" />
          <h3 className="font-bold text-white">Role-Based Staff Teams</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">Invite admissions officers with granular permissions and permission-request controls.</p>
        </div>
      </div>

      <div className="bg-gradient-to-r from-[#0a2359] to-[#1d4ed8] text-white rounded-2xl border border-blue-300/30 p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-6 h-6 text-cyan-300" /> Institution Owner Access
          </h2>
          <p className="text-slate-200 text-sm mt-2">
            Only Institution Owner Registration &amp; Login is available here. Register with Brevo Email OTP verification or sign in to your Owner Portal.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/institution/register" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-cyan-50">
            Owner Registration <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/owner/login" className="px-5 py-3 rounded-xl border border-white/40 text-white font-semibold text-sm hover:bg-white/10">
            Owner Login
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
