import { beforeEach, describe, expect, it } from 'vitest';
import { getAssessmentSpec, WEEKLY_PLAN } from '@/lib/content/curriculum';
import { getMissingPrerequisites, resolveCurriculumProgress } from '@/lib/curriculum/prerequisites';
import { sha256Hex } from '@/lib/code-runner/localReceipt';
import { scoreDiagnosticAssessment } from '@/lib/diagnostic/scorer';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';
import { saveMasterySubmission } from '@/lib/storage/assessmentProgress';
import { exportBackupBundle, importBackupBundle } from '@/lib/storage/backup';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import { db, resetAllProgress } from '@/lib/storage/db';
import { priorCurriculumEvidence } from '../fixtures/curriculum';
import cvAssessments from '../../content/assessments/phase-03-06.json';

const CV_GATE = 'assess-p06-mastery';
const CLASSIFIER = 'proj-1-image-classifier';
const FINAL_MILESTONE = 'p1-m3-train-amp-defense';
const cvSpec = cvAssessments.assessments.find((spec) => spec.id === CV_GATE);
if (!cvSpec) throw new Error('Missing CV assessment fixture');

describe('curriculum prerequisite evidence', () => {
  beforeEach(resetAllProgress);

  it('previews an inaccessible gate and refuses to record even a graded answer until its project milestones are complete', async () => {
    const backup = await exportBackupBundle();
    const fixture = priorCurriculumEvidence(CV_GATE, FINAL_MILESTONE);
    await importBackupBundle(JSON.stringify({ ...backup, ...fixture }));
    const submission = { assessment: cvSpec, answers: {}, passedCodeQuestionIds: [] };

    const blocked = await saveMasterySubmission(submission);
    expect(blocked.outcome).toBeNull();
    expect(blocked.missing.map((item) => item.id)).toEqual([CLASSIFIER]);
    expect(await db.assessmentResults.where('assessmentId').equals(CV_GATE).count()).toBe(0);
    expect(await db.reviewSchedules.get(`rev-${CV_GATE}`)).toBeUndefined();

    await db.projectMilestones.put({
      id: `${CLASSIFIER}::${FINAL_MILESTONE}`,
      projectId: CLASSIFIER,
      milestoneId: FINAL_MILESTONE,
      completed: true,
      completedAt: fixture.timestamp,
    });
    expect(getMissingPrerequisites(CV_GATE, (await readCurriculumProgress()).completedRefIds)).toEqual([]);

    const correct = {
      'p06-q1': 2,
      'p06-q2': [0, 2, 3],
      'p06-q3': 14,
      'p06-q4': 0,
      'p06-q5': 3,
      'p06-q6': 'Dùng eval_transform tất định vì Random Augmentation làm sai kết quả dự đoán. Gọi model.eval() khi suy luận và lưu state_dict cùng class_names.',
      'p06-q7': cvSpec.questions.find((question) => question.id === 'p06-q7')?.referenceSolution,
    };
    expect((await saveMasterySubmission({ ...submission, answers: correct })).outcome?.passed).toBe(false);
    expect((await saveMasterySubmission({
      ...submission,
      answers: correct,
      passedCodeQuestionIds: ['p06-q7'],
    })).outcome?.passed).toBe(true);
    expect((await readCurriculumProgress()).officialAssessmentResults.map((result) => result.assessmentId))
      .toContain(CV_GATE);

    // Eligibility is checked again by the write path if progress changes after the form opened.
    await db.projectMilestones.delete(`${CLASSIFIER}::${FINAL_MILESTONE}`);
    expect((await saveMasterySubmission({ ...submission, answers: correct })).outcome).toBeNull();
    expect((await readCurriculumProgress()).officialAssessmentResults.map((result) => result.assessmentId))
      .not.toContain(CV_GATE);
  });

  it('does not trust mastery flags from an old backup without prerequisite history', async () => {
    const backup = await exportBackupBundle();
    const fixture = priorCurriculumEvidence('lesson-p02-01');
    const phaseOne = getAssessmentSpec('assess-p01-mastery');
    const cachedLesson = fixture.lessonProgress.find((lesson) => lesson.lessonId === 'lesson-p01-01');
    expect(phaseOne).toBeDefined();
    expect(cachedLesson).toBeDefined();
    const profile = { ...backup.userProfile, displayName: 'Người học cũ' };
    const restored = await importBackupBundle(JSON.stringify({
      ...backup,
      userProfile: profile,
      lessonProgress: [{ ...cachedLesson, noteMarkdown: 'Ghi chú giữ lại', masteryState: 'MASTERED' }],
      assessmentResults: fixture.assessmentResults,
      completedProjectIds: fixture.completedProjectIds,
      skillEvidence: [{ ...backup.skillEvidence[0], masteryState: 'MASTERED', evidenceCount: 4 }],
    }));
    expect(restored.assessmentResults).toEqual(fixture.assessmentResults);
    expect(restored.completedProjectIds).toEqual(fixture.completedProjectIds);
    expect(restored.lessonProgress[0]).toMatchObject({ masteryState: 'LEARNING', noteMarkdown: 'Ghi chú giữ lại' });
    expect(restored.skillEvidence.every((skill) => skill.masteryState !== 'MASTERED')).toBe(true);
    expect(await db.assessmentResults.where('assessmentId').equals('assess-p01-mastery').count()).toBe(1);
    expect((await readCurriculumProgress()).officialAssessmentResults).toEqual([]);
  });

  it('regrades restored answers and verifies the code-source binding with complete prerequisites', async () => {
    const backup = await exportBackupBundle();
    const requirements = priorCurriculumEvidence(CV_GATE);
    const candidate = priorCurriculumEvidence('lesson-p07-01').assessmentResults
      .find((result) => result.assessmentId === CV_GATE)!;
    expect(candidate.answers['p06-q7']).toBeTypeOf('string');
    const digests = { 'p06-q7': sha256Hex(candidate.answers['p06-q7'] as string) };
    const base = { ...backup, ...requirements };
    const restore = async (result: typeof candidate) => {
      await importBackupBundle(JSON.stringify({
        ...base, assessmentResults: [...base.assessmentResults, result],
      }));
      return (await readCurriculumProgress()).officialAssessmentResults.some(
        (attempt) => attempt.assessmentId === CV_GATE,
      );
    };
    expect(await restore({ ...candidate, answers: { 'p06-q7': candidate.answers['p06-q7'] } }))
      .toBe(false);
    expect(await restore({
      ...candidate,
      answers: { ...candidate.answers, 'p06-q7': 'print("edited after execution")' },
      codeQuestionDigests: digests,
    })).toBe(false);
    expect(await restore({ ...candidate, codeQuestionDigests: digests })).toBe(true);
  });

  it('preserves valid historical quick-review credit across a weaker diagnostic retake', () => {
    const questions = getAssessmentSpec('assess-diag-00')!.questions;
    const current = scoreDiagnosticAssessment({
      questions, answers: {}, aiHabitSelfReport: 'never', durationMinutes: 1,
    });
    const beforePhaseOne = priorCurriculumEvidence('lesson-p01-01');
    const strong = beforePhaseOne.assessmentResults[0];
    const result = resolveCurriculumProgress({
      ...beforePhaseOne,
      codingAttempts: [],
      diagnosticResult: current,
      assessmentResults: [strong, { ...strong, id: 'weaker-retake', answers: {}, score: 0 }],
    });
    expect(current.recommendedStartingLessonId).toBe('lesson-p01-01');
    expect(result.completedRefIds.has('lesson-p01-08')).toBe(true);
    expect(getMissingPrerequisites('lesson-p01-09', result.completedRefIds)).toEqual([]);
  });

  it('keeps the CV gate after all classifier time in baseline and adaptive plans', () => {
    expect(WEEKLY_PLAN.core12WeekPlannedMinutes).toBe(4600);
    expect(WEEKLY_PLAN.totalPlannedMinutes).toBe(8520);
    expect(WEEKLY_PLAN.weeks[11].activities.some((activity) => activity.refId === CV_GATE)).toBe(false);
    expect(WEEKLY_PLAN.weeks[12].activities.slice(0, 2).map((activity) => activity.refId))
      .toEqual([CLASSIFIER, CV_GATE]);
    for (const budget of [60, 120, 240, 420]) {
      const schedule = buildAdaptiveSchedule({ diagnostic: null, weeklyBudgetMinutes: budget });
      expect(schedule.weeks.every((week) => week.totalMinutes <= budget)).toBe(true);
      const refs = schedule.weeks.flatMap((week) => week.activities)
        .map((activity) => activity.refId.split('__part')[0]);
      expect(refs.lastIndexOf(CLASSIFIER)).toBeLessThan(refs.indexOf(CV_GATE));
    }
  });
});
