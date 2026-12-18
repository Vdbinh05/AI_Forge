import Dexie, { type Table } from 'dexie';
import {
  SCHEMA_VERSION,
  type AssessmentResult,
  type CodingAttempt,
  type CurriculumVersion,
  type ExerciseInteractionState,
  type LessonProgress,
  type ProjectMilestoneProgress,
  type ProjectReferenceReveal,
  type ReviewSchedule,
  type SkillEvidence,
  type StudySession,
  type UserProfile,
} from '@/types/domain';
import { COURSE_SPEC, SKILLS } from '@/lib/content/curriculum';
import {
  applyCoherentProfileUpdate,
  type UserProfilePatch,
} from '@/lib/scheduling/planner';

export interface CompletedProjectRecord {
  id: string;
  completedAt: string;
  notesVi: string;
}

class AIForgeDatabase extends Dexie {
  userProfile!: Table<UserProfile, string>;
  lessonProgress!: Table<LessonProgress, string>;
  codingAttempts!: Table<CodingAttempt, string>;
  assessmentResults!: Table<AssessmentResult, string>;
  skillEvidence!: Table<SkillEvidence, string>;
  studySessions!: Table<StudySession, string>;
  reviewSchedules!: Table<ReviewSchedule, string>;
  completedProjects!: Table<CompletedProjectRecord, string>;
  projectMilestones!: Table<ProjectMilestoneProgress, string>;
  exerciseStates!: Table<ExerciseInteractionState, string>;
  projectReveals!: Table<ProjectReferenceReveal, string>;
  curriculumVersion!: Table<CurriculumVersion, string>;

  constructor() {
    super('AIForgeV2DB');
    this.version(1).stores({
      userProfile: 'id',
      lessonProgress: 'lessonId, masteryState, updatedAt',
      codingAttempts: 'id, exerciseId, lessonId, createdAt',
      assessmentResults: 'id, assessmentId, completedAt',
      skillEvidence: 'skillId, masteryState, updatedAt',
      studySessions: 'id, weekNumber, activityRefId, completedAt',
      reviewSchedules: 'id, itemId, itemType, dueAt',
      completedProjects: 'id',
      curriculumVersion: 'id',
    });
    this.version(2).stores({
      userProfile: 'id',
      lessonProgress: 'lessonId, masteryState, updatedAt',
      codingAttempts: 'id, exerciseId, lessonId, createdAt',
      assessmentResults: 'id, assessmentId, completedAt',
      skillEvidence: 'skillId, masteryState, updatedAt',
      studySessions: 'id, weekNumber, activityRefId, completedAt',
      reviewSchedules: 'id, itemId, itemType, dueAt',
      completedProjects: 'id',
      projectMilestones: 'id, projectId, milestoneId, completedAt',
      curriculumVersion: 'id',
    });
    this.version(3).stores({
      userProfile: 'id',
      lessonProgress: 'lessonId, masteryState, updatedAt',
      codingAttempts: 'id, exerciseId, lessonId, createdAt',
      assessmentResults: 'id, assessmentId, completedAt',
      skillEvidence: 'skillId, masteryState, updatedAt',
      studySessions: 'id, weekNumber, activityRefId, completedAt',
      reviewSchedules: 'id, itemId, itemType, dueAt',
      completedProjects: 'id',
      projectMilestones: 'id, projectId, milestoneId, completedAt',
      exerciseStates: 'exerciseId, lessonId, updatedAt',
      projectReveals: 'projectId, unlockedAt',
      curriculumVersion: 'id',
    });
  }
}

export const db = new AIForgeDatabase();

export function createDefaultUserProfile(): UserProfile {
  return {
    id: 'learner-primary',
    displayName: 'Sinh viên CNTT Năm 3 (C++ -> AI)',
    weeklyBudgetMinutes: 420,
    activeCareerTargetId: 'career-fpt-ai-intern',
    themePreference: 'system',
    onboardingCompleted: false,
    diagnosticResult: null,
    updatedAt: new Date().toISOString(),
  };
}

export function createDefaultCurriculumVersion(): CurriculumVersion {
  return {
    id: 'active-curriculum',
    curriculumVersion: COURSE_SPEC.version,
    graphSchemaVersion: 2,
    dbSchemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };
}

export async function updateUserProfile(patch: UserProfilePatch): Promise<UserProfile> {
  return db.transaction('rw', db.userProfile, async () => {
    const current = (await db.userProfile.get('learner-primary')) ?? createDefaultUserProfile();
    const updated = applyCoherentProfileUpdate(current, patch, new Date().toISOString());
    await db.userProfile.put(updated);
    return updated;
  });
}

export async function recordExerciseHintReveal(
  exerciseId: string,
  lessonId: string,
  level: number,
  usedSolutionReveal: boolean,
): Promise<ExerciseInteractionState> {
  const existing = await db.exerciseStates.get(exerciseId);
  const now = new Date().toISOString();
  const next: ExerciseInteractionState = {
    exerciseId,
    lessonId,
    maxHintLevelRevealed: Math.min(6, Math.max(existing?.maxHintLevelRevealed ?? 0, level)),
    usedSolutionReveal: Boolean(existing?.usedSolutionReveal || usedSolutionReveal || level >= 6),
    wrongChoiceAttempts: existing?.wrongChoiceAttempts ?? 0,
    ...(existing?.draftCode !== undefined ? { draftCode: existing.draftCode } : {}),
    updatedAt: now,
  };
  await db.exerciseStates.put(next);
  return next;
}

export async function recordExerciseChoiceWrongAttempt(
  exerciseId: string,
  lessonId: string,
): Promise<ExerciseInteractionState> {
  const existing = await db.exerciseStates.get(exerciseId);
  const now = new Date().toISOString();
  const next: ExerciseInteractionState = {
    exerciseId,
    lessonId,
    maxHintLevelRevealed: existing?.maxHintLevelRevealed ?? 0,
    usedSolutionReveal: existing?.usedSolutionReveal ?? false,
    wrongChoiceAttempts: (existing?.wrongChoiceAttempts ?? 0) + 1,
    ...(existing?.draftCode !== undefined ? { draftCode: existing.draftCode } : {}),
    updatedAt: now,
  };
  await db.exerciseStates.put(next);
  return next;
}

export async function recordProjectReferenceReveal(
  projectId: string,
): Promise<ProjectReferenceReveal> {
  const existing = await db.projectReveals.get(projectId);
  if (existing?.unlocked) return existing;
  const next: ProjectReferenceReveal = {
    projectId,
    unlocked: true,
    unlockedAt: new Date().toISOString(),
  };
  await db.projectReveals.put(next);
  return next;
}

export async function ensureInitializedStorage(): Promise<{
  profile: UserProfile;
  curriculumVersion: CurriculumVersion;
}> {
  const existingProfile = await db.userProfile.get('learner-primary');
  const existingVersion = await db.curriculumVersion.get('active-curriculum');

  const profile = existingProfile ?? createDefaultUserProfile();
  if (!existingProfile) {
    await db.userProfile.put(profile);
  }

  const curriculumVersion = existingVersion ?? createDefaultCurriculumVersion();
  if (!existingVersion) {
    await db.curriculumVersion.put(curriculumVersion);
  }

  const skillCount = await db.skillEvidence.count();
  if (skillCount === 0 && SKILLS.length > 0) {
    const now = new Date().toISOString();
    await db.skillEvidence.bulkPut(
      SKILLS.map((skill) => ({
        skillId: skill.id,
        masteryState: 'NOT_STARTED' as const,
        evidenceCount: 0,
        passedAssessmentIds: [],
        independentExerciseIds: [],
        completedProjectIds: [],
        updatedAt: now,
      })),
    );
  }

  return { profile, curriculumVersion };
}

export async function resetAllProgress(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.userProfile,
      db.lessonProgress,
      db.codingAttempts,
      db.assessmentResults,
      db.skillEvidence,
      db.studySessions,
      db.reviewSchedules,
      db.completedProjects,
      db.projectMilestones,
      db.exerciseStates,
      db.projectReveals,
      db.curriculumVersion,
    ],
    async () => {
      await Promise.all([
        db.userProfile.clear(),
        db.lessonProgress.clear(),
        db.codingAttempts.clear(),
        db.assessmentResults.clear(),
        db.skillEvidence.clear(),
        db.studySessions.clear(),
        db.reviewSchedules.clear(),
        db.completedProjects.clear(),
        db.projectMilestones.clear(),
        db.exerciseStates.clear(),
        db.projectReveals.clear(),
        db.curriculumVersion.clear(),
      ]);
      await ensureInitializedStorage();
    },
  );
}
