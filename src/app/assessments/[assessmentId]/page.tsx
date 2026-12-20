import { notFound, redirect } from 'next/navigation';
import { GRAPH_ASSESSMENTS } from '@/lib/content/curriculum';
import { loadAssessmentByIdServer } from '@/lib/content/serverContent';
import { AssessmentRunnerClient } from '@/components/AssessmentRunnerClient';
import { normalizeRouteActivityId } from '@/components/adaptiveScheduleUi';

export const dynamic = 'force-dynamic';

const CANONICAL_ASSESSMENT_IDS = new Set(GRAPH_ASSESSMENTS.map((a) => a.id));

export default async function AssessmentRunnerPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const { assessmentId } = await params;
  const baseId = normalizeRouteActivityId(assessmentId, CANONICAL_ASSESSMENT_IDS);
  if (baseId === 'assess-diag-00') redirect('/onboarding');
  const spec = loadAssessmentByIdServer(baseId);
  if (!spec && !CANONICAL_ASSESSMENT_IDS.has(baseId)) {
    notFound();
  }
  return (
    <AssessmentRunnerClient
      key={baseId}
      assessmentId={baseId}
      spec={spec}
    />
  );
}
