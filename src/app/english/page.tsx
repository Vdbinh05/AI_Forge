import {
  loadAllGlossaryServer,
  loadEnglishReadingsServer,
} from '@/lib/content/serverContent';
import { EnglishHubClient } from '@/components/EnglishHubClient';

export const dynamic = 'force-dynamic';

export default function EnglishGlossaryPage() {
  const glossary = loadAllGlossaryServer();
  const readings = loadEnglishReadingsServer();
  return <EnglishHubClient glossary={glossary} readings={readings} />;
}
