import { PublicPageShell } from '@/components/PublicPageShell';

export default function ScholarshipsPage() {
  return (
    <PublicPageShell
      title="Scholarships & Financial Aid"
      subtitle="Merit scholarships, tuition waivers, and financial aid programs across partner institutions."
      badge="Scholarships"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { title: 'Engineering Merit Scholarships', desc: 'Up to 100% tuition waivers based on JEE Main/Advanced rank and Class 12 PCM scores.' },
          { title: 'Management B-School Fellowships', desc: 'Merit-cum-means waivers for high CAT/XAT/GMAT percentiles and academic excellence.' },
          { title: 'Boarding School Bursaries', desc: 'Academic, sports, and arts scholarships offered by leading residential campuses.' },
        ].map((sc) => (
          <div key={sc.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">{sc.title}</h3>
            <p className="text-sm text-slate-600 mt-2">{sc.desc}</p>
          </div>
        ))}
      </div>
    </PublicPageShell>
  );
}
