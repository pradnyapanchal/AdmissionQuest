import { PublicPageShell } from '@/components/PublicPageShell';

export default function PrivacyPage() {
  return (
    <PublicPageShell title="Privacy Policy" subtitle="How AdmissionQuest protects student, parent, and institution data." badge="Legal">
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>AdmissionQuest collects only the information necessary to process admissions enquiries, common applications, OTP verification, and partner onboarding.</p>
        <p>We never sell student or parent contact details to unauthorized third parties. All authentication tokens and OTPs are securely hashed and time-limited.</p>
      </div>
    </PublicPageShell>
  );
}
