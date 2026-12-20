import { notFound } from 'next/navigation';
import {
  loadAllGlossaryServer,
  loadAuthoredLessonById,
  loadExercisesForLessonServer,
} from '@/lib/content/serverContent';
import { GRAPH_LESSONS, getLessonNode } from '@/lib/content/curriculum';
import { LessonDetailClient } from '@/components/LessonDetailClient';
import { RemedialDrillClient } from '@/components/RemedialDrillClient';
import {
  DIAGNOSTIC_REINFORCEMENT_DRILLS,
  findMathRemedialByDrillId,
} from '@/components/remedialDrillData';
import { normalizeRouteActivityId } from '@/components/adaptiveScheduleUi';

export const dynamic = 'force-dynamic';

const CANONICAL_LESSON_IDS = new Set([
  ...GRAPH_LESSONS.map((l) => l.id),
  ...Object.keys(DIAGNOSTIC_REINFORCEMENT_DRILLS),
  'drill-math-linalg',
  'drill-math-calculus-grad',
  'drill-math-prob-stats-metrics',
]);

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const baseId = normalizeRouteActivityId(lessonId, CANONICAL_LESSON_IDS);
  const mathDrill = findMathRemedialByDrillId(baseId);
  const reinforcementDrill = DIAGNOSTIC_REINFORCEMENT_DRILLS[baseId];

  if (mathDrill || reinforcementDrill) {
    const anchoredExercises = reinforcementDrill
      ? loadExercisesForLessonServer(reinforcementDrill.anchoredLessonId)
      : [];
    return <RemedialDrillClient drillId={baseId} anchoredExercises={anchoredExercises} />;
  }

  const lesson = loadAuthoredLessonById(baseId);
  const graphNode = getLessonNode(baseId);
  if (!lesson && !graphNode) {
    notFound();
  }

  const exercises = loadExercisesForLessonServer(baseId);
  const allGlossary = loadAllGlossaryServer();
  const glossaryMatches = lesson
    ? allGlossary.filter((g) => lesson.vocabularyKeys.includes(g.id))
    : [];

  return (
    <LessonDetailClient
      key={baseId}
      lessonId={baseId}
      lesson={lesson}
      exercises={exercises}
      glossaryMatches={glossaryMatches}
    />
  );
}
