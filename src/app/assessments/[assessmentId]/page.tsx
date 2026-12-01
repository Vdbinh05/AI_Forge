import { redirect } from 'next/navigation';
import { loadAssessmentByIdServer } from '@/lib/content/serverContent';
import { AssessmentRunnerClient } from '@/components/AssessmentRunnerClient';

export const dynamic = 'force-dynamic';

export default async function AssessmentRunnerPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const { assessmentId } = await params;
  if (assessmentId === 'assess-diag-00') redirect('/onboarding');
  return (
    <AssessmentRunnerClient
      key={assessmentId}
      assessmentId={assessmentId}
      spec={loadAssessmentByIdServer(assessmentId)}
    />
  );
}
