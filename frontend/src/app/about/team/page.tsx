import { PublicPageShell } from '@/components/PublicPageShell';

export default function AboutTeamPage() {
  return (
    <PublicPageShell
      title="Our Team"
      subtitle="Academic advisors, data analysts, and admissions specialists helping families make confident decisions."
      badge="Leadership & Advisors"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { name: 'Engineering Admissions Desk', role: 'B.Tech / M.Tech / NIT & IIIT Counselling', desc: 'Specialists in JoSAA, CSAB, state CETs, and private university scholarships.' },
          { name: 'Management B-School Desk', role: 'MBA / PGDM Advisory', desc: 'Guides candidates across CAT, XAT, SNAP, NMAT, and GD-PI preparation.' },
          { name: 'Residential Boarding Desk', role: 'CBSE / ICSE / IB Boarding Schools', desc: 'Helps parents compare pastoral care, hostel ratios, and entrance timelines.' },
        ].map((m) => (
          <div key={m.name} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="text-xs font-semibold text-blue-600 uppercase tracking-wider">{m.role}</div>
            <h3 className="text-lg font-bold text-slate-900 mt-1">{m.name}</h3>
            <p className="text-sm text-slate-600 mt-2">{m.desc}</p>
          </div>
        ))}
      </div>
    </PublicPageShell>
  );
}
