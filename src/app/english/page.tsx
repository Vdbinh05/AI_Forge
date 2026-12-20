import {
  loadAllGlossaryServer,
  loadEnglishReadingsServer,
} from '@/lib/content/serverContent';
import { EnglishHubClient } from '@/components/EnglishHubClient';

export const dynamic = 'force-dynamic';

export default async function EnglishGlossaryPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string | string[] }>;
}) {
  const resolved = searchParams ? await searchParams : {};
  const initialQuery = typeof resolved.q === 'string' ? resolved.q : '';
  const glossary = loadAllGlossaryServer();
  const readings = loadEnglishReadingsServer();
  return (
    <EnglishHubClient
      key={initialQuery}
      glossary={glossary}
      readings={readings}
      initialQuery={initialQuery}
    />
  );
}
