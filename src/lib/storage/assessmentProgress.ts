import {
  getVietnamStudyDayIndex,
  getVietnamStudyDayStartUtcMs,
  gradeAssessmentSubmission,
  updateSm2ReviewSchedule,
} from '@/lib/assessments/mastery';
import type { AssessmentSpec } from '@/lib/content/curriculum';
import { sha256Hex } from '@/lib/code-runner/localReceipt';
import { deriveSkillEvidence, getMissingPrerequisites } from '@/lib/curriculum/prerequisites';
import { db, recordStudySessionActivity } from '@/lib/storage/db';
import { sanitizeAssessmentAnswersForExport } from '@/lib/storage/backup';
import { curriculumProgressTables, readCurriculumProgress } from '@/lib/storage/curriculumProgress';

export function saveMasterySubmission({
  assessment,
  answers,
  passedCodeQuestionIds,
}: {
  assessment: AssessmentSpec;
  answers: Record<string, unknown>;
  passedCodeQuestionIds: string[];
}) {
  if (assessment.kind !== 'MASTERY_GATE') throw new Error('Không tìm thấy cổng thông thạo.');

  return db.transaction(
    'rw',
    [...curriculumProgressTables, db.skillEvidence, db.reviewSchedules, db.studySessions],
    async () => {
      const before = await readCurriculumProgress();
      const missing = getMissingPrerequisites(assessment.id, before.completedRefIds);
      if (missing.length > 0) return { missing, outcome: null };

      const verifiedQuestionIds = passedCodeQuestionIds.filter((id) => {
        const code = answers[id];
        return typeof code === 'string' && code.trim().length > 0;
      });
      const outcome = gradeAssessmentSubmission({
        assessment,
        answers,
        passedCodeQuestionIds: verifiedQuestionIds,
      });
      const now = new Date();
      const nowIso = now.toISOString();
      const cleanAnswers = sanitizeAssessmentAnswersForExport(answers);

      await db.assessmentResults.add({
        id: `res-${assessment.id}-${crypto.randomUUID()}`,
        assessmentId: assessment.id,
        score: outcome.score,
        passed: outcome.passed,
        examMode: assessment.examModeDefault,
        domainBreakdown: outcome.domainBreakdown,
        answers: cleanAnswers,
        codeQuestionDigests: Object.fromEntries(
          verifiedQuestionIds.map((id) => [id, sha256Hex(answers[id] as string)]),
        ),
        completedAt: nowIso,
      });

      if (outcome.passed) {
        const after = await readCurriculumProgress();
        const rawProgress = new Map(
          before.lessonProgress.map((progress) => [progress.lessonId, progress]),
        );
        await db.lessonProgress.bulkPut(
          after.officialLessonProgress.filter(
            (progress) => rawProgress.get(progress.lessonId)?.masteryState !== progress.masteryState,
          ),
        );
        await db.skillEvidence.bulkPut(deriveSkillEvidence(after));

        const revId = `rev-${assessment.id}`;
        const existingRev = await db.reviewSchedules.get(revId);
        if (existingRev) {
          await db.reviewSchedules.put(updateSm2ReviewSchedule(existingRev, 4, now));
        } else {
          const nextVnDueMs = getVietnamStudyDayStartUtcMs(
            getVietnamStudyDayIndex(now.getTime()) + 1,
          );
          await db.reviewSchedules.put({
            id: revId,
            itemId: assessment.id,
            itemType: 'LESSON',
            titleVi: `Ôn tập lại kiến thức: ${assessment.titleVi}`,
            dueAt: new Date(nextVnDueMs).toISOString(),
            intervalDays: 1,
            easeFactor: 2.5,
            repetitions: 1,
            lapses: 0,
            lastReviewedAt: nowIso,
          });
        }
        await recordStudySessionActivity({
          activityRefId: assessment.id,
          minutesSpent: assessment.estMinutes ?? 30,
          completedAt: nowIso,
        });
      }
      return { missing, outcome };
    },
  );
}
