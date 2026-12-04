import { PublicPageShell } from '@/components/PublicPageShell';

export default function TermsPage() {
  return (
    <PublicPageShell title="Terms & Conditions" subtitle="Platform usage guidelines for students, parents, and partner institutions." badge="Legal">
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>By accessing AdmissionQuest, you agree to provide accurate academic and institutional information. Partner institution updates are subject to Super Admin verification before public display.</p>
      </div>
    </PublicPageShell>
  );
}
