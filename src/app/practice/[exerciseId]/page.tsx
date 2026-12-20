import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen } from 'lucide-react';
import {
  loadExerciseByIdServer,
  loadExercisesForLessonServer,
} from '@/lib/content/serverContent';
import { getLessonNode } from '@/lib/content/curriculum';
import { ExerciseCard } from '@/components/ExerciseCard';
import { RemedialDrillClient } from '@/components/RemedialDrillClient';
import {
  DIAGNOSTIC_REINFORCEMENT_DRILLS,
  findMathRemedialByDrillId,
} from '@/components/remedialDrillData';
import { normalizeRouteActivityId } from '@/components/adaptiveScheduleUi';

export const dynamic = 'force-dynamic';

export default async function PracticeExerciseDetailPage({
  params,
}: {
  params: Promise<{ exerciseId: string }>;
}) {
  const { exerciseId } = await params;
  const direct = exerciseId.split('__part')[0] ?? exerciseId;
  const directExercise = loadExerciseByIdServer(direct);
  const baseId = directExercise ? direct : normalizeRouteActivityId(exerciseId);
  const mathDrill = findMathRemedialByDrillId(baseId);
  const reinforcementDrill = DIAGNOSTIC_REINFORCEMENT_DRILLS[baseId];

  if (mathDrill || reinforcementDrill) {
    const anchoredExercises = reinforcementDrill
      ? loadExercisesForLessonServer(reinforcementDrill.anchoredLessonId)
      : [];
    return <RemedialDrillClient drillId={baseId} anchoredExercises={anchoredExercises} />;
  }

  const exercise = directExercise ?? loadExerciseByIdServer(baseId);

  if (!exercise) {
    notFound();
  }

  const siblingExercises = loadExercisesForLessonServer(exercise.lessonId);
  const siblingIds = siblingExercises.map((ex) => ex.id);
  const parentLesson = getLessonNode(exercise.lessonId);

  return (
    <div className="space-y-3">
      <nav
        aria-label="Điều hướng bài tập"
        className="flex flex-wrap items-center justify-between gap-2 pb-1 text-xs"
      >
        <Link
          href="/practice"
          className="inline-flex items-center gap-1 font-medium no-underline hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <ArrowLeft size={13} strokeWidth={1.5} aria-hidden="true" />
          <span>Kho luyện tập L1–L5</span>
        </Link>
        <Link
          href={`/learn/${exercise.lessonId}`}
          className="inline-flex items-center gap-1 font-medium no-underline hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <BookOpen size={13} strokeWidth={1.5} aria-hidden="true" />
          <span>
            Lý thuyết: {parentLesson ? parentLesson.titleVi : exercise.lessonId} →
          </span>
        </Link>
      </nav>

      <ExerciseCard exercise={exercise} lessonExerciseIds={siblingIds} standalone />
    </div>
  );
}
