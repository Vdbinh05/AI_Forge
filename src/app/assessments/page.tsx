import { loadAllAssessmentsServer } from '@/lib/content/serverContent';
import {
  AssessmentsHubClient,
  type AuthoredAssessmentSummary,
} from '@/components/AssessmentsHubClient';

export const dynamic = 'force-dynamic';

export default function AssessmentsHubPage() {
  const all = loadAllAssessmentsServer();
  const authoredMeta: Record<string, AuthoredAssessmentSummary> = {};
  for (const a of all) {
    authoredMeta[a.id] = {
      id: a.id,
      questionCount: a.questions.length,
      examModeDefault: a.examModeDefault,
    };
  }
  return <AssessmentsHubClient authoredMeta={authoredMeta} />;
}
