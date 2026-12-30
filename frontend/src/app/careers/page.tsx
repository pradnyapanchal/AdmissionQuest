import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { API_ORIGIN } from '@/lib/seo';
import { Briefcase, CheckCircle2 } from 'lucide-react';

export const revalidate = 60;

const DEFAULT_ROLES = [
  { title: 'Senior Academic Counsellor (Engineering & MBA)', loc: 'Bengaluru / Remote', type: 'Full-Time', slug: '' },
  { title: 'Boarding School Admissions Advisor', loc: 'Dehradun / Delhi NCR', type: 'Full-Time', slug: '' },
  { title: 'Full-Stack Engineer (Next.js & Django)', loc: 'Remote', type: 'Full-Time', slug: '' },
  { title: 'SEO & Higher-Ed Content Strategist', loc: 'Remote', type: 'Full-Time', slug: '' },
];

export default async function CareersPage() {
  let roles = DEFAULT_ROLES;
  try {
    const res = await fetch(`${API_ORIGIN}/api/sections/editorial-content/?kind=career`, { next: { revalidate: 60 } });
    if (res.ok) {
      const data = await res.json();
      const rows = Array.isArray(data) ? data : data?.results || [];
      if (rows.length > 0) {
        roles = rows.map((r: any) => ({
          title: r.title,
          loc: r.category || 'India / Remote',
          type: 'Open Role',
          slug: r.slug || '',
          summary: r.summary || '',
        }));
      }
    }
  } catch {
    // Fall back to default roles when API is unreachable
  }

  return (
    <PublicPageShell
      title="Careers at AdmissionQuest"
      subtitle="Join our mission to make Engineering, Management, and Boarding School discovery transparent for families across India."
      badge="We're Hiring"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {roles.map((role: any) => (
          <div key={role.slug || role.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-2">
                <Briefcase className="w-4 h-4" /> {role.type} · {role.loc}
              </div>
              <h3 className="text-lg font-bold text-slate-900">{role.title}</h3>
              <p className="text-sm text-slate-600 mt-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{role.summary || 'Competitive pay, flexible work, and high ownership.'}</span>
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/register" className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-blue-700">
                Apply via Portal
              </Link>
              {role.slug && (
                <Link href={`/blogs/${encodeURIComponent(role.slug)}`} className="inline-block px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50">
                  Role Details
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </PublicPageShell>
  );
}
