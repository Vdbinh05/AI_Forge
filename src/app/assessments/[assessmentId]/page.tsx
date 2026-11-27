import {
  loadAllExercises,
  loadAssessmentByIdServer,
} from '@/lib/content/serverContent';
import { AssessmentRunnerClient } from '@/components/AssessmentRunnerClient';

export const dynamic = 'force-dynamic';

export default async function AssessmentRunnerPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const { assessmentId } = await params;
  const spec = loadAssessmentByIdServer(assessmentId);
  const allExercises = loadAllExercises();

  const exerciseIdsBySkill: Record<string, string[]> = {};
  const exerciseIdsByLesson: Record<string, string[]> = {};
  for (const ex of allExercises) {
    const lList = exerciseIdsByLesson[ex.lessonId] ?? [];
    lList.push(ex.id);
    exerciseIdsByLesson[ex.lessonId] = lList;

    for (const sk of ex.skillIds) {
      const sList = exerciseIdsBySkill[sk] ?? [];
      sList.push(ex.id);
      exerciseIdsBySkill[sk] = sList;
    }
  }

  return (
    <AssessmentRunnerClient
      assessmentId={assessmentId}
      spec={spec}
      exerciseIdsBySkill={exerciseIdsBySkill}
      exerciseIdsByLesson={exerciseIdsByLesson}
    />
  );
}
