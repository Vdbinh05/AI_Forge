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
    projectMilestones,
    exerciseStates,
    projectReveals,
  };

  return BackupExportBundleSchema.parse(rawBundle);
}

export async function importBackupBundle(rawJsonText: string): Promise<BackupExportBundle> {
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

  const validation = BackupExportBundleSchema.safeParse(parsedUnknown);
  if (!validation.success) {
    const firstIssue = validation.error.issues[0];
    const fieldPath = firstIssue ? firstIssue.path.join('.') || 'root' : 'unknown';
    throw new Error(
      `Dữ liệu không khớp cấu trúc BackupExportBundle v${SCHEMA_VERSION} tại trường "${fieldPath}": ${firstIssue?.message ?? 'Dữ liệu không hợp lệ.'}`,
    );
  }

  const savedBundle = validation.data;
  const curriculumProgress = resolveCurriculumProgress({
    ...savedBundle,
    diagnosticResult: savedBundle.userProfile.diagnosticResult,
  });
  const bundle: BackupExportBundle = {
    ...savedBundle,
    lessonProgress: deriveLessonProgress(savedBundle.lessonProgress, curriculumProgress),
    skillEvidence: deriveSkillEvidence(curriculumProgress),
  };
  const importedAt = new Date().toISOString();

  await db.transaction('rw', backupTables, async () => {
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
    if (bundle.completedProjectIds.length > 0) {
      await db.completedProjects.bulkPut(
        bundle.completedProjectIds.map((id) => ({
          id,
          completedAt: importedAt,
          notesVi: 'Khôi phục từ bản sao lưu JSON.',
        })),
      );
    }
  });

  return bundle;
}
