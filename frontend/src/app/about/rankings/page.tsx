import { PublicPageShell } from '@/components/PublicPageShell';

export default function RankingsMethodologyPage() {
  return (
    <PublicPageShell
      title="Ranking Methodology"
      subtitle="Transparent, data-backed ranking formulas for Engineering, Management, and Boarding institutions."
      badge="About Rankings"
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-5 text-slate-700 text-sm leading-relaxed">
        <p>AdmissionQuest evaluates institutions using a configurable weighted model combining verified student/parent ratings, annual fee affordability, placement outcomes, and campus infrastructure.</p>
        <ul className="list-disc pl-6 space-y-2">
          <li><strong>Weighted Score Mode:</strong> Balances Rating Weight and Fee Affordability Weight for fair ROI comparison.</li>
          <li><strong>Rating Descending Mode:</strong> Prioritizes verified academic and hostel satisfaction scores.</li>
          <li><strong>Fee Ascending Mode:</strong> Highlights high-value, budget-friendly Engineering, MBA, and Boarding options.</li>
        </ul>
      </div>
    </PublicPageShell>
  );
}
