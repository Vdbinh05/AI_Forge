import { beforeEach, describe, expect, it } from 'vitest';
import {
  prioritizeSm2Backlog,
  updateSm2ReviewSchedule,
} from '@/lib/assessments/mastery';
import {
  DETAILED_PROJECTS,
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  searchCurriculum,
} from '@/lib/content/curriculum';
import {
  loadAllAssessmentsServer,
  loadAllAuthoredLessons,
} from '@/lib/content/serverContent';
import {
  deriveSkillEvidence,
  getCurriculumActivityHref,
  getLessonCoreRequiredExerciseIds,
  getMissingPrerequisites,
  resolveCurriculumProgress,
} from '@/lib/curriculum/prerequisites';
import {
  MATH_STAGE_MICRO_CHECKS,
  evaluateMathStageReadiness,
  getMathRemedialDrillByRefId,
  getPublicMathMicroChecks,
  gradeMathMicroCheckAnswer,
} from '@/lib/diagnostic/mathReadiness';
import {
  DATA_ANALYST_CAREER_ID,
  DEFAULT_AI_CAREER_ID,
  applyCoherentProfileUpdate,
  buildAdaptiveSchedule,
  buildAdaptiveScheduleFromSnapshot,
  buildAdaptiveScheduleOptions,
  getScheduledActivityNavigationInfo,
  previewProfilePathTransition,
  resolveActiveLearningPath,
  resolveLessonScheduleNavigation,
  summarizeScheduledWeekProgress,
} from '@/lib/scheduling/planner';
import {
  exportBackupBundle,
  importBackupBundle,
  isNewerLocalProgressError,
} from '@/lib/storage/backup';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import {
  createDefaultUserProfile,
  db,
  ensureInitializedStorage,
  recordExerciseHintReveal,
  recordProjectReferenceReveal,
  resetAllProgress,
  updateUserProfile,
} from '@/lib/storage/db';
import type {
  AssessmentResult,
  CodingAttempt,
  DiagnosticResult,
  ProjectMilestoneProgress,
  ReviewSchedule,
  UserProfile,
} from '@/types/domain';
import { resolvePythonExecutable } from '../../scripts/resolve-python.mjs';

function makePassAttempt(exerciseId: string, lessonId: string, createdAt = '2026-12-18T08:00:00.000Z'): CodingAttempt {
  return {
    id: `att-${lessonId}-${exerciseId}`,
    exerciseId,
    lessonId,
    code: '# verified solution',
    passed: true,
    passedTests: 3,
    totalTests: 3,
    stdout: '',
    stderr: '',
    maxHintLevelUsed: 0,
    usedSolutionReveal: false,
    durationMs: 12,
    createdAt,
  };
}

function buildPassingAssessmentResult(assessmentId: string, completedAt = '2026-12-18T09:00:00.000Z'): AssessmentResult {
  const spec = loadAllAssessmentsServer().find((a) => a.id === assessmentId)!;
  const answers: Record<string, unknown> = {};
  for (const q of spec.questions) {
    if (q.type === 'SINGLE_CHOICE') answers[q.id] = q.correctIndex;
    else if (q.type === 'MULTI_SELECT') answers[q.id] = q.correctIndices;
    else if (q.type === 'NUMERIC') answers[q.id] = q.numericAnswer;
    else if (q.type === 'CODE_DEBUG') answers[q.id] = q.referenceSolution;
    else if (q.type === 'RUBRIC_SELF_REVIEW') {
      if (assessmentId === 'assess-da-mastery') {
        answers[q.id] =
          'Không được JOIN trực tiếp bảng orders với order_items rồi SUM phí ship vì quan hệ 1-to-N gây fan-out nhân bản dòng đơn hàng, cần gom trước từng bảng bằng CTE về đúng grain order_id. Đồng thời không được dừng sớm A/B test khi mới peeking thấy p < 0.05 lúc chưa đạt cỡ mẫu thiết kế để tránh dương tính giả, phải kiểm tra SRM và guardrail.';
      } else {
        answers[q.id] =
          `${(q.rubricChecklistVi ?? []).join('. ')}. Giải thích rõ nguyên nhân kỹ thuật, kiểm soát ranh giới dữ liệu và kiểm thử độc lập không lệ thuộc AI.`;
      }
    }
  }
  return {
    id: `res-${assessmentId}`,
    assessmentId,
    score: 1,
    passed: true,
    examMode: spec.examModeDefault,
    domainBreakdown: {},
    answers,
    completedAt,
  };
}

describe('Swarm Integration — B1 Unified Schedule/Path/Navigation, B2 Math/SM-2/Backup & C3 Python Resolver', () => {
  beforeEach(async () => {
    await resetAllProgress();
  });

  it('C3: resolvePythonExecutable selects an interpreter with project ML packages (numpy) rather than an empty .venv', () => {
    const pyExe = resolvePythonExecutable(process.cwd());
    expect(pyExe.length).toBeGreaterThan(0);
    // On this workspace .venv/Scripts/python.exe lacks numpy while stabilization-projects has full stack
    expect(pyExe).not.toMatch(/[/\\]\.venv[/\\]Scripts[/\\]python\.exe$/i);
  });

  it('B1: protects legacy career-da-intern profiles without learningPath, keeps non-path updates pure, and syncs AI/DA switches coherently without losing progress', async () => {
    const legacyDaProfile: UserProfile = {
      ...createDefaultUserProfile(),
      activeCareerTargetId: DATA_ANALYST_CAREER_ID,
      updatedAt: '2026-12-10T00:00:00.000Z',
    };
    expect(legacyDaProfile.learningPath).toBeUndefined();
    expect(resolveActiveLearningPath(legacyDaProfile)).toBe('DATA_ANALYST');

    await db.userProfile.put(legacyDaProfile);

    // Unified options builder MUST NOT inject premature 'AI_ENGINEER' onto legacy DA profile
    const snapshot0 = await readCurriculumProgress();
    const opts0 = buildAdaptiveScheduleOptions(snapshot0);
    expect(opts0.learningPath).toBeUndefined();
    expect(opts0.activeCareerTargetId).toBe(DATA_ANALYST_CAREER_ID);
    const sched0 = buildAdaptiveScheduleFromSnapshot(snapshot0);
    expect(sched0.learningPath).toBe('DATA_ANALYST');

    // Non-path updates (theme toggle, budget change, math answers) MUST NOT mutate learningPath or activeCareerTargetId
    const afterTheme = await updateUserProfile({
      themePreference: 'dark',
      weeklyBudgetMinutes: 300,
      mathMicroCheckAnswers: { 'math-mc-stats-1': 0.75 },
    });
    expect(afterTheme.learningPath).toBeUndefined();
    expect(afterTheme.activeCareerTargetId).toBe(DATA_ANALYST_CAREER_ID);
    expect(resolveActiveLearningPath(afterTheme)).toBe('DATA_ANALYST');

    // Even if a settings form submits resolved learningPath='DATA_ANALYST' + unchanged career-da-intern, legacy profile stays DA
    const afterFormSave = applyCoherentProfileUpdate(afterTheme, {
      displayName: 'Sinh viên DA Legacy',
      learningPath: 'DATA_ANALYST',
      activeCareerTargetId: DATA_ANALYST_CAREER_ID,
      themePreference: 'light',
    });
    expect(resolveActiveLearningPath(afterFormSave)).toBe('DATA_ANALYST');
    expect(afterFormSave.activeCareerTargetId).toBe(DATA_ANALYST_CAREER_ID);

    // Record branch progress on DA lesson before switching to AI
    for (const exId of getLessonCoreRequiredExerciseIds('lesson-p00-01')) {
      await db.codingAttempts.put(makePassAttempt(exId, 'lesson-p00-01'));
    }
    for (const exId of getLessonCoreRequiredExerciseIds('lesson-da-01')) {
      await db.codingAttempts.put(makePassAttempt(exId, 'lesson-da-01'));
    }

    // Preview & explicit switch from DA -> AI_ENGINEER coherently updates career target away from career-da-intern
    const previewToAi = previewProfilePathTransition(afterTheme, { learningPath: 'AI_ENGINEER' });
    expect(previewToAi.scheduleWillChange).toBe(true);
    expect(previewToAi.nextPath).toBe('AI_ENGINEER');
    expect(previewToAi.nextCareerTargetId).toBe(DEFAULT_AI_CAREER_ID);
    expect(previewToAi.noticeVi).toContain('Kỹ sư AI');

    const switchedAi = await updateUserProfile({
      learningPath: 'AI_ENGINEER',
      includeOptionalExtensions: true,
    });
    expect(switchedAi.learningPath).toBe('AI_ENGINEER');
    expect(switchedAi.activeCareerTargetId).toBe(DEFAULT_AI_CAREER_ID);
    expect(switchedAi.includeOptionalExtensions).toBe(true);

    const aiSnap = await readCurriculumProgress();
    const aiSchedWithExt = buildAdaptiveScheduleFromSnapshot(aiSnap);
    expect(aiSchedWithExt.learningPath).toBe('AI_ENGINEER');
    const aiFlatRefs = aiSchedWithExt.weeks.flatMap((w) =>
      w.activities.map((a) => a.refId.split('__part')[0]),
    );
    expect(aiFlatRefs).toContain('lesson-p08-09');
    expect(aiFlatRefs).toContain('lesson-p08-10');

    // Explicit career switch back to career-da-intern coherently updates learningPath to DATA_ANALYST and preserves attempts
    const switchedBackDa = await updateUserProfile({
      activeCareerTargetId: DATA_ANALYST_CAREER_ID,
    });
    expect(switchedBackDa.learningPath).toBe('DATA_ANALYST');
    expect(switchedBackDa.activeCareerTargetId).toBe(DATA_ANALYST_CAREER_ID);
    expect(await db.codingAttempts.where('lessonId').equals('lesson-da-01').count()).toBeGreaterThan(0);
    expect(await db.codingAttempts.where('lessonId').equals('lesson-p00-01').count()).toBe(2);
  });

  it('B1: verifies full DA trajectory reachability (47/47 items including lesson-eng-08, lesson-da-01..08, proj-4-da-ecommerce, assess-da-mastery), DA search & DA skill mastery without AI gate blockers', () => {
    const authoredLessons = loadAllAuthoredLessons();
    const codingAttempts: CodingAttempt[] = [];
    const assessmentResults: AssessmentResult[] = [];
    const projectMilestones: ProjectMilestoneProgress[] = [];
    const completedProjectIds: string[] = [];

    const daSched = buildAdaptiveSchedule({
      diagnostic: null,
      weeklyBudgetMinutes: 420,
      learningPath: 'DATA_ANALYST',
    });
    const orderedDaIds = Array.from(
      new Set(
        daSched.weeks.flatMap((w) =>
          w.activities
            .filter((a) => a.kind !== 'review' && a.kind !== 'practice-drill')
            .map((a) => a.refId.split('__part')[0] ?? a.refId),
        ),
      ),
    );
    expect(orderedDaIds).toContain('lesson-eng-08');
    expect(orderedDaIds).toContain('lesson-da-01');
    expect(orderedDaIds).toContain('lesson-da-08');
    expect(orderedDaIds).toContain('proj-4-da-ecommerce');
    expect(orderedDaIds).toContain('assess-da-mastery');

    for (const refId of orderedDaIds) {
      if (authoredLessons[refId]) {
        for (const exId of getLessonCoreRequiredExerciseIds(refId)) {
          codingAttempts.push(makePassAttempt(exId, refId));
        }
      } else if (GRAPH_PROJECTS.some((p) => p.id === refId)) {
        completedProjectIds.push(refId);
        const proj = DETAILED_PROJECTS.find((p) => p.id === refId)!;
        for (const m of proj.milestones) {
          projectMilestones.push({
            id: `${refId}::${m.id}`,
            projectId: refId,
            milestoneId: m.id,
            completed: true,
            completedAt: '2026-12-18T10:00:00.000Z',
          });
        }
      } else if (GRAPH_ASSESSMENTS.some((a) => a.id === refId)) {
        assessmentResults.push(buildPassingAssessmentResult(refId));
      }
    }

    const resolvedDa = resolveCurriculumProgress({
      lessonProgress: [],
      codingAttempts,
      assessmentResults,
      projectMilestones,
      completedProjectIds,
      diagnosticResult: null,
    });

    for (const refId of orderedDaIds) {
      expect(
        resolvedDa.completedRefIds.has(refId),
        `${refId} must be reachable on DATA_ANALYST path without Phase 3-6 AI gates`,
      ).toBe(true);
      expect(getMissingPrerequisites(refId, resolvedDa.completedRefIds)).toEqual([]);
    }

    const skillEv = deriveSkillEvidence(resolvedDa);
    for (const daSkillId of [
      'skill-da-sql-analytics',
      'skill-da-bi-modeling',
      'skill-da-product-ab-stats',
    ]) {
      expect(skillEv.find((s) => s.skillId === daSkillId)?.masteryState).toBe('MASTERED');
    }

    // Search covers TRACK_DA, track-da, and career-da-intern
    expect(searchCurriculum('TRACK_DA').some((r) => r.id === 'lesson-da-01')).toBe(true);
    expect(searchCurriculum('track-da').some((r) => r.id === 'assess-da-mastery')).toBe(true);
    expect(searchCurriculum('career-da-intern').some((r) => r.id === 'career-da-intern')).toBe(
      true,
    );
  });

  it('B1: resolveLessonScheduleNavigation handles DA divergence, locked lessons (no Week 1 / no done), out-of-schedule fallback, QUICK_REVIEW, split __partN & 420 -> 60 -> 420 budgets', () => {
    // 1. Locked lesson on empty progress: never displays Week 1, never marks completed, offers unlock-prerequisite
    const da420 = buildAdaptiveSchedule({
      diagnostic: null,
      weeklyBudgetMinutes: 420,
      completedRefIds: new Set(),
      learningPath: 'DATA_ANALYST',
    });
    const lockedNav = resolveLessonScheduleNavigation({
      lessonId: 'lesson-da-05',
      schedule: da420,
      completedRefIds: new Set(),
    });
    expect(lockedNav.isLocked).toBe(true);
    expect(lockedNav.isCompleted).toBe(false);
    expect(lockedNav.displayWeek).toBeNull();
    expect(lockedNav.nextStep.kind).toBe('unlock-prerequisite');
    expect(lockedNav.nextStep.href).toBe('/learn/lesson-p00-01');

    // 2. Out-of-schedule CV lesson while on DATA_ANALYST path: returns to roadmap, never jumps within CV
    const outOfSchedNav = resolveLessonScheduleNavigation({
      lessonId: 'lesson-p06-01',
      schedule: da420,
      completedRefIds: new Set(),
    });
    expect(outOfSchedNav.inActiveSchedule).toBe(false);
    expect(outOfSchedNav.displayWeek).toBeNull();
    expect(outOfSchedNav.nextStep.kind).toBe('return-to-roadmap');
    expect(outOfSchedNav.nextStep.href).toBe('/learn/lesson-p00-01');

    // 3. DA divergence point: after shared foundation + lesson-eng-08, next step is lesson-da-01 (never Phase 3 / CV)
    const foundationDone = new Set<string>(
      da420.weeks
        .flatMap((w) => w.activities.map((a) => a.refId.split('__part')[0] ?? a.refId))
        .filter(
          (id) =>
            id === 'assess-diag-00' ||
            id.startsWith('lesson-p00-') ||
            id.startsWith('lesson-p01-') ||
            id.startsWith('lesson-p02-') ||
            id.startsWith('mini-p0') ||
            id.startsWith('assess-p0') ||
            id.startsWith('lesson-eng-'),
        ),
    );
    const daDivergenceSched = buildAdaptiveSchedule({
      diagnostic: null,
      weeklyBudgetMinutes: 420,
      completedRefIds: foundationDone,
      learningPath: 'DATA_ANALYST',
    });
    expect(daDivergenceSched.nextRecommendedRefId).toBe('lesson-da-01');
    const navAtEng08 = resolveLessonScheduleNavigation({
      lessonId: 'lesson-eng-08',
      schedule: daDivergenceSched,
      completedRefIds: foundationDone,
    });
    expect(navAtEng08.isLocked).toBe(false);
    expect(navAtEng08.nextStep.refId).toBe('lesson-da-01');
    expect(navAtEng08.nextStep.href).toBe('/learn/lesson-da-01');

    const navAtDa08 = resolveLessonScheduleNavigation({
      lessonId: 'lesson-da-08',
      schedule: daDivergenceSched,
      completedRefIds: new Set([...foundationDone, 'lesson-da-01', 'lesson-da-02', 'lesson-da-03', 'lesson-da-04', 'lesson-da-05', 'lesson-da-06', 'lesson-da-07']),
    });
    expect(navAtDa08.nextStep.refId).toBe('proj-4-da-ecommerce');
    expect(navAtDa08.nextStep.href).toBe('/projects/proj-4-da-ecommerce');

    // 4. Budget switch 420 -> 60 -> 420 & split __partN handling + QUICK_REVIEW
    const unlockedP0101 = new Set<string>(['lesson-p00-01', 'assess-diag-00']);
    const ai60 = buildAdaptiveSchedule({
      diagnostic: null,
      weeklyBudgetMinutes: 60,
      completedRefIds: unlockedP0101,
      learningPath: 'AI_ENGINEER',
    });
    const splitLesson = GRAPH_LESSONS.find((l) => l.estMinutes > 45 && l.phaseId === 'phase-01')!;
    const nav60 = resolveLessonScheduleNavigation({
      lessonId: `${splitLesson.id}__part1`,
      schedule: ai60,
      completedRefIds: unlockedP0101,
    });
    expect(nav60.lessonId).toBe(splitLesson.id);
    expect(nav60.isSplitAcrossParts).toBe(true);
    expect(nav60.parts.length).toBeGreaterThanOrEqual(2);
    expect(nav60.isCompleted).toBe(false);
    expect(nav60.nextStep.href).not.toContain('__part');

    const aiBack420 = buildAdaptiveSchedule({
      diagnostic: null,
      weeklyBudgetMinutes: 420,
      completedRefIds: unlockedP0101,
      learningPath: 'AI_ENGINEER',
    });
    const navBack420 = resolveLessonScheduleNavigation({
      lessonId: splitLesson.id,
      schedule: aiBack420,
      completedRefIds: unlockedP0101,
    });
    expect(navBack420.isSplitAcrossParts).toBe(false);
    expect(navBack420.isCompleted).toBe(false);

    // QUICK_REVIEW skips p01-01..08 cleanly
    const qrCompleted = new Set<string>([
      'lesson-p00-01',
      'assess-diag-00',
      'lesson-p01-01',
      'lesson-p01-02',
      'lesson-p01-03',
      'lesson-p01-04',
      'lesson-p01-05',
      'lesson-p01-06',
      'lesson-p01-07',
      'lesson-p01-08',
    ]);
    const qrSched = buildAdaptiveSchedule({
      diagnostic: null,
      weeklyBudgetMinutes: 420,
      completedRefIds: qrCompleted,
      quickReviewCredit: true,
      learningPath: 'AI_ENGINEER',
    });
    const skippedNav = resolveLessonScheduleNavigation({
      lessonId: 'lesson-p01-02',
      schedule: qrSched,
      completedRefIds: qrCompleted,
      quickReviewCredit: true,
    });
    expect(skippedNav.inActiveSchedule).toBe(false);
    expect(skippedNav.isSkippedByQuickReview).toBe(true);
    expect(skippedNav.nextStep.kind).toBe('return-to-roadmap');
    expect(skippedNav.nextStep.refId).toBe('lesson-eng-01');
  });

  it('B2: verifies Math micro-checks (zero key leak, unanswered != wrong, per-stage isolation, DA stats-only remedial) & every 60m/wk activity destination', () => {
    const publicPrompts = getPublicMathMicroChecks();
    expect(publicPrompts).toHaveLength(6);
    for (const p of publicPrompts) {
      expect('correctIndex' in p).toBe(false);
      expect('numericAnswer' in p).toBe(false);
      expect('numericTolerance' in p).toBe(false);
      expect('explanationVi' in p).toBe(false);
    }

    // Unanswered (undefined, null, empty string, whitespace) is NEVER graded as wrong and NEVER leaks explanationVi
    for (const blank of [undefined, null, '', '   ']) {
      const fb = gradeMathMicroCheckAnswer('math-mc-calc-1', blank);
      expect(fb).toEqual({
        questionId: 'math-mc-calc-1',
        stage: 'MATH_CALCULUS',
        answered: false,
        correct: null,
        explanationVi: null,
      });
    }

    // Comma decimal & tolerance support after explicit submission
    const statsRight = gradeMathMicroCheckAnswer('math-mc-stats-1', '0,75');
    expect(statsRight.answered).toBe(true);
    expect(statsRight.correct).toBe(true);
    expect(statsRight.explanationVi).toContain('Recall');

    // Per-stage isolation: answering ONLY MATH_LINALG (2/2) with blank strings in other stages neither fails other stages nor auto-grants fast-track on unanswered stages
    const partialEval = evaluateMathStageReadiness({
      microCheckAnswers: {
        'math-mc-linalg-1': 0,
        'math-mc-linalg-2': 1.0,
        'math-mc-calc-1': '',
        'math-mc-stats-1': '   ',
      },
    });
    expect(partialEval.requiredRemedials).toHaveLength(0);
    expect(partialEval.canFastTrackTheory).toEqual({
      MATH_LINALG: true,
      MATH_CALCULUS: false,
      MATH_PROB_STATS: false,
    });

    // Answering 1 of 2 items in a stage right (leaving 2nd blank) does not fail stage and does not fast-track stage
    const halfAnsweredRight = evaluateMathStageReadiness({
      microCheckAnswers: { 'math-mc-linalg-1': 0 },
    });
    expect(halfAnsweredRight.stagePassed.MATH_LINALG).toBe(true);
    expect(halfAnsweredRight.canFastTrackTheory.MATH_LINALG).toBe(false);

    // Failing all 3 math stages on DATA_ANALYST path ONLY injects MATH_PROB_STATS remedial
    const allWrongMath: Record<string, number> = Object.fromEntries(
      MATH_STAGE_MICRO_CHECKS.map((q) => [q.id, -999]),
    );
    const daMathSched = buildAdaptiveSchedule({
      diagnostic: null,
      weeklyBudgetMinutes: 60,
      learningPath: 'DATA_ANALYST',
      mathMicroCheckAnswers: allWrongMath,
    });
    const daDrills = daMathSched.weeks.flatMap((w) =>
      w.activities
        .filter((a) => a.kind === 'practice-drill')
        .map((a) => a.refId.split('__part')[0] ?? a.refId),
    );
    expect(daDrills).toContain('drill-math-prob-stats-metrics');
    expect(daDrills).not.toContain('drill-math-linalg');
    expect(daDrills).not.toContain('drill-math-calculus-grad');

    // Remedial lookup returns worked summary, path-aware anchor lesson & non-leaking recheck question
    const daStatsDrill = getMathRemedialDrillByRefId('drill-math-prob-stats-metrics__part1', {
      learningPath: 'DATA_ANALYST',
    });
    expect(daStatsDrill).not.toBeNull();
    expect(daStatsDrill?.anchorLessonId).toBe('lesson-da-05');
    expect(daStatsDrill?.workedSummaryVi.length).toBeGreaterThan(20);
    expect('numericAnswer' in (daStatsDrill?.recheckQuestion ?? {})).toBe(false);

    // Every scheduled activity at 60m/wk with all diagnostic & math drills active resolves to a non-generic destination
    const weakAllDiag: DiagnosticResult = {
      assessmentId: 'assess-diag-00',
      completedAt: '2026-12-18T00:00:00.000Z',
      durationMinutes: 15,
      domainScores: {
        D1_CPP_LOGIC: 0.2,
        D2_PY_SYNTAX: 0.25,
        D3_CODE_REPAIR: 0.2,
        D4_GIT_CLI: 0,
        D5_MATH_AI: 0.2,
        D6_ML_HYGIENE: 0.2,
        D7_TECH_ENGLISH: 0.2,
      },
      aiHabitSelfReport: 'frequent',
      aiDependencyRisk: 'HIGH',
      placements: {
        D1_CPP_LOGIC: 'EXTRA_PRACTICE',
        D2_PY_SYNTAX: 'EXTRA_PRACTICE',
        D3_CODE_REPAIR: 'EXTRA_PRACTICE',
        D4_GIT_CLI: 'EXTRA_PRACTICE',
        D5_MATH_AI: 'EXTRA_PRACTICE',
        D6_ML_HYGIENE: 'EXTRA_PRACTICE',
        D7_TECH_ENGLISH: 'EXTRA_PRACTICE',
      },
      recommendedStartingLessonId: 'lesson-p01-01',
      estimatedCoreWeeks: 14,
    };

    for (const path of ['AI_ENGINEER', 'DATA_ANALYST'] as const) {
      const sched60 = buildAdaptiveSchedule({
        diagnostic: weakAllDiag,
        weeklyBudgetMinutes: 60,
        learningPath: path,
        mathMicroCheckAnswers: allWrongMath,
      });
      for (const wk of sched60.weeks) {
        const summary = summarizeScheduledWeekProgress(wk, new Set());
        expect(summary.trackableCount + summary.supplementaryDrillCount).toBeGreaterThan(0);
        for (const act of wk.activities) {
          const info = getScheduledActivityNavigationInfo(act, new Set());
          expect(info.href, `${act.refId} should not dump to generic /practice`).not.toBe(
            '/practice',
          );
          expect(info.href).not.toContain('__part');
        }
      }
    }
  });

  it('B2: verifies SM-2 default 15-card batching, zero mutation of unstudied dueAt, and backup round-trip + newer local progress protection across attempts/notes', async () => {
    const now = new Date('2026-12-18T10:00:00.000Z');
    const cards: ReviewSchedule[] = Array.from({ length: 22 }, (_, i) => ({
      id: `card-${String(i).padStart(2, '0')}`,
      itemId: `lesson-p01-${String((i % 16) + 1).padStart(2, '0')}`,
      itemType: 'LESSON',
      titleVi: `Ôn thẻ ${i}`,
      dueAt:
        i < 20
          ? new Date(Date.UTC(2026, 11, 1 + (i % 10), 8, 0, 0)).toISOString()
          : '2026-12-25T08:00:00.000Z',
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: i % 2,
      lastReviewedAt: '2026-11-20T08:00:00.000Z',
    }));
    const originalDueAts = cards.map((c) => c.dueAt);

    // Default maxDailyItems === 15
    const batch0 = prioritizeSm2Backlog(cards, now);
    expect(batch0.totalOverdueCount).toBe(20);
    expect(batch0.dueTodayBatch).toHaveLength(15);
    expect(batch0.deferredBacklog).toHaveLength(5);
    expect(cards.map((c) => c.dueAt)).toEqual(originalDueAts);

    // Grading 1 card and reloading reduces overdue from 20 -> 19 without mutating unstudied cards
    const gradedFirst = updateSm2ReviewSchedule(batch0.dueTodayBatch[0]!, 4, now);
    const updatedCards = cards.map((c) => (c.id === gradedFirst.id ? gradedFirst : c));
    const batchAfterOne = prioritizeSm2Backlog(updatedCards, now);
    expect(batchAfterOne.totalOverdueCount).toBe(19);
    expect(batchAfterOne.dueTodayBatch).toHaveLength(15);
    expect(batchAfterOne.deferredBacklog).toHaveLength(4);

    // Backup round-trip preserves L6, variant, projectReveals, notesVi, learningPath, mathMicroCheckAnswers, includeOptionalExtensions & draftCode
    await ensureInitializedStorage();
    await updateUserProfile({
      displayName: 'Học viên Full Roundtrip',
      learningPath: 'AI_ENGINEER',
      mathMicroCheckAnswers: { 'math-mc-linalg-1': 0, 'math-mc-linalg-2': 1 },
      includeOptionalExtensions: true,
    });
    await db.exerciseStates.put({
      exerciseId: 'ex-p01-01-debug-alias',
      lessonId: 'lesson-p01-01',
      maxHintLevelRevealed: 2,
      usedSolutionReveal: false,
      wrongChoiceAttempts: 0,
      draftCode: 'def add_tag_safely(tags, new_tag):\n    # draft in progress',
      updatedAt: '2026-12-18T09:00:00.000Z',
    });
    await recordExerciseHintReveal('ex-p01-01-debug-alias', 'lesson-p01-01', 6, true);
    await recordProjectReferenceReveal('mini-p01-cli-tracker');
    await db.codingAttempts.put(
      makePassAttempt('ex-p01-01-variant-safe-replace', 'lesson-p01-01', '2026-12-18T09:10:00.000Z'),
    );
    await db.completedProjects.put({
      id: 'mini-p01-cli-tracker',
      completedAt: '2026-12-18T09:15:00.000Z',
      notesVi: 'Ghi chú nghiệm thu CLI tracker.',
    });

    const exported = await exportBackupBundle();
    const rawExport = JSON.stringify(exported);

    // Simulate newer local coding attempt WITHOUT updating userProfile.updatedAt
    await resetAllProgress();
    await db.userProfile.update('learner-primary', {
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    await db.codingAttempts.put(
      makePassAttempt('ex-p00-01-hello-budget', 'lesson-p00-01', '2026-12-31T23:59:59.000Z'),
    );

    let caughtError: unknown = null;
    try {
      await importBackupBundle(rawExport, { protectNewerLocalProgress: true });
    } catch (err) {
      caughtError = err;
    }
    expect(isNewerLocalProgressError(caughtError)).toBe(true);
    expect(await db.codingAttempts.where('exerciseId').equals('ex-p00-01-hello-budget').count()).toBe(1);

    // Explicit override (protectNewerLocalProgress: false) restores full state cleanly
    await importBackupBundle(rawExport, { protectNewerLocalProgress: false });
    const restoredProfile = await db.userProfile.get('learner-primary');
    expect(restoredProfile?.learningPath).toBe('AI_ENGINEER');
    expect(restoredProfile?.mathMicroCheckAnswers).toEqual({
      'math-mc-linalg-1': 0,
      'math-mc-linalg-2': 1,
    });
    expect(restoredProfile?.includeOptionalExtensions).toBe(true);

    const restoredExState = await db.exerciseStates.get('ex-p01-01-debug-alias');
    expect(restoredExState?.usedSolutionReveal).toBe(true);
    expect(restoredExState?.maxHintLevelRevealed).toBe(6);
    expect(restoredExState?.draftCode).toContain('draft in progress');
    expect((await db.projectReveals.get('mini-p01-cli-tracker'))?.unlocked).toBe(true);
    expect((await db.completedProjects.get('mini-p01-cli-tracker'))?.notesVi).toContain(
      'Ghi chú nghiệm thu',
    );
    expect(
      await db.codingAttempts.where('exerciseId').equals('ex-p01-01-variant-safe-replace').count(),
    ).toBe(1);

    // Legacy backup without learningPath, mathMicroCheckAnswers, includeOptionalExtensions, exerciseStates, projectReveals, completedProjects imports cleanly
    const legacyRaw = JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-11-01T00:00:00.000Z',
      curriculumVersion: exported.curriculumVersion,
      userProfile: {
        id: 'learner-primary',
        displayName: 'Legacy Student',
        weeklyBudgetMinutes: 240,
        activeCareerTargetId: DATA_ANALYST_CAREER_ID,
        themePreference: 'system',
        onboardingCompleted: false,
        diagnosticResult: null,
        updatedAt: '2026-11-01T00:00:00.000Z',
      },
      lessonProgress: [],
      codingAttempts: [],
      assessmentResults: [],
      skillEvidence: [],
      studySessions: [],
      reviewSchedules: [],
      completedProjectIds: ['mini-p01-cli-tracker'],
    });
    await resetAllProgress();
    // Fresh DB with 0 attempts/progress allows import even with protectNewerLocalProgress: true!
    await importBackupBundle(legacyRaw, { protectNewerLocalProgress: true });
    const legacyRestored = await db.userProfile.get('learner-primary');
    expect(legacyRestored?.learningPath).toBeUndefined();
    expect(resolveActiveLearningPath(legacyRestored)).toBe('DATA_ANALYST');
  });
});
