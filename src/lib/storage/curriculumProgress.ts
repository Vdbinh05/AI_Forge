import Dexie from 'dexie';
import { deriveLessonProgress, resolveCurriculumProgress } from '@/lib/curriculum/prerequisites';
import { db } from '@/lib/storage/db';

export const curriculumProgressTables = [
  db.userProfile,
  db.lessonProgress,
  db.codingAttempts,
  db.assessmentResults,
  db.projectMilestones,
  db.completedProjects,
  db.exerciseStates,
];

export async function readCurriculumProgress() {
  async function read() {
    const [
      profile,
      lessonProgress,
      codingAttempts,
      assessmentResults,
      projectMilestones,
      projects,
      exerciseStates,
    ] = await Promise.all([
      db.userProfile.get('learner-primary'),
      db.lessonProgress.toArray(),
      db.codingAttempts.toArray(),
      db.assessmentResults.toArray(),
      db.projectMilestones.toArray(),
      db.completedProjects.toArray(),
      db.exerciseStates.toArray(),
    ]);
    const completedProjectIds = projects.map((project) => project.id);
    const evidence = resolveCurriculumProgress({
      lessonProgress,
      codingAttempts,
      assessmentResults,
      projectMilestones,
      completedProjectIds,
      exerciseStates,
      diagnosticResult: profile?.diagnosticResult ?? null,
    });
    return {
      ...evidence,
      profile: profile ?? null,
      lessonProgress,
      assessmentResults,
      completedProjectIds,
      exerciseStates,
      officialLessonProgress: deriveLessonProgress(lessonProgress, evidence),
    };
  }

  return Dexie.currentTransaction ? read() : db.transaction('r', curriculumProgressTables, read);
}
