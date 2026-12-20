import {
  BackupExportBundleSchema,
  SCHEMA_VERSION,
  type AssessmentAnswerValue,
  type AssessmentResult,
  type BackupExportBundle,
  type SkillEvidence,
} from '@/types/domain';
import {
  AIForgeDatabase,
  createDefaultCurriculumVersion,
  createDefaultUserProfile,
  db,
  ensureInitializedStorage,
  formatStorageQuotaErrorVi,
  invalidateStorageInitCache,
  isQuotaExceededError,
} from '@/lib/storage/db';
import {
  deriveLessonProgress,
  deriveSkillEvidence,
  resolveCurriculumProgress,
} from '@/lib/curriculum/prerequisites';

export const MAX_BACKUP_BYTES = 10 * 1024 * 1024; // 10 MB
export const NEWER_LOCAL_PROGRESS_ERROR_CODE = 'NEWER_LOCAL_PROGRESS' as const;

export class NewerLocalProgressError extends Error {
  readonly code = NEWER_LOCAL_PROGRESS_ERROR_CODE;

  constructor(
    message = 'Tiến độ hiện tại trên máy mới hơn bản sao lưu đang nhập. Hãy tắt cờ bảo vệ hoặc xuất sao lưu hiện tại trước khi ghi đè.',
  ) {
    super(message);
    this.name = 'NewerLocalProgressError';
  }
}

export function isNewerLocalProgressError(error: unknown): error is NewerLocalProgressError {
  return (
    error instanceof NewerLocalProgressError ||
    Boolean(
      error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code?: unknown }).code === NEWER_LOCAL_PROGRESS_ERROR_CODE,
    )
  );
}

function getBackupTables(targetDb: AIForgeDatabase) {
  return [
    targetDb.userProfile,
    targetDb.curriculumVersion,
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
  ];
}

export interface ImportBackupOptions {
  /**
   * When true, refuses to overwrite an active database whose meaningful learner activity
   * across any table is strictly newer (by UTC epoch ms) than the backup bundle.
   * Defaults to false so explicit user restore actions remain deterministic.
   */
  protectNewerLocalProgress?: boolean;
}

export function sanitizeAssessmentAnswersForExport(
  rawAnswers: Record<string, unknown>,
): Record<string, AssessmentAnswerValue> {
  const clean: Record<string, AssessmentAnswerValue> = {};
  for (const [key, val] of Object.entries(rawAnswers ?? {})) {
    if (val === undefined) continue;
    if (val === null || typeof val === 'boolean' || typeof val === 'string') {
      clean[key] = val;
    } else if (typeof val === 'number') {
      clean[key] = Number.isFinite(val) ? val : null;
    } else if (Array.isArray(val)) {
      clean[key] = val
        .filter((item): item is number => typeof item === 'number' && Number.isFinite(item))
        .slice(0, 64);
    }
  }
  return clean;
}

function byKey<T>(items: T[], selector: (item: T) => string): T[] {
  return [...items].sort((a, b) => selector(a).localeCompare(selector(b)));
}

function parseMaxEpochMs(timestamps: ReadonlyArray<string | null | undefined>): number {
  let maxMs = -1;
  for (const ts of timestamps) {
    if (typeof ts !== 'string' || ts.length === 0) continue;
    const ms = Date.parse(ts);
    if (Number.isFinite(ms) && ms > maxMs) {
      maxMs = ms;
    }
  }
  return maxMs;
}

function arraysEqualSorted(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, idx) => v === sb[idx]);
}

function reconcileSkillEvidenceTimestamps(
  derivedList: SkillEvidence[],
  savedList: readonly SkillEvidence[],
  fallbackIso: string,
): SkillEvidence[] {
  const savedById = new Map(savedList.map((s) => [s.skillId, s]));
  return derivedList.map((derived) => {
    const saved = savedById.get(derived.skillId);
    if (
      saved &&
      saved.masteryState === derived.masteryState &&
      saved.evidenceCount === derived.evidenceCount &&
      arraysEqualSorted(saved.passedAssessmentIds, derived.passedAssessmentIds) &&
      arraysEqualSorted(saved.independentExerciseIds, derived.independentExerciseIds) &&
      arraysEqualSorted(saved.completedProjectIds, derived.completedProjectIds)
    ) {
      return { ...derived, updatedAt: saved.updatedAt };
    }
    return { ...derived, updatedAt: fallbackIso };
  });
}

export async function exportBackupBundle(
  rawTargetDb: AIForgeDatabase = db,
): Promise<BackupExportBundle> {
  const targetDb = rawTargetDb instanceof AIForgeDatabase ? rawTargetDb : db;
  await ensureInitializedStorage(targetDb);
  const tables = getBackupTables(targetDb);

  const [
    userProfile,
    curriculumVersion,
    lessonProgress,
    codingAttempts,
    assessmentResults,
    skillEvidence,
    studySessions,
    reviewSchedules,
    completedProjects,
    projectMilestones,
    exerciseStates,
    projectReveals,
  ] = await targetDb.transaction('r', tables, () =>
    Promise.all([
      targetDb.userProfile.get('learner-primary'),
      targetDb.curriculumVersion.get('active-curriculum'),
      targetDb.lessonProgress.toArray(),
      targetDb.codingAttempts.toArray(),
      targetDb.assessmentResults.toArray(),
      targetDb.skillEvidence.toArray(),
      targetDb.studySessions.toArray(),
      targetDb.reviewSchedules.toArray(),
      targetDb.completedProjects.toArray(),
      targetDb.projectMilestones.toArray(),
      targetDb.exerciseStates.toArray(),
      targetDb.projectReveals.toArray(),
    ]),
  );

  const sortedCompletedProjects = byKey(completedProjects, (p) => p.id);
  const sanitizedAssessments: AssessmentResult[] = byKey(assessmentResults, (r) => r.id).map(
    (res) => ({
      ...res,
      answers: sanitizeAssessmentAnswersForExport(res.answers as Record<string, unknown>),
    }),
  );

  const rawBundle: BackupExportBundle = {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    curriculumVersion: curriculumVersion ?? createDefaultCurriculumVersion(),
    userProfile: userProfile ?? createDefaultUserProfile(),
    lessonProgress: byKey(lessonProgress, (x) => x.lessonId),
    codingAttempts: byKey(codingAttempts, (x) => x.id),
    assessmentResults: sanitizedAssessments,
    skillEvidence: byKey(skillEvidence, (x) => x.skillId),
    studySessions: byKey(studySessions, (x) => x.id),
    reviewSchedules: byKey(reviewSchedules, (x) => x.id),
    completedProjectIds: sortedCompletedProjects.map((p) => p.id),
    completedProjects: sortedCompletedProjects.map((p) => ({
      id: p.id,
      completedAt: p.completedAt,
      notesVi: p.notesVi,
    })),
    projectMilestones: byKey(projectMilestones, (x) => x.id),
    exerciseStates: byKey(exerciseStates, (x) => x.exerciseId),
    projectReveals: byKey(projectReveals, (x) => x.projectId),
  };

  return BackupExportBundleSchema.parse(rawBundle);
}

export async function importBackupBundle(
  rawJsonText: string,
  options: ImportBackupOptions = {},
  rawTargetDb: AIForgeDatabase = db,
): Promise<BackupExportBundle> {
  const targetDb = rawTargetDb instanceof AIForgeDatabase ? rawTargetDb : db;
  const byteSize = new TextEncoder().encode(rawJsonText).length;
  if (byteSize > MAX_BACKUP_BYTES) {
    throw new Error('Tệp sao lưu vượt quá giới hạn tối đa 10 MB.');
  }

  const trimmed = rawJsonText.trim();
  if (!trimmed) {
    throw new Error('Tệp JSON sao lưu bị rỗng. Vui lòng chọn tệp hợp lệ.');
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(trimmed);
  } catch {
    throw new Error('Tệp JSON bị lỗi cú pháp, không thể phân tích dữ liệu sao lưu.');
  }

  if (
    parsedUnknown &&
    typeof parsedUnknown === 'object' &&
    'schemaVersion' in parsedUnknown &&
    typeof (parsedUnknown as { schemaVersion?: unknown }).schemaVersion === 'number' &&
    ((parsedUnknown as { schemaVersion: number }).schemaVersion > SCHEMA_VERSION ||
      (parsedUnknown as { schemaVersion: number }).schemaVersion < 1)
  ) {
    throw new Error(
      `Phiên bản tệp sao lưu BackupExportBundle (schemaVersion = ${(parsedUnknown as { schemaVersion: number }).schemaVersion}) không tương thích với ứng dụng hiện tại (hỗ trợ v${SCHEMA_VERSION}). Dữ liệu hiện có được giữ nguyên.`,
    );
  }

  const validation = BackupExportBundleSchema.safeParse(parsedUnknown);
  if (!validation.success) {
    const firstIssue = validation.error.issues[0];
    const fieldPath = firstIssue ? firstIssue.path.join('.') || 'root' : 'unknown';
    throw new Error(
      `Dữ liệu không khớp cấu trúc BackupExportBundle v${SCHEMA_VERSION} tại trường "${fieldPath}": ${firstIssue?.message ?? 'Dữ liệu không hợp lệ.'}`,
    );
  }

  const savedBundle = validation.data;
  const importedAt = new Date().toISOString();

  // Reconcile full completedProjects records with legacy completedProjectIds
  const fullProjectRecordsById = new Map(
    (savedBundle.completedProjects ?? []).map((rec) => [rec.id, rec]),
  );
  for (const legacyId of savedBundle.completedProjectIds ?? []) {
    if (!fullProjectRecordsById.has(legacyId)) {
      fullProjectRecordsById.set(legacyId, {
        id: legacyId,
        completedAt: savedBundle.exportedAt || importedAt,
        notesVi: 'Khôi phục từ bản sao lưu JSON.',
      });
    }
  }
  const mergedCompletedProjects = byKey(Array.from(fullProjectRecordsById.values()), (p) => p.id);
  const mergedCompletedProjectIds = mergedCompletedProjects.map((rec) => rec.id);

  const curriculumProgress = resolveCurriculumProgress({
    ...savedBundle,
    completedProjectIds: mergedCompletedProjectIds,
    reviewSchedules: savedBundle.reviewSchedules,
    diagnosticResult: savedBundle.userProfile.diagnosticResult,
  });

  const derivedSkills = reconcileSkillEvidenceTimestamps(
    deriveSkillEvidence(curriculumProgress),
    savedBundle.skillEvidence,
    savedBundle.exportedAt || importedAt,
  );

  const preservedCompletedIds =
    savedBundle.completedProjectIds &&
    savedBundle.completedProjectIds.length === mergedCompletedProjectIds.length &&
    savedBundle.completedProjectIds.every((id) => fullProjectRecordsById.has(id))
      ? [...savedBundle.completedProjectIds]
      : mergedCompletedProjectIds;

  const bundle: BackupExportBundle = {
    ...savedBundle,
    completedProjectIds: preservedCompletedIds,
    completedProjects: mergedCompletedProjects,
    lessonProgress: byKey(
      deriveLessonProgress(savedBundle.lessonProgress, curriculumProgress),
      (x) => x.lessonId,
    ),
    codingAttempts: savedBundle.codingAttempts,
    assessmentResults: savedBundle.assessmentResults,
    skillEvidence: byKey(derivedSkills, (x) => x.skillId),
    studySessions: savedBundle.studySessions,
    reviewSchedules: savedBundle.reviewSchedules,
    projectMilestones: savedBundle.projectMilestones,
    exerciseStates: savedBundle.exerciseStates,
    projectReveals: savedBundle.projectReveals,
  };

  const tables = getBackupTables(targetDb);

  try {
    await targetDb.transaction('rw', tables, async () => {
      if (options.protectNewerLocalProgress) {
        const [
          currentProfile,
          localLessons,
          localAttempts,
          localAssessments,
          localProjects,
          localMilestones,
          localExStates,
          localReviews,
          localSessions,
          localReveals,
        ] = await Promise.all([
          targetDb.userProfile.get('learner-primary'),
          targetDb.lessonProgress.toArray(),
          targetDb.codingAttempts.toArray(),
          targetDb.assessmentResults.toArray(),
          targetDb.completedProjects.toArray(),
          targetDb.projectMilestones.toArray(),
          targetDb.exerciseStates.toArray(),
          targetDb.reviewSchedules.toArray(),
          targetDb.studySessions.toArray(),
          targetDb.projectReveals.toArray(),
        ]);

        const meaningfulLessons = localLessons.filter(
          (lp) =>
            lp.completedReading ||
            lp.bookmarked ||
            lp.noteMarkdown.trim().length > 0 ||
            lp.passedExerciseIds.length > 0 ||
            lp.masteryState !== 'NOT_STARTED',
        );
        const completedMilestones = localMilestones.filter((m) => m.completed);
        const meaningfulExStates = localExStates.filter(
          (s) =>
            s.maxHintLevelRevealed > 0 ||
            s.usedSolutionReveal ||
            s.wrongChoiceAttempts > 0 ||
            Boolean(s.draftCode?.trim()),
        );
        const reviewedSchedules = localReviews.filter((r) => Boolean(r.lastReviewedAt));
        const unlockedReveals = localReveals.filter((r) => r.unlocked);
        const summaryTimestamps = Object.values(
          currentProfile?.englishReadingSummaries ?? {},
        ).map((entry) => entry.updatedAt);

        const hasLocalProgress =
          localAttempts.length +
            meaningfulLessons.length +
            localAssessments.length +
            localProjects.length +
            completedMilestones.length +
            meaningfulExStates.length +
            reviewedSchedules.length +
            localSessions.length +
            unlockedReveals.length +
            summaryTimestamps.length >
          0;

        const latestLocalMs = parseMaxEpochMs([
          ...(hasLocalProgress && currentProfile ? [currentProfile.updatedAt] : []),
          ...summaryTimestamps,
          ...meaningfulLessons.map((lp) => lp.updatedAt),
          ...localAttempts.map((att) => att.createdAt),
          ...localAssessments.map((ar) => ar.completedAt),
          ...localProjects.map((pr) => pr.completedAt),
          ...completedMilestones.map((ms) => ms.completedAt),
          ...meaningfulExStates.map((st) => st.updatedAt),
          ...reviewedSchedules.map((rv) => rv.lastReviewedAt),
          ...localSessions.map((ss) => ss.completedAt),
          ...unlockedReveals.map((ur) => ur.unlockedAt),
        ]);

        const meaningfulBundleLessons = bundle.lessonProgress.filter(
          (lp) =>
            lp.completedReading ||
            lp.bookmarked ||
            lp.noteMarkdown.trim().length > 0 ||
            lp.passedExerciseIds.length > 0 ||
            lp.masteryState !== 'NOT_STARTED',
        );
        const completedBundleMilestones = bundle.projectMilestones.filter((m) => m.completed);
        const meaningfulBundleExStates = bundle.exerciseStates.filter(
          (s) =>
            s.maxHintLevelRevealed > 0 ||
            s.usedSolutionReveal ||
            s.wrongChoiceAttempts > 0 ||
            Boolean(s.draftCode?.trim()),
        );
        const reviewedBundleSchedules = bundle.reviewSchedules.filter((r) =>
          Boolean(r.lastReviewedAt),
        );
        const unlockedBundleReveals = bundle.projectReveals.filter((r) => r.unlocked);

        const bundleLatestMs = parseMaxEpochMs([
          bundle.exportedAt,
          bundle.userProfile.updatedAt,
          ...Object.values(bundle.userProfile.englishReadingSummaries ?? {}).map(
            (e) => e.updatedAt,
          ),
          ...meaningfulBundleLessons.map((lp) => lp.updatedAt),
          ...bundle.codingAttempts.map((att) => att.createdAt),
          ...bundle.assessmentResults.map((ar) => ar.completedAt),
          ...bundle.completedProjects.map((pr) => pr.completedAt),
          ...completedBundleMilestones.map((ms) => ms.completedAt),
          ...meaningfulBundleExStates.map((st) => st.updatedAt),
          ...reviewedBundleSchedules.map((rv) => rv.lastReviewedAt),
          ...bundle.studySessions.map((ss) => ss.completedAt),
          ...unlockedBundleReveals.map((ur) => ur.unlockedAt),
        ]);

        if (hasLocalProgress && latestLocalMs > bundleLatestMs && bundleLatestMs >= 0) {
          throw new NewerLocalProgressError();
        }
      }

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

      await targetDb.userProfile.put(bundle.userProfile);
      await targetDb.curriculumVersion.put(bundle.curriculumVersion);
      if (bundle.lessonProgress.length > 0)
        await targetDb.lessonProgress.bulkPut(bundle.lessonProgress);
      if (bundle.codingAttempts.length > 0)
        await targetDb.codingAttempts.bulkPut(bundle.codingAttempts);
      if (bundle.assessmentResults.length > 0)
        await targetDb.assessmentResults.bulkPut(bundle.assessmentResults);
      if (bundle.skillEvidence.length > 0)
        await targetDb.skillEvidence.bulkPut(bundle.skillEvidence);
      if (bundle.studySessions.length > 0)
        await targetDb.studySessions.bulkPut(bundle.studySessions);
      if (bundle.reviewSchedules.length > 0)
        await targetDb.reviewSchedules.bulkPut(bundle.reviewSchedules);
      if (bundle.projectMilestones.length > 0)
        await targetDb.projectMilestones.bulkPut(bundle.projectMilestones);
      if (bundle.exerciseStates.length > 0)
        await targetDb.exerciseStates.bulkPut(bundle.exerciseStates);
      if (bundle.projectReveals.length > 0)
        await targetDb.projectReveals.bulkPut(bundle.projectReveals);
      if (mergedCompletedProjects.length > 0) {
        await targetDb.completedProjects.bulkPut(mergedCompletedProjects);
      }
    });
  } catch (err) {
    if (isQuotaExceededError(err)) {
      throw new Error(
        formatStorageQuotaErrorVi('khôi phục tệp sao lưu (dữ liệu cũ trên máy được giữ nguyên 100%)'),
      );
    }
    throw err;
  }

  if (targetDb === db) {
    invalidateStorageInitCache();
  }
  return bundle;
}
