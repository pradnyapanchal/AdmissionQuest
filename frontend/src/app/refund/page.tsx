import { PublicPageShell } from '@/components/PublicPageShell';

export default function RefundPage() {
  return (
    <PublicPageShell title="Refund & Cancellation Policy" subtitle="Clear guidelines on application fees and institution subscription billing." badge="Legal">
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>Application processing fees and partner subscription payments are governed by the terms shown at checkout. For billing assistance or invoice disputes, raise an Enquiry Ticket from your portal.</p>
      </div>
    </PublicPageShell>
  );
}
