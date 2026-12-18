import {
  BackupExportBundleSchema,
  SCHEMA_VERSION,
  type BackupExportBundle,
} from '@/types/domain';
import {
  createDefaultCurriculumVersion,
  createDefaultUserProfile,
  db,
  ensureInitializedStorage,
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

const backupTables = [
  db.userProfile,
  db.curriculumVersion,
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
];

export interface ImportBackupOptions {
  /**
   * When true, refuses to overwrite an active database whose `userProfile.updatedAt`
   * is strictly newer than the backup bundle's `exportedAt` / `userProfile.updatedAt`.
   * Defaults to false so explicit user restore actions remain deterministic.
   */
  protectNewerLocalProgress?: boolean;
}

export async function exportBackupBundle(): Promise<BackupExportBundle> {
  await ensureInitializedStorage();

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
  ] = await db.transaction('r', backupTables, () =>
    Promise.all([
      db.userProfile.get('learner-primary'),
      db.curriculumVersion.get('active-curriculum'),
      db.lessonProgress.toArray(),
      db.codingAttempts.toArray(),
      db.assessmentResults.toArray(),
      db.skillEvidence.toArray(),
      db.studySessions.toArray(),
      db.reviewSchedules.toArray(),
      db.completedProjects.toArray(),
      db.projectMilestones.toArray(),
      db.exerciseStates.toArray(),
      db.projectReveals.toArray(),
    ]),
  );

  const rawBundle: BackupExportBundle = {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    curriculumVersion: curriculumVersion ?? createDefaultCurriculumVersion(),
    userProfile: userProfile ?? createDefaultUserProfile(),
    lessonProgress,
    codingAttempts,
    assessmentResults,
    skillEvidence,
    studySessions,
    reviewSchedules,
    completedProjectIds: completedProjects.map((p) => p.id),
    completedProjects: completedProjects.map((p) => ({
      id: p.id,
      completedAt: p.completedAt,
      notesVi: p.notesVi,
    })),
    projectMilestones,
    exerciseStates,
    projectReveals,
  };

  return BackupExportBundleSchema.parse(rawBundle);
}

export async function importBackupBundle(
  rawJsonText: string,
  options: ImportBackupOptions = {},
): Promise<BackupExportBundle> {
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
  const mergedCompletedProjects = Array.from(fullProjectRecordsById.values());
  const mergedCompletedProjectIds = mergedCompletedProjects.map((rec) => rec.id);

  const curriculumProgress = resolveCurriculumProgress({
    ...savedBundle,
    completedProjectIds: mergedCompletedProjectIds,
    reviewSchedules: savedBundle.reviewSchedules,
    diagnosticResult: savedBundle.userProfile.diagnosticResult,
  });

  const bundle: BackupExportBundle = {
    ...savedBundle,
    completedProjectIds: mergedCompletedProjectIds,
    completedProjects: mergedCompletedProjects,
    lessonProgress: deriveLessonProgress(savedBundle.lessonProgress, curriculumProgress),
    skillEvidence: deriveSkillEvidence(curriculumProgress),
  };

  await db.transaction('rw', backupTables, async () => {
    if (options.protectNewerLocalProgress) {
      const [
        currentProfile,
        localLessons,
        localAttempts,
        localAssessments,
        localProjects,
        localMilestones,
        localExStates,
      ] = await Promise.all([
        db.userProfile.get('learner-primary'),
        db.lessonProgress.toArray(),
        db.codingAttempts.toArray(),
        db.assessmentResults.toArray(),
        db.completedProjects.toArray(),
        db.projectMilestones.toArray(),
        db.exerciseStates.toArray(),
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

      const hasLocalProgress =
        localAttempts.length +
          meaningfulLessons.length +
          localAssessments.length +
          localProjects.length +
          completedMilestones.length +
          meaningfulExStates.length >
        0;

      const localTimestamps = [
        ...(hasLocalProgress && currentProfile ? [currentProfile.updatedAt] : []),
        ...meaningfulLessons.map((lp) => lp.updatedAt),
        ...localAttempts.map((att) => att.createdAt),
        ...localAssessments.map((ar) => ar.completedAt),
        ...localProjects.map((pr) => pr.completedAt),
        ...completedMilestones.map((ms) => ms.completedAt),
        ...meaningfulExStates.map((st) => st.updatedAt),
      ].filter((ts) => typeof ts === 'string' && ts.length > 0);

      const latestLocalIso = localTimestamps.sort().at(-1) ?? '';
      const bundleLatestIso =
        bundle.userProfile.updatedAt > bundle.exportedAt
          ? bundle.userProfile.updatedAt
          : bundle.exportedAt;

      if (hasLocalProgress && latestLocalIso > bundleLatestIso) {
        throw new NewerLocalProgressError();
      }
    }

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

    await db.userProfile.put(bundle.userProfile);
    await db.curriculumVersion.put(bundle.curriculumVersion);
    if (bundle.lessonProgress.length > 0) await db.lessonProgress.bulkPut(bundle.lessonProgress);
    if (bundle.codingAttempts.length > 0) await db.codingAttempts.bulkPut(bundle.codingAttempts);
    if (bundle.assessmentResults.length > 0) await db.assessmentResults.bulkPut(bundle.assessmentResults);
    if (bundle.skillEvidence.length > 0) await db.skillEvidence.bulkPut(bundle.skillEvidence);
    if (bundle.studySessions.length > 0) await db.studySessions.bulkPut(bundle.studySessions);
    if (bundle.reviewSchedules.length > 0) await db.reviewSchedules.bulkPut(bundle.reviewSchedules);
    if (bundle.projectMilestones.length > 0) await db.projectMilestones.bulkPut(bundle.projectMilestones);
    if (bundle.exerciseStates.length > 0) await db.exerciseStates.bulkPut(bundle.exerciseStates);
    if (bundle.projectReveals.length > 0) await db.projectReveals.bulkPut(bundle.projectReveals);
    if (mergedCompletedProjects.length > 0) {
      await db.completedProjects.bulkPut(mergedCompletedProjects);
    }
  });

  return bundle;
}
