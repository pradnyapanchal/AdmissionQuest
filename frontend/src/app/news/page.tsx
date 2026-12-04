import { EditorialHubClient } from '@/components/EditorialHubClient';

export default function NewsPage() {
  return (
    <EditorialHubClient
      title="Admissions News & Alerts"
      subtitle="Latest updates on counselling rounds, seat matrices, fee revisions, and application deadlines."
      badge="Live Updates"
      contentType="news"
    />
  );
}
