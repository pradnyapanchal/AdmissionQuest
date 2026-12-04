import { PublicPageShell } from '@/components/PublicPageShell';

export default function VerificationPage() {
  return (
    <PublicPageShell
      title="Institution Verification Process"
      subtitle="How AdmissionQuest keeps fees, cutoffs, and campus data accurate."
      badge="Trust & Safety"
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-4 text-slate-700 text-sm leading-relaxed">
        <p>Every institution onboarding request and every subsequent data modification submitted by an Institution Owner (excluding private portal appearance preferences) passes through our central Super Admin verification queue.</p>
        <p>Registrations are validated with Brevo Email OTP verification and official domain/institution checks before an Owner Portal account is activated.</p>
      </div>
    </PublicPageShell>
  );
}
