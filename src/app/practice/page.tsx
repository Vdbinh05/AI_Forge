import {
  loadAllExercises,
  loadExercisesForLessonServer,
} from '@/lib/content/serverContent';
import { PracticeHubClient, type ExerciseSummaryItem } from '@/components/PracticeHubClient';
import {
  DIAGNOSTIC_REINFORCEMENT_DRILLS,
  findMathRemedialByDrillId,
} from '@/components/remedialDrillData';

export const dynamic = 'force-dynamic';

export default async function PracticeHubPage({
  searchParams,
}: {
  searchParams: Promise<{ drill?: string }>;
}) {
  const resolvedParams = await searchParams;
  const rawDrill = resolvedParams?.drill?.split('__part')[0];
  const validDrillId =
    rawDrill && (findMathRemedialByDrillId(rawDrill) || DIAGNOSTIC_REINFORCEMENT_DRILLS[rawDrill])
      ? rawDrill
      : null;
  const anchoredDrillExercises =
    validDrillId && DIAGNOSTIC_REINFORCEMENT_DRILLS[validDrillId]
      ? loadExercisesForLessonServer(
          DIAGNOSTIC_REINFORCEMENT_DRILLS[validDrillId].anchoredLessonId,
        )
      : [];

  const summaries: ExerciseSummaryItem[] = loadAllExercises().map((ex) => ({
    id: ex.id,
    lessonId: ex.lessonId,
    level: ex.level,
    modality: ex.modality,
    titleVi: ex.titleVi,
    estMinutes: ex.estMinutes,
  }));

  return (
    <PracticeHubClient
      exercises={summaries}
      initialDrillId={validDrillId}
      initialDrillExercises={anchoredDrillExercises}
    />
  );
}
