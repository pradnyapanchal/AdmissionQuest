import { PublicPageShell } from '@/components/PublicPageShell';

export default function AdmissionsProcessPage() {
  return (
    <PublicPageShell
      title="Admission Process"
      subtitle="Apply to multiple Engineering, Management, or Boarding institutions with one unified profile."
      badge="How It Works"
    >
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {[
          { step: '01', title: 'Discover & Shortlist', desc: 'Filter institutions by stream, board, city, fees, and placement outcomes.' },
          { step: '02', title: 'Compare Side-by-Side', desc: 'Evaluate up to 3 campuses together and consult an AdmissionQuest advisor.' },
          { step: '03', title: 'Common Application', desc: 'Add institutions to your basket and submit one clean application form.' },
          { step: '04', title: 'Track Offers', desc: 'Receive interview schedules, offer letters, and scholarship updates in your portal.' },
        ].map((s) => (
          <div key={s.step} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="text-xs font-extrabold text-cyan-600 uppercase tracking-widest">Step {s.step}</div>
            <h3 className="text-lg font-bold text-slate-900 mt-1">{s.title}</h3>
            <p className="text-sm text-slate-600 mt-2">{s.desc}</p>
          </div>
        ))}
      </div>
    </PublicPageShell>
  );
}
