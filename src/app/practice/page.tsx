import { loadAllExercises } from '@/lib/content/serverContent';
import { PracticeHubClient, type ExerciseSummaryItem } from '@/components/PracticeHubClient';

export const dynamic = 'force-dynamic';

export default function PracticeHubPage() {
  const summaries: ExerciseSummaryItem[] = loadAllExercises().map((ex) => ({
    id: ex.id,
    lessonId: ex.lessonId,
    level: ex.level,
    modality: ex.modality,
    titleVi: ex.titleVi,
    estMinutes: ex.estMinutes,
  }));

  return <PracticeHubClient exercises={summaries} />;
}
