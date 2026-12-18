import {
  loadAllGlossaryServer,
  loadAuthoredLessonById,
  loadExercisesForLessonServer,
} from '@/lib/content/serverContent';
import { LessonDetailClient } from '@/components/LessonDetailClient';
import { RemedialDrillClient } from '@/components/RemedialDrillClient';
import {
  DIAGNOSTIC_REINFORCEMENT_DRILLS,
  findMathRemedialByDrillId,
} from '@/components/remedialDrillData';

export const dynamic = 'force-dynamic';

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const baseId = lessonId.split('__part')[0] ?? lessonId;
  const mathDrill = findMathRemedialByDrillId(baseId);
  const reinforcementDrill = DIAGNOSTIC_REINFORCEMENT_DRILLS[baseId];

  if (mathDrill || reinforcementDrill) {
    const anchoredExercises = reinforcementDrill
      ? loadExercisesForLessonServer(reinforcementDrill.anchoredLessonId)
      : [];
    return <RemedialDrillClient drillId={baseId} anchoredExercises={anchoredExercises} />;
  }

  const lesson = loadAuthoredLessonById(baseId);
  const exercises = loadExercisesForLessonServer(baseId);
  const allGlossary = loadAllGlossaryServer();
  const glossaryMatches = lesson
    ? allGlossary.filter((g) => lesson.vocabularyKeys.includes(g.id))
    : [];

  return (
    <LessonDetailClient
      lessonId={baseId}
      lesson={lesson}
      exercises={exercises}
      glossaryMatches={glossaryMatches}
    />
  );
}
