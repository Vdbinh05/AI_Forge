import { listAuthoredLessonIds } from '@/lib/content/serverContent';
import { LearnCatalogClient } from '@/components/LearnCatalogClient';

export const dynamic = 'force-dynamic';

export default function LearnCatalogPage() {
  const authoredIds = listAuthoredLessonIds();
  return <LearnCatalogClient authoredIds={authoredIds} />;
}
