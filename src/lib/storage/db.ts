import Dexie, { type Table } from 'dexie';
import {
  SCHEMA_VERSION,
  type AssessmentResult,
  type CodingAttempt,
  type CurriculumVersion,
  type LessonProgress,
  type ProjectMilestoneProgress,
  type ReviewSchedule,
  type SkillEvidence,
  type StudySession,
  type UserProfile,
} from '@/types/domain';
import { COURSE_SPEC, SKILLS } from '@/lib/content/curriculum';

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
        db.curriculumVersion.clear(),
      ]);
      await ensureInitializedStorage();
    },
  );
}
