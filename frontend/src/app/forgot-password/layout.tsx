import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Forgot Password | PG to KG',
  description:
    'Forgot your password? Retrieve it by entering your Email ID used at the time of Registration.',
  keywords: 'forgot password, reset password, change password',
  robots: { index: false, follow: true },
  alternates: { canonical: `${SITE_URL}/forgot-password` },
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
