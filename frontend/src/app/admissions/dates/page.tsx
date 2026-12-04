import { PublicPageShell } from '@/components/PublicPageShell';

export default function AdmissionsDatesPage() {
  return (
    <PublicPageShell
      title="Admissions Calendar & Deadlines"
      subtitle="Key cycles for Engineering, Management, and Boarding School admissions."
      badge="Timeline"
    >
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-6 py-3.5 font-semibold">Category</th>
              <th className="px-6 py-3.5 font-semibold">Window</th>
              <th className="px-6 py-3.5 font-semibold">Key Milestone</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="px-6 py-4 font-semibold text-slate-900">Engineering (B.Tech / M.Tech)</td>
              <td className="px-6 py-4 text-slate-600">Jan – July</td>
              <td className="px-6 py-4 text-slate-600">JEE / State CET counselling &amp; institute seat allotment</td>
            </tr>
            <tr>
              <td className="px-6 py-4 font-semibold text-slate-900">Management (MBA / PGDM)</td>
              <td className="px-6 py-4 text-slate-600">Oct – April</td>
              <td className="px-6 py-4 text-slate-600">CAT/XAT shortlists, GD-PI rounds &amp; final offers</td>
            </tr>
            <tr>
              <td className="px-6 py-4 font-semibold text-slate-900">Boarding Schools (Class 4–12)</td>
              <td className="px-6 py-4 text-slate-600">Sept – March</td>
              <td className="px-6 py-4 text-slate-600">Campus interaction, assessment &amp; hostel seat confirmation</td>
            </tr>
          </tbody>
        </table>
      </div>
    </PublicPageShell>
  );
}
