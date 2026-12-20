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
  db.reviewSchedules,
  db.studySessions,
  db.projectReveals,
];

export async function readCurriculumProgress() {
  async function read() {
    const txStores = Dexie.currentTransaction?.storeNames;
    const canReadStudySessions = !txStores || txStores.includes('studySessions');
    const canReadProjectReveals = !txStores || txStores.includes('projectReveals');

    const [
      profile,
      lessonProgress,
      codingAttempts,
      assessmentResults,
      projectMilestones,
      projects,
      exerciseStates,
      reviewSchedules,
      studySessions,
      projectReveals,
    ] = await Promise.all([
      db.userProfile.get('learner-primary'),
      db.lessonProgress.toArray(),
      db.codingAttempts.toArray(),
      db.assessmentResults.toArray(),
      db.projectMilestones.toArray(),
      db.completedProjects.toArray(),
      db.exerciseStates.toArray(),
      db.reviewSchedules.toArray(),
      canReadStudySessions ? db.studySessions.toArray() : Promise.resolve([]),
      canReadProjectReveals ? db.projectReveals.toArray() : Promise.resolve([]),
    ]);
    const completedProjectIds = projects.map((project) => project.id);
    const referenceRevealedProjectIds = new Set(projectReveals.map((r) => r.projectId));
    const evidence = resolveCurriculumProgress({
      lessonProgress,
      codingAttempts,
      assessmentResults,
      projectMilestones,
      completedProjectIds,
      exerciseStates,
      reviewSchedules,
      referenceRevealedProjectIds,
      diagnosticResult: profile?.diagnosticResult ?? null,
    });
    return {
      ...evidence,
      profile: profile ?? null,
      lessonProgress,
      assessmentResults,
      completedProjectIds,
      exerciseStates,
      reviewSchedules,
      studySessions,
      projectReveals,
      referenceRevealedProjectIds,
      officialLessonProgress: deriveLessonProgress(lessonProgress, evidence),
    };
  }

  return Dexie.currentTransaction ? read() : db.transaction('r', curriculumProgressTables, read);
}
