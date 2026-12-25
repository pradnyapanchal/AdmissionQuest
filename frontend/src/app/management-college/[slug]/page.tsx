import type { Metadata } from 'next';
import { generateCollegeStreamMetadata, renderCollegeStreamPage } from '@/components/CollegeStreamPage';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return generateCollegeStreamMetadata(slug, 'management');
}

export default async function ManagementCollegeProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return renderCollegeStreamPage(slug, 'management');
}
