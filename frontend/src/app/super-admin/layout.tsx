import React from 'react';
import '@/styles/super-admin.css';

export const metadata = {
  title: 'Super Admin | AdmissionQuest',
  robots: { index: false, follow: false },
};

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="sa-shell min-h-screen bg-[#f4f7fb] text-slate-900 antialiased">{children}</div>;
}
