import {
  loadAllGlossaryServer,
  loadAuthoredLessonById,
  loadExercisesForLessonServer,
} from '@/lib/content/serverContent';
import { LessonDetailClient } from '@/components/LessonDetailClient';

export const dynamic = 'force-dynamic';

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const lesson = loadAuthoredLessonById(lessonId);
  const exercises = loadExercisesForLessonServer(lessonId);
  const allGlossary = loadAllGlossaryServer();
  const glossaryMatches = lesson
    ? allGlossary.filter((g) => lesson.vocabularyKeys.includes(g.id))
    : [];

  return (
    <LessonDetailClient
      lessonId={lessonId}
      lesson={lesson}
      exercises={exercises}
      glossaryMatches={glossaryMatches}
    />
  );
}
