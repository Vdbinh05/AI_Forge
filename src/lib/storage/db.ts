import Dexie, { liveQuery, type Subscription, type Table } from 'dexie';
import {
  SCHEMA_VERSION,
  type AssessmentResult,
  type CodingAttempt,
  type CurriculumVersion,
  type EnglishReadingSummaryEntry,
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
import { applyReadingProgress, getVietnamStudyDayKey } from '@/lib/assessments/mastery';
import {
  DATA_ANALYST_CAREER_ID,
  DEFAULT_AI_CAREER_ID,
  applyCoherentProfileUpdate,
  resolveActiveLearningPath,
  type UserProfilePatch,
} from '@/lib/scheduling/planner';

export interface CompletedProjectRecord {
  id: string;
  completedAt: string;
  notesVi: string;
}

export const MIN_AUTOSAVE_DEBOUNCE_MS = 800;

export class AIForgeDatabase extends Dexie {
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

  constructor(
    databaseName = 'AIForgeV2DB',
    options?: { indexedDB?: IDBFactory; IDBKeyRange?: typeof IDBKeyRange },
  ) {
    super(databaseName, options);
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

export function isQuotaExceededError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { name?: unknown; message?: unknown; inner?: { name?: unknown } };
  const name = typeof errObj.name === 'string' ? errObj.name : '';
  const innerName = typeof errObj.inner?.name === 'string' ? errObj.inner.name : '';
  const msg = typeof errObj.message === 'string' ? errObj.message : '';
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    innerName === 'QuotaExceededError' ||
    innerName === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    /quota.*exceeded|insufficient.*storage/i.test(msg)
  );
}

export function formatStorageQuotaErrorVi(context = 'lưu dữ liệu học tập'): string {
  return `Bộ nhớ trình duyệt (IndexedDB) đã đầy khi ${context}. Hãy xuất bản sao lưu JSON tại Cài đặt, giải phóng dung lượng ổ đĩa/trình duyệt rồi thử lại.`;
}

export function createDefaultUserProfile(): UserProfile {
  return {
    id: 'learner-primary',
    displayName: 'Học viên AI Forge',
    weeklyBudgetMinutes: 420,
    activeCareerTargetId: DEFAULT_AI_CAREER_ID,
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

// Memoized seed barrier + concurrent call coalescer (ISS-07-001 / ISS-16-003)
let cachedCurriculumVersion: CurriculumVersion | null = null;
let seedBarrierPromise: Promise<CurriculumVersion> | null = null;
let inflightEnsurePromise: Promise<{
  profile: UserProfile;
  curriculumVersion: CurriculumVersion;
}> | null = null;

export function invalidateStorageInitCache(): void {
  cachedCurriculumVersion = null;
  seedBarrierPromise = null;
  inflightEnsurePromise = null;
}

async function seedStorageInsideTransaction(targetDb: AIForgeDatabase = db): Promise<{
  profile: UserProfile;
  curriculumVersion: CurriculumVersion;
}> {
  const [existingProfile, existingVersion, skillCount] = await Promise.all([
    targetDb.userProfile.get('learner-primary'),
    targetDb.curriculumVersion.get('active-curriculum'),
    targetDb.skillEvidence.count(),
  ]);

  const profile = existingProfile ?? createDefaultUserProfile();
  if (!existingProfile) {
    await targetDb.userProfile.put(profile);
  }

  const curriculumVersion = existingVersion ?? createDefaultCurriculumVersion();
  if (!existingVersion) {
    await targetDb.curriculumVersion.put(curriculumVersion);
  }

  if (skillCount === 0 && SKILLS.length > 0) {
    const now = new Date().toISOString();
    await targetDb.skillEvidence.bulkPut(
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

  cachedCurriculumVersion = curriculumVersion;
  return { profile, curriculumVersion };
}

export async function ensureInitializedStorage(
  rawTargetDb: AIForgeDatabase = db,
): Promise<{
  profile: UserProfile;
  curriculumVersion: CurriculumVersion;
}> {
  const targetDb = rawTargetDb instanceof AIForgeDatabase ? rawTargetDb : db;
  // Inside an active Dexie transaction (e.g. resetAllProgress), execute directly within the transaction
  if (Dexie.currentTransaction) {
    return seedStorageInsideTransaction(targetDb);
  }

  if (targetDb !== db) {
    return targetDb.transaction(
      'rw',
      [targetDb.userProfile, targetDb.curriculumVersion, targetDb.skillEvidence],
      () => seedStorageInsideTransaction(targetDb),
    );
  }

  // Coalesce concurrent component mount calls in the same tick into 1 shared Promise
  if (inflightEnsurePromise) {
    return inflightEnsurePromise;
  }

  inflightEnsurePromise = (async () => {
    if (!seedBarrierPromise) {
      let firstBootResult: { profile: UserProfile; curriculumVersion: CurriculumVersion } | null =
        null;
      seedBarrierPromise = db
        .transaction('rw', [db.userProfile, db.curriculumVersion, db.skillEvidence], async () => {
          firstBootResult = await seedStorageInsideTransaction(db);
          return firstBootResult.curriculumVersion;
        })
        .catch((err) => {
          seedBarrierPromise = null;
          cachedCurriculumVersion = null;
          throw err;
        });

      const cv = await seedBarrierPromise;
      if (firstBootResult) {
        return firstBootResult;
      }
      const freshProfile = await db.userProfile.get('learner-primary');
      return {
        profile: freshProfile ?? createDefaultUserProfile(),
        curriculumVersion: cv,
      };
    }

    const cv = cachedCurriculumVersion ?? (await seedBarrierPromise);
    const freshProfile = await db.userProfile.get('learner-primary');
    if (!freshProfile) {
      // Defensive recovery if external devtools manually deleted the userProfile row
      seedBarrierPromise = null;
      return db.transaction(
        'rw',
        [db.userProfile, db.curriculumVersion, db.skillEvidence],
        () => seedStorageInsideTransaction(db),
      );
    }
    return { profile: freshProfile, curriculumVersion: cv };
  })().finally(() => {
    inflightEnsurePromise = null;
  });

  return inflightEnsurePromise;
}

export interface CoherentUserProfilePatch extends UserProfilePatch {
  previousAiCareerTargetId?: string;
}

function profilesAreSemanticallyEqual(a: UserProfile, b: UserProfile): boolean {
  const normalize = (p: UserProfile) => {
    const clone: Record<string, unknown> = { ...p };
    delete clone.updatedAt;
    return JSON.stringify(clone);
  };
  return normalize(a) === normalize(b);
}

/**
 * Multi-tab safe, dirty-checked partial UserProfile updater (ISS-03-001 & ISS-03-002):
 * - Reads the latest committed `userProfile` inside an exclusive `'rw'` transaction (never clobbering
 *   another tab's `learningPath` when saving only `{ themePreference: 'dark' }`).
 * - Preserves `previousAiCareerTargetId` across `AI_ENGINEER -> DATA_ANALYST -> AI_ENGINEER` round-trips.
 * - Performs `0` IndexedDB writes when the effective profile fields are unchanged.
 */
export async function updateUserProfile(
  patch: CoherentUserProfilePatch,
  targetDb: AIForgeDatabase = db,
): Promise<UserProfile> {
  return targetDb.transaction('rw', targetDb.userProfile, async () => {
    const existing = await targetDb.userProfile.get('learner-primary');
    const current = existing ?? createDefaultUserProfile();
    const nowIso = new Date().toISOString();

    const beforeEffectivePath = resolveActiveLearningPath(current);
    const currentIsAiCareer =
      Boolean(current.activeCareerTargetId) &&
      current.activeCareerTargetId !== DATA_ANALYST_CAREER_ID;

    // Remember the learner's chosen AI career target (e.g. career-nvidia-tao-research) before switching to DA
    const rememberedAiCareer =
      patch.previousAiCareerTargetId ??
      (patch.activeCareerTargetId && patch.activeCareerTargetId !== DATA_ANALYST_CAREER_ID
        ? patch.activeCareerTargetId
        : currentIsAiCareer
          ? current.activeCareerTargetId
          : current.previousAiCareerTargetId);

    // If switching back from DATA_ANALYST -> AI_ENGINEER without an explicit new AI career target,
    // restore the remembered AI career target instead of hard-resetting to career-fpt-ai-intern!
    const effectivePatch: UserProfilePatch = { ...patch };
    if (
      beforeEffectivePath === 'DATA_ANALYST' &&
      patch.learningPath === 'AI_ENGINEER' &&
      (patch.activeCareerTargetId === undefined ||
        patch.activeCareerTargetId === DATA_ANALYST_CAREER_ID) &&
      rememberedAiCareer
    ) {
      effectivePatch.activeCareerTargetId = rememberedAiCareer;
    }

    const updated = applyCoherentProfileUpdate(current, effectivePatch, nowIso);
    const pathOrCareerMutated =
      updated.activeCareerTargetId !== current.activeCareerTargetId ||
      updated.learningPath !== current.learningPath ||
      patch.previousAiCareerTargetId !== undefined;

    if (pathOrCareerMutated && rememberedAiCareer) {
      updated.previousAiCareerTargetId = rememberedAiCareer;
    } else if (current.previousAiCareerTargetId !== undefined) {
      updated.previousAiCareerTargetId = current.previousAiCareerTargetId;
    }
    if (current.englishReadingSummaries !== undefined) {
      updated.englishReadingSummaries = current.englishReadingSummaries;
    }

    if (existing && profilesAreSemanticallyEqual(existing, updated)) {
      return existing;
    }

    if (!existing) {
      await targetDb.userProfile.put(updated);
    } else {
      await targetDb.userProfile.where('id').equals('learner-primary').modify((row) => {
        row.displayName = updated.displayName;
        row.weeklyBudgetMinutes = updated.weeklyBudgetMinutes;
        row.activeCareerTargetId = updated.activeCareerTargetId;
        if (updated.previousAiCareerTargetId !== undefined) {
          row.previousAiCareerTargetId = updated.previousAiCareerTargetId;
        }
        if (updated.learningPath !== undefined) {
          row.learningPath = updated.learningPath;
        } else {
          delete row.learningPath;
        }
        if (updated.mathMicroCheckAnswers !== undefined) {
          row.mathMicroCheckAnswers = updated.mathMicroCheckAnswers;
        }
        if (updated.includeOptionalExtensions !== undefined) {
          row.includeOptionalExtensions = updated.includeOptionalExtensions;
        } else {
          delete row.includeOptionalExtensions;
        }
        row.themePreference = updated.themePreference;
        row.onboardingCompleted = updated.onboardingCompleted;
        row.diagnosticResult = updated.diagnosticResult;
        row.updatedAt = updated.updatedAt;
      });
    }
    return updated;
  });
}

/**
 * Multi-tab safe per-reading summary persistence for `/english` (ISS-02-007).
 * Skips DB write (`0` writes) when the text for `readingId` has not changed.
 */
export async function saveEnglishReadingSummary(
  readingId: string,
  text: string,
  targetDb: AIForgeDatabase = db,
): Promise<EnglishReadingSummaryEntry | undefined> {
  return targetDb.transaction('rw', targetDb.userProfile, async () => {
    const existing = await targetDb.userProfile.get('learner-primary');
    const current = existing ?? createDefaultUserProfile();
    const prevEntry = current.englishReadingSummaries?.[readingId];
    if ((prevEntry?.text ?? '') === text) {
      return prevEntry;
    }
    const nowIso = new Date().toISOString();
    const nextSummaries: Record<string, EnglishReadingSummaryEntry> = {
      ...(current.englishReadingSummaries ?? {}),
    };
    let resultEntry: EnglishReadingSummaryEntry | undefined;
    if (text.length === 0) {
      delete nextSummaries[readingId];
    } else {
      resultEntry = { text, updatedAt: nowIso };
      nextSummaries[readingId] = resultEntry;
    }

    if (!existing) {
      await targetDb.userProfile.put({
        ...current,
        ...(Object.keys(nextSummaries).length > 0
          ? { englishReadingSummaries: nextSummaries }
          : {}),
        updatedAt: nowIso,
      });
    } else {
      await targetDb.userProfile.where('id').equals('learner-primary').modify((row) => {
        if (Object.keys(nextSummaries).length > 0) {
          row.englishReadingSummaries = nextSummaries;
        } else {
          delete row.englishReadingSummaries;
        }
        row.updatedAt = nowIso;
      });
    }
    return resultEntry;
  });
}

export async function recordExerciseHintReveal(
  exerciseId: string,
  lessonId: string,
  level: number,
  usedSolutionReveal: boolean,
  targetDb: AIForgeDatabase = db,
): Promise<ExerciseInteractionState> {
  return targetDb.transaction('rw', targetDb.exerciseStates, async () => {
    const existing = await targetDb.exerciseStates.get(exerciseId);
    const nextMaxLevel = Math.min(6, Math.max(existing?.maxHintLevelRevealed ?? 0, level));
    const nextReveal = Boolean(existing?.usedSolutionReveal || usedSolutionReveal || level >= 6);
    if (
      existing &&
      existing.maxHintLevelRevealed === nextMaxLevel &&
      existing.usedSolutionReveal === nextReveal
    ) {
      return existing;
    }
    const now = new Date().toISOString();
    const next: ExerciseInteractionState = {
      exerciseId,
      lessonId,
      maxHintLevelRevealed: nextMaxLevel,
      usedSolutionReveal: nextReveal,
      wrongChoiceAttempts: existing?.wrongChoiceAttempts ?? 0,
      ...(existing?.draftCode !== undefined ? { draftCode: existing.draftCode } : {}),
      updatedAt: now,
    };
    await targetDb.exerciseStates.put(next);
    return next;
  });
}

export async function recordExerciseChoiceWrongAttempt(
  exerciseId: string,
  lessonId: string,
  targetDb: AIForgeDatabase = db,
): Promise<ExerciseInteractionState> {
  return targetDb.transaction('rw', targetDb.exerciseStates, async () => {
    const existing = await targetDb.exerciseStates.get(exerciseId);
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
    await targetDb.exerciseStates.put(next);
    return next;
  });
}

/**
 * Transactional, dirty-checked `draftCode` persistence (ISS-01-003, ISS-03-004, ISS-16-002).
 * Never overwrites `maxHintLevelRevealed`, `usedSolutionReveal`, or `wrongChoiceAttempts`.
 * Performs `0` IndexedDB writes if `draftCode` matches what is already stored.
 */
export async function saveExerciseDraftCode(
  exerciseId: string,
  lessonId: string,
  draftCode: string | undefined,
  targetDb: AIForgeDatabase = db,
): Promise<ExerciseInteractionState | undefined> {
  return targetDb.transaction('rw', targetDb.exerciseStates, async () => {
    const existing = await targetDb.exerciseStates.get(exerciseId);
    if ((existing?.draftCode ?? undefined) === draftCode) {
      return existing;
    }

    const now = new Date().toISOString();
    if (draftCode === undefined) {
      if (!existing) return undefined;
      const hasOtherState =
        existing.maxHintLevelRevealed > 0 ||
        existing.usedSolutionReveal ||
        existing.wrongChoiceAttempts > 0;
      if (!hasOtherState) {
        await targetDb.exerciseStates.delete(exerciseId);
        return undefined;
      }
      const cleared: ExerciseInteractionState = {
        exerciseId,
        lessonId: existing.lessonId || lessonId,
        maxHintLevelRevealed: existing.maxHintLevelRevealed,
        usedSolutionReveal: existing.usedSolutionReveal,
        wrongChoiceAttempts: existing.wrongChoiceAttempts,
        updatedAt: now,
      };
      await targetDb.exerciseStates.put(cleared);
      return cleared;
    }

    const next: ExerciseInteractionState = {
      exerciseId,
      lessonId: existing?.lessonId || lessonId,
      maxHintLevelRevealed: existing?.maxHintLevelRevealed ?? 0,
      usedSolutionReveal: existing?.usedSolutionReveal ?? false,
      wrongChoiceAttempts: existing?.wrongChoiceAttempts ?? 0,
      draftCode,
      updatedAt: now,
    };
    await targetDb.exerciseStates.put(next);
    return next;
  });
}

export interface ExerciseEditorHydration {
  hydratedCode: string;
  source: 'draft' | 'passing_attempt' | 'latest_attempt' | 'starter';
  interactionState: ExerciseInteractionState | null;
  priorAttemptsCount: number;
  hasPassedAttempt: boolean;
}

export async function readExerciseHydrationState(
  exerciseId: string,
  starterCode: string,
  targetDb: AIForgeDatabase = db,
): Promise<ExerciseEditorHydration> {
  const [state, attempts] = await targetDb.transaction(
    'r',
    [targetDb.exerciseStates, targetDb.codingAttempts],
    () =>
      Promise.all([
        targetDb.exerciseStates.get(exerciseId),
        targetDb.codingAttempts.where('exerciseId').equals(exerciseId).toArray(),
      ]),
  );

  let latestAttempt: CodingAttempt | undefined;
  let latestPassingAttempt: CodingAttempt | undefined;
  for (const att of attempts) {
    if (!latestAttempt || att.createdAt > latestAttempt.createdAt) {
      latestAttempt = att;
    }
    if (att.passed && (!latestPassingAttempt || att.createdAt > latestPassingAttempt.createdAt)) {
      latestPassingAttempt = att;
    }
  }

  const stateMs = state?.updatedAt ? Date.parse(state.updatedAt) : -1;
  const latestAttemptMs = latestAttempt?.createdAt ? Date.parse(latestAttempt.createdAt) : -1;

  if (state?.draftCode !== undefined && (!latestAttempt || stateMs >= latestAttemptMs)) {
    return {
      hydratedCode: state.draftCode,
      source: 'draft',
      interactionState: state,
      priorAttemptsCount: attempts.length,
      hasPassedAttempt: Boolean(latestPassingAttempt),
    };
  }
  if (latestPassingAttempt) {
    return {
      hydratedCode: latestPassingAttempt.code,
      source: 'passing_attempt',
      interactionState: state ?? null,
      priorAttemptsCount: attempts.length,
      hasPassedAttempt: true,
    };
  }
  if (latestAttempt) {
    return {
      hydratedCode: latestAttempt.code,
      source: 'latest_attempt',
      interactionState: state ?? null,
      priorAttemptsCount: attempts.length,
      hasPassedAttempt: false,
    };
  }
  return {
    hydratedCode: starterCode,
    source: 'starter',
    interactionState: state ?? null,
    priorAttemptsCount: 0,
    hasPassedAttempt: false,
  };
}

export interface DebouncedDraftSaverController {
  markHydratedValue(hydratedValue: string): void;
  schedule(nextValue: string): void;
  flushNow(): Promise<boolean>;
  cancelPending(): void;
  dispose(): Promise<boolean>;
  isDirty(): boolean;
}

/**
 * Reusable anti-write-storm autosave controller (`01_LIMITS.md` & `ISS-16-002`):
 * - Enforces `debounceMs >= 800`
 * - Strict dirty-check (`0` writes when idle or when content equals `lastSavedValue`)
 * - Single flush on `visibilitychange -> hidden`, `pagehide`, or `dispose()` (cancelling pending timer)
 */
export function createDebouncedDraftSaver(options: {
  initialSavedValue: string;
  debounceMs?: number;
  persist: (value: string) => Promise<unknown>;
  eventTarget?: {
    addEventListener?: (type: string, listener: () => void) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
    visibilityState?: string;
  } | null;
}): DebouncedDraftSaverController {
  const effectiveDebounceMs = Math.max(
    MIN_AUTOSAVE_DEBOUNCE_MS,
    options.debounceMs ?? MIN_AUTOSAVE_DEBOUNCE_MS,
  );
  let lastSavedValue = options.initialSavedValue;
  let currentValue = options.initialSavedValue;
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const clearTimer = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  const flushNow = async (): Promise<boolean> => {
    clearTimer();
    if (currentValue === lastSavedValue) {
      return false;
    }
    const snapshotToSave = currentValue;
    lastSavedValue = snapshotToSave;
    try {
      await options.persist(snapshotToSave);
      return true;
    } catch (err) {
      // Revert watermark on failure (e.g. QuotaExceededError) so retry remains dirty
      if (lastSavedValue === snapshotToSave) {
        lastSavedValue = '';
      }
      throw err;
    }
  };

  const target =
    options.eventTarget !== undefined
      ? options.eventTarget
      : typeof document !== 'undefined'
        ? document
        : null;
  const winTarget = typeof window !== 'undefined' ? window : null;

  const onVisibilityChange = () => {
    if (target && target.visibilityState === 'hidden') {
      void flushNow().catch(() => undefined);
    }
  };
  const onPageHide = () => {
    void flushNow().catch(() => undefined);
  };

  target?.addEventListener?.('visibilitychange', onVisibilityChange);
  winTarget?.addEventListener?.('pagehide', onPageHide);

  return {
    markHydratedValue(hydratedValue: string) {
      clearTimer();
      lastSavedValue = hydratedValue;
      currentValue = hydratedValue;
    },
    schedule(nextValue: string) {
      if (disposed) return;
      currentValue = nextValue;
      clearTimer();
      if (currentValue === lastSavedValue) {
        return;
      }
      timerId = setTimeout(() => {
        timerId = null;
        void flushNow().catch(() => undefined);
      }, effectiveDebounceMs);
    },
    flushNow,
    cancelPending() {
      clearTimer();
    },
    isDirty() {
      return currentValue !== lastSavedValue;
    },
    async dispose() {
      if (disposed) return false;
      disposed = true;
      target?.removeEventListener?.('visibilitychange', onVisibilityChange);
      winTarget?.removeEventListener?.('pagehide', onPageHide);
      return flushNow();
    },
  };
}

export type SaveLessonNoteResult =
  | { status: 'unchanged'; record: LessonProgress | undefined }
  | { status: 'saved'; record: LessonProgress }
  | {
      status: 'conflict';
      remoteNoteMarkdown: string;
      remoteUpdatedAt: string;
      record: LessonProgress;
    };

/**
 * Multi-tab safe transactional lesson note updater (ISS-03-001 & ISS-03-004).
 * Protects against Tab 2 overwriting a newer note saved in Tab 1 unless `forceOverwrite: true`.
 */
export async function saveLessonNote(
  lessonId: string,
  noteMarkdown: string,
  options?: { expectedBaseUpdatedAt?: string; forceOverwrite?: boolean },
  targetDb: AIForgeDatabase = db,
): Promise<SaveLessonNoteResult> {
  return targetDb.transaction('rw', targetDb.lessonProgress, async () => {
    const existing = await targetDb.lessonProgress.get(lessonId);
    if ((existing?.noteMarkdown ?? '') === noteMarkdown) {
      return { status: 'unchanged', record: existing };
    }

    if (
      !options?.forceOverwrite &&
      options?.expectedBaseUpdatedAt &&
      existing &&
      Date.parse(existing.updatedAt) > Date.parse(options.expectedBaseUpdatedAt) &&
      existing.noteMarkdown !== noteMarkdown
    ) {
      return {
        status: 'conflict',
        remoteNoteMarkdown: existing.noteMarkdown,
        remoteUpdatedAt: existing.updatedAt,
        record: existing,
      };
    }

    const now = new Date().toISOString();
    const base = existing ?? applyReadingProgress(undefined, lessonId, false);
    const next: LessonProgress = {
      ...base,
      noteMarkdown,
      updatedAt: now,
    };
    await targetDb.lessonProgress.put(next);
    return { status: 'saved', record: next };
  });
}

export async function toggleProjectMilestone(
  projectId: string,
  milestoneId: string,
  completed: boolean,
  targetDb: AIForgeDatabase = db,
): Promise<ProjectMilestoneProgress> {
  const recId = `${projectId}::${milestoneId}`;
  return targetDb.transaction('rw', targetDb.projectMilestones, async () => {
    const existing = await targetDb.projectMilestones.get(recId);
    if (existing && existing.completed === completed) {
      return existing;
    }
    const record: ProjectMilestoneProgress = {
      id: recId,
      projectId,
      milestoneId,
      completed,
      completedAt: new Date().toISOString(),
    };
    await targetDb.projectMilestones.put(record);
    return record;
  });
}

export async function recordProjectReferenceReveal(
  projectId: string,
  targetDb: AIForgeDatabase = db,
): Promise<ProjectReferenceReveal> {
  return targetDb.transaction('rw', targetDb.projectReveals, async () => {
    const existing = await targetDb.projectReveals.get(projectId);
    if (existing?.unlocked) return existing;
    const next: ProjectReferenceReveal = {
      projectId,
      unlocked: true,
      unlockedAt: new Date().toISOString(),
    };
    await targetDb.projectReveals.put(next);
    return next;
  });
}

/**
 * Coalesced per-(Vietnam-day, activityRefId) study session logger (ISS-03-010).
 * Records meaningful completion events without write storms (`0` writes if unchanged for today).
 */
export async function recordStudySessionActivity(
  params: {
    activityRefId: string;
    minutesSpent: number;
    weekNumber?: number;
    completedAt?: string;
  },
  targetDb: AIForgeDatabase = db,
): Promise<StudySession> {
  const completedAt = params.completedAt ?? new Date().toISOString();
  const dayKey = getVietnamStudyDayKey(completedAt);
  const baseRefId = params.activityRefId.split('__part')[0] ?? params.activityRefId;
  const id = `sess-${dayKey}-${baseRefId}`;
  const clampedMinutes = Math.max(1, Math.min(420, Math.round(params.minutesSpent || 15)));
  const safeWeek = Math.max(1, Math.round(params.weekNumber ?? 1));

  return targetDb.transaction('rw', targetDb.studySessions, async () => {
    const existing = await targetDb.studySessions.get(id);
    if (existing && existing.minutesSpent >= clampedMinutes) {
      return existing;
    }
    const next: StudySession = {
      id,
      weekNumber: safeWeek,
      activityRefId: baseRefId,
      minutesSpent: clampedMinutes,
      completedAt,
    };
    await targetDb.studySessions.put(next);
    return next;
  });
}

export interface ReturningHiatusInfo {
  latestActivityAt: string | null;
  daysSinceLastActivity: number | null;
  isReturningAfterHiatus: boolean;
}

export function computeReturningHiatusInfo(
  timestamps: ReadonlyArray<string | null | undefined>,
  now: Date = new Date(),
  hiatusThresholdDays = 7,
): ReturningHiatusInfo {
  let maxMs = -1;
  let latestIso: string | null = null;
  for (const ts of timestamps) {
    if (!ts) continue;
    const parsed = Date.parse(ts);
    if (Number.isFinite(parsed) && parsed > maxMs) {
      maxMs = parsed;
      latestIso = ts;
    }
  }
  if (maxMs < 0 || !latestIso) {
    return { latestActivityAt: null, daysSinceLastActivity: null, isReturningAfterHiatus: false };
  }
  const diffDays = Math.max(0, Math.floor((now.getTime() - maxMs) / 86_400_000));
  return {
    latestActivityAt: latestIso,
    daysSinceLastActivity: diffDays,
    isReturningAfterHiatus: diffDays >= hiatusThresholdDays,
  };
}

/**
 * Visibility-aware `liveQuery` wrapper (`01_LIMITS.md` line 15 & `ISS-16-003`):
 * Pauses background re-queries while `document.visibilityState === 'hidden'` and performs
 * a single clean resync upon returning to `'visible'`.
 */
export function subscribeLiveQueryWhenVisible<T>(
  querier: () => T | Promise<T>,
  observer: { next: (value: T) => void; error?: (err: unknown) => void },
  docTarget?: {
    visibilityState?: string;
    addEventListener?: (type: string, fn: () => void) => void;
    removeEventListener?: (type: string, fn: () => void) => void;
  } | null,
): Subscription {
  const doc =
    docTarget !== undefined ? docTarget : typeof document !== 'undefined' ? document : null;
  let innerSub: Subscription | null = null;
  let closed = false;

  const startInner = () => {
    if (closed || innerSub) return;
    innerSub = liveQuery(querier).subscribe({
      next: (val) => {
        if (!closed) observer.next(val);
      },
      error: (err) => {
        if (!closed) observer.error?.(err);
      },
    });
  };

  const stopInner = () => {
    if (innerSub) {
      innerSub.unsubscribe();
      innerSub = null;
    }
  };

  const onVisChange = () => {
    if (closed) return;
    if (doc?.visibilityState === 'hidden') {
      stopInner();
    } else {
      startInner();
    }
  };

  if (!doc || doc.visibilityState !== 'hidden') {
    startInner();
  }
  doc?.addEventListener?.('visibilitychange', onVisChange);

  return {
    get closed() {
      return closed;
    },
    unsubscribe() {
      if (closed) return;
      closed = true;
      doc?.removeEventListener?.('visibilitychange', onVisChange);
      stopInner();
    },
  };
}

export async function resetAllProgress(rawTargetDb: AIForgeDatabase = db): Promise<void> {
  const targetDb = rawTargetDb instanceof AIForgeDatabase ? rawTargetDb : db;
  invalidateStorageInitCache();
  await targetDb.transaction(
    'rw',
    [
      targetDb.userProfile,
      targetDb.lessonProgress,
      targetDb.codingAttempts,
      targetDb.assessmentResults,
      targetDb.skillEvidence,
      targetDb.studySessions,
      targetDb.reviewSchedules,
      targetDb.completedProjects,
      targetDb.projectMilestones,
      targetDb.exerciseStates,
      targetDb.projectReveals,
      targetDb.curriculumVersion,
    ],
    async () => {
      await Promise.all([
        targetDb.userProfile.clear(),
        targetDb.lessonProgress.clear(),
        targetDb.codingAttempts.clear(),
        targetDb.assessmentResults.clear(),
        targetDb.skillEvidence.clear(),
        targetDb.studySessions.clear(),
        targetDb.reviewSchedules.clear(),
        targetDb.completedProjects.clear(),
        targetDb.projectMilestones.clear(),
        targetDb.exerciseStates.clear(),
        targetDb.projectReveals.clear(),
        targetDb.curriculumVersion.clear(),
      ]);
      await seedStorageInsideTransaction(targetDb);
    },
  );
}
