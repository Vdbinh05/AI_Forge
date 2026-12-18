import { describe, expect, it } from 'vitest';
import {
  ASSESSMENTS,
  CAREER_TARGETS,
  COURSE_SPEC,
  DETAILED_PROJECTS,
  GLOSSARY,
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  PHASES,
  SOURCES,
  TRACKS,
  WEEKLY_PLAN,
  getExercisesForLesson,
} from '@/lib/content/curriculum';
import {
  loadAllAssessmentsServer,
  loadAllAuthoredLessons,
  loadAllExercises,
  loadAllGlossaryServer,
} from '@/lib/content/serverContent';
import {
  classifyStandardPlacement,
  getAchievableDomainScores,
  scoreDiagnosticAssessment,
} from '@/lib/diagnostic/scorer';
import {
  MATH_STAGE_MICRO_CHECKS,
  evaluateMathStageReadiness,
} from '@/lib/diagnostic/mathReadiness';
import {
  MAX_SM2_INTERVAL_DAYS,
  applyReadingProgress,
  computeLessonMasteryState,
  getVietnamStudyDayKey,
  prioritizeSm2Backlog,
  updateSm2ReviewSchedule,
  validateRubricSelfReview,
} from '@/lib/assessments/mastery';
import {
  buildAdaptiveSchedule,
  resolveActiveLearningPath,
} from '@/lib/scheduling/planner';
import {
  exportBackupBundle,
  importBackupBundle,
} from '@/lib/storage/backup';
import {
  readCurriculumProgress,
} from '@/lib/storage/curriculumProgress';
import { db, ensureInitializedStorage, resetAllProgress } from '@/lib/storage/db';
import {
  createLocalExerciseReceipt,
  createLocalProjectReceipt,
  verifyLocalExerciseReceipt,
  verifyLocalProjectReceipt,
} from '@/lib/code-runner/localReceipt';
import { PyodideRunnerClient, type WorkerLike } from '@/lib/code-runner/pyodideClient';
import { getMissingPrerequisites } from '@/lib/curriculum/prerequisites';
import type { CodingAttempt, DiagnosticResult, ReviewSchedule } from '@/types/domain';

function makeAttempt(
  overrides: Partial<CodingAttempt> & { id: string; exerciseId: string; lessonId: string },
): CodingAttempt {
  return {
    code: 'def f(): return 1',
    passed: true,
    passedTests: 3,
    totalTests: 3,
    stdout: '',
    stderr: '',
    maxHintLevelUsed: 0,
    usedSolutionReveal: false,
    durationMs: 15,
    createdAt: '2026-12-17T08:00:00.000Z',
    ...overrides,
  };
}

describe('Carbon BE Upgrade — Full Regression, Contract, Grader, Mastery, Storage & 60..420m Planner Suite', () => {
  it('1. preserves all FE-BE client/server contracts, deduplicated glossary parity, synced 15 gates & 10 project milestones', () => {
    expect(COURSE_SPEC.weeklyBudgetMinutes).toBe(420);
    expect(PHASES).toHaveLength(15);
    expect(TRACKS.map((t) => t.id)).toEqual([
      'track-core',
      'track-extension',
      'track-a',
      'track-b',
      'track-da',
    ]);
    expect(GRAPH_LESSONS).toHaveLength(135);
    expect(GRAPH_ASSESSMENTS).toHaveLength(15);
    expect(ASSESSMENTS).toHaveLength(15);
    expect(GRAPH_PROJECTS).toHaveLength(10);
    expect(DETAILED_PROJECTS).toHaveLength(10);
    expect(CAREER_TARGETS).toHaveLength(4);
    expect(SOURCES).toHaveLength(50);

    const serverGlossary = loadAllGlossaryServer();
    expect(GLOSSARY).toHaveLength(165);
    expect(new Set(GLOSSARY.map((g) => g.id)).size).toBe(GLOSSARY.length);
    expect(GLOSSARY.length).toBe(serverGlossary.length);

    for (const proj of DETAILED_PROJECTS) {
      expect(proj.milestones.length).toBeGreaterThanOrEqual(3);
      expect(proj.milestones[0]?.titleVi.length ?? 0).toBeGreaterThan(8);
    }

    for (const lid of [
      'lesson-p01-01',
      'lesson-p04-05',
      'lesson-p08-10',
      'lesson-da-02',
      'lesson-dsa-08',
      'lesson-eng-11',
    ]) {
      const exs = getExercisesForLesson(lid);
      expect(exs.length, `${lid} should resolve core + variant exercises`).toBeGreaterThanOrEqual(2);
      expect(exs.some((e) => Boolean(e.variantOfExerciseId)), `${lid} should expose variant`).toBe(
        true,
      );
    }

    const legacySchedule = buildAdaptiveSchedule({
      diagnostic: null,
      weeklyBudgetMinutes: 420,
      completedRefIds: new Set(),
    });
    expect(legacySchedule.learningPath).toBe('AI_ENGINEER');
    expect(legacySchedule.coreWeeksCount).toBe(12);
    expect(legacySchedule.totalWeeksCount).toBe(22);
    expect(legacySchedule.weeks.reduce((s, w) => s + w.totalMinutes, 0)).toBe(
      WEEKLY_PLAN.totalPlannedMinutes,
    );
  });

  it('2. verifies diagnostic thresholds (<0.5, ==0.5, 0.84, ==0.85, >0.85), achievable discrete levels, C++ non-bypass & stage Math micro-checks', () => {
    const diagSpec = loadAllAssessmentsServer().find((a) => a.id === 'assess-diag-00')!;
    const achievable = getAchievableDomainScores(diagSpec.questions);
    expect(achievable.D4_GIT_CLI.achievableScores).toEqual([0, 0.5, 1]);
    expect(achievable.D4_GIT_CLI.canHitExactHalf).toBe(true);
    expect(achievable.D4_GIT_CLI.achievableScores.some((s) => s > 0.5 && s < 0.85)).toBe(false);
    expect(achievable.D1_CPP_LOGIC.achievableScores).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(achievable.D2_PY_SYNTAX.achievableScores).toEqual([0, 0.25, 0.5, 0.75, 1]);

    // Synthetic function-level exact boundary tests right below, at, and above 0.5 and 0.85
    const synthetic20Q = Array.from({ length: 20 }, (_, i) => ({
      id: `syn-q-${i}`,
      domain: 'D5_MATH_AI',
      type: 'SINGLE_CHOICE' as const,
      promptMarkdownVi: `Q${i}`,
      optionsVi: ['A', 'B'],
      correctIndex: 1,
      explanationVi: 'E',
      points: 1,
    }));
    // Function-level boundary checks right below, at, and above 0.5 and 0.85
    expect(classifyStandardPlacement(0.49)).toBe('EXTRA_PRACTICE');
    expect(classifyStandardPlacement(0.5)).toBe('FULL_STUDY');
    expect(classifyStandardPlacement(0.51)).toBe('FULL_STUDY');
    expect(classifyStandardPlacement(0.84)).toBe('FULL_STUDY');
    expect(classifyStandardPlacement(0.85)).toBe('QUICK_REVIEW');
    expect(classifyStandardPlacement(0.86)).toBe('QUICK_REVIEW');

    const makeSynAns = (correctCount: number) =>
      Object.fromEntries(
        Array.from({ length: 20 }, (_, i) => [`syn-q-${i}`, i < correctCount ? 1 : 0]),
      );
    expect(
      scoreDiagnosticAssessment({
        questions: synthetic20Q,
        answers: makeSynAns(9),
        aiHabitSelfReport: 'RARELY',
        durationMinutes: 15,
      }).placements.D5_MATH_AI,
    ).toBe('EXTRA_PRACTICE'); // 9/20 = 0.45
    expect(
      scoreDiagnosticAssessment({
        questions: synthetic20Q,
        answers: makeSynAns(10),
        aiHabitSelfReport: 'RARELY',
        durationMinutes: 15,
      }).placements.D5_MATH_AI,
    ).toBe('FULL_STUDY'); // 10/20 = 0.50
    expect(
      scoreDiagnosticAssessment({
        questions: synthetic20Q,
        answers: makeSynAns(17),
        aiHabitSelfReport: 'RARELY',
        durationMinutes: 15,
      }).placements.D5_MATH_AI,
    ).toBe('QUICK_REVIEW'); // 17/20 = 0.85

    // Integration: C++ D1 = 1.0 with weak D2/D3 NEVER bypasses Phase 1 fundamentals
    const cppStrongPythonWeak = scoreDiagnosticAssessment({
      questions: diagSpec.questions,
      answers: {
        'diag-d1-1': 0,
        'diag-d1-2': 14,
        'diag-d1-3': 2,
      },
      aiHabitSelfReport: 'SOMETIMES',
      durationMinutes: 20,
    });
    expect(cppStrongPythonWeak.domainScores.D1_CPP_LOGIC).toBe(1);
    expect(cppStrongPythonWeak.domainScores.D2_PY_SYNTAX).toBe(0);
    expect(cppStrongPythonWeak.placements.D2_PY_SYNTAX).toBe('EXTRA_PRACTICE');
    expect(cppStrongPythonWeak.recommendedStartingLessonId).toBe('lesson-p01-01');

    // Stage-specific Math micro-checks (6 items across 3 stages: MATH_LINALG, MATH_CALCULUS, MATH_PROB_STATS)
    expect(MATH_STAGE_MICRO_CHECKS).toHaveLength(6);
    const allMathPassAnswers: Record<string, unknown> = {};
    for (const q of MATH_STAGE_MICRO_CHECKS) {
      allMathPassAnswers[q.id] = q.type === 'NUMERIC' ? q.numericAnswer : q.correctIndex;
    }
    const mathPass = evaluateMathStageReadiness({ microCheckAnswers: allMathPassAnswers });
    expect(mathPass.requiredRemedials).toHaveLength(0);
    expect(mathPass.canFastTrackTheory).toEqual({ MATH_LINALG: true, MATH_CALCULUS: true, MATH_PROB_STATS: true });

    const calcQuestionId = MATH_STAGE_MICRO_CHECKS.find((q) => q.stage === 'MATH_CALCULUS')!.id;
    const calcOnlyFail = { ...allMathPassAnswers, [calcQuestionId]: -999 };
    const mathPartial = evaluateMathStageReadiness({ microCheckAnswers: calcOnlyFail });
    expect(mathPartial.requiredRemedials.map((r) => r.stage)).toEqual(['MATH_CALCULUS']);
    expect(mathPartial.requiredRemedials[0]?.activity.minutes).toBe(30);
    expect(mathPartial.canFastTrackTheory).toEqual({ MATH_LINALG: true, MATH_CALCULUS: false, MATH_PROB_STATS: true });
  });

  it('3. enforces 6-state mastery, 100% variant redemption across all 135 active lessons, and live overdue REVIEW_NEEDED transitions', async () => {
    const allLessons = Object.values(loadAllAuthoredLessons());
    const allExercises = loadAllExercises();
    expect(allLessons).toHaveLength(135);

    const exByLesson = new Map<string, typeof allExercises>();
    for (const ex of allExercises) {
      const bucket = exByLesson.get(ex.lessonId) ?? [];
      bucket.push(ex);
      exByLesson.set(ex.lessonId, bucket);
    }

    expect(
      computeLessonMasteryState({
        viewedAt: '2026-12-17T01:00:00.000Z',
        completedReading: true,
        attemptsForLesson: [],
        requiredExerciseIds: ['ex-core'],
        passedGateAssessment: true,
      }),
    ).toBe('ASSESSMENT_PASSED');

    for (const lesson of allLessons) {
      const lExs = exByLesson.get(lesson.id) ?? [];
      const coreIds = [lesson.guidedPracticeExerciseId, ...lesson.independentPracticeExerciseIds];
      const variantsByOrig: Record<string, string[]> = {};
      for (const ex of lExs) {
        if (ex.variantOfExerciseId) {
          variantsByOrig[ex.variantOfExerciseId] = [
            ...(variantsByOrig[ex.variantOfExerciseId] ?? []),
            ex.id,
          ];
        }
      }
      const variantEx = lExs.find((e) => Boolean(e.variantOfExerciseId));
      expect(variantEx, `${lesson.id} must have a variant`).toBeDefined();

      const taintedId = variantEx!.variantOfExerciseId!;
      const baseAttempts: CodingAttempt[] = coreIds.map((cid, i) =>
        makeAttempt({
          id: `att-${lesson.id}-${i}`,
          exerciseId: cid,
          lessonId: lesson.id,
          maxHintLevelUsed: cid === taintedId ? 6 : 0,
          usedSolutionReveal: cid === taintedId,
        }),
      );

      const blockedState = computeLessonMasteryState({
        viewedAt: '2026-12-17T01:00:00.000Z',
        completedReading: true,
        attemptsForLesson: baseAttempts,
        requiredExerciseIds: coreIds,
        passedGateAssessment: true,
        variantsByOriginal: variantsByOrig,
      });
      expect(blockedState, `${lesson.id} should be capped at ASSESSMENT_PASSED on L6 reveal`).toBe(
        'ASSESSMENT_PASSED',
      );

      const redeemedAttempts: CodingAttempt[] = [
        ...baseAttempts,
        makeAttempt({
          id: `att-${lesson.id}-var`,
          exerciseId: variantEx!.id,
          lessonId: lesson.id,
          maxHintLevelUsed: 2,
          usedSolutionReveal: false,
        }),
      ];
      const masteredState = computeLessonMasteryState({
        viewedAt: '2026-12-17T01:00:00.000Z',
        completedReading: true,
        attemptsForLesson: redeemedAttempts,
        requiredExerciseIds: coreIds,
        passedGateAssessment: true,
        variantsByOriginal: variantsByOrig,
      });
      expect(masteredState, `${lesson.id} should recover to MASTERED via ${variantEx!.id}`).toBe(
        'MASTERED',
      );

      const overdueState = computeLessonMasteryState({
        viewedAt: '2026-12-17T01:00:00.000Z',
        completedReading: true,
        attemptsForLesson: redeemedAttempts,
        requiredExerciseIds: coreIds,
        passedGateAssessment: true,
        hasOverdueReview: true,
        variantsByOriginal: variantsByOrig,
      });
      expect(overdueState).toBe('REVIEW_NEEDED');
    }

    await resetAllProgress();
    await ensureInitializedStorage();
    await db.lessonProgress.put(applyReadingProgress(undefined, 'lesson-p01-01', true));
    const authoredMap = loadAllAuthoredLessons();
    for (const lid of [
      'lesson-p00-01',
      ...Array.from({ length: 16 }, (_, i) => `lesson-p01-${String(i + 1).padStart(2, '0')}`),
    ]) {
      const lObj = authoredMap[lid]!;
      const cIds = [lObj.guidedPracticeExerciseId, ...lObj.independentPracticeExerciseIds];
      for (const [idx, eid] of cIds.entries()) {
        await db.codingAttempts.put(
          makeAttempt({
            id: `live-${lid}-${idx}`,
            exerciseId: eid,
            lessonId: lid,
          }),
        );
      }
    }
    const p1Proj = DETAILED_PROJECTS.find((p) => p.id === 'mini-p01-cli-tracker')!;
    for (const m of p1Proj.milestones) {
      await db.projectMilestones.put({
        id: `mini-p01-cli-tracker::${m.id}`,
        projectId: 'mini-p01-cli-tracker',
        milestoneId: m.id,
        completed: true,
        completedAt: '2026-12-01T00:00:00.000Z',
      });
    }
    await db.completedProjects.put({
      id: 'mini-p01-cli-tracker',
      completedAt: '2026-12-01T00:00:00.000Z',
      notesVi: 'Completed CLI tracker',
    });
    const p01Gate = loadAllAssessmentsServer().find((a) => a.id === 'assess-p01-mastery')!;
    const p01Ans: Record<string, unknown> = {};
    for (const q of p01Gate.questions) {
      if (q.type === 'SINGLE_CHOICE') p01Ans[q.id] = q.correctIndex;
      else if (q.type === 'MULTI_SELECT') p01Ans[q.id] = q.correctIndices;
      else if (q.type === 'NUMERIC') p01Ans[q.id] = q.numericAnswer;
      else if (q.type === 'CODE_DEBUG') p01Ans[q.id] = q.referenceSolution;
      else if (q.type === 'RUBRIC_SELF_REVIEW') {
        p01Ans[q.id] =
          'Trong Python biến là tham chiếu tới đối tượng nên dùng list rỗng làm giá trị mặc định trong hàm sẽ bị chia sẻ trạng thái qua các lần gọi; cần đặt mặc định là None rồi kiểm tra bằng toán tử is None để không nuốt nhầm giá trị 0 hoặc danh sách rỗng hợp lệ.';
      }
    }
    await db.assessmentResults.bulkPut([
      {
        id: 'ar-diag-00',
        assessmentId: 'assess-diag-00',
        score: 0.8,
        passed: true,
        examMode: true,
        domainBreakdown: {},
        answers: {},
        completedAt: '2026-11-30T00:00:00.000Z',
      },
      {
        id: 'ar-p01-mastery',
        assessmentId: 'assess-p01-mastery',
        score: 1,
        passed: true,
        examMode: true,
        domainBreakdown: {},
        answers: p01Ans,
        completedAt: '2026-12-01T00:00:00.000Z',
      },
    ]);
    await db.reviewSchedules.put({
      id: 'rev-p01-01',
      itemId: 'lesson-p01-01',
      itemType: 'LESSON',
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: 0,
      dueAt: '2020-01-01T00:00:00.000Z',
      lastReviewedAt: '2019-12-31T00:00:00.000Z',
    });
    const liveCurr = await readCurriculumProgress();
    const liveP01 = liveCurr.officialLessonProgress.find((lp) => lp.lessonId === 'lesson-p01-01');
    expect(liveP01?.masteryState).toBe('REVIEW_NEEDED');
  });

  it('4. hardens SM-2 spaced repetition across Vietnam UTC+7 midnight, duplicate same-day taps, lapses, 180-day cap & 50-item backlog batching', () => {
    const beforeVnMidnight = new Date('2026-12-17T16:59:00.000Z'); // 23:59 ICT Dec 17
    const twentySecLaterSameVnDay = new Date('2026-12-17T16:59:30.000Z'); // 23:59:30 ICT Dec 17
    const afterVnMidnight = new Date('2026-12-17T17:01:00.000Z'); // 00:01 ICT Dec 18

    expect(getVietnamStudyDayKey(beforeVnMidnight)).toBe('2026-12-17');
    expect(getVietnamStudyDayKey(afterVnMidnight)).toBe('2026-12-18');

    const seed: ReviewSchedule = {
      id: 'rev-da-02',
      itemId: 'lesson-da-02',
      itemType: 'LESSON',
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueAt: beforeVnMidnight.toISOString(),
      lastReviewedAt: null,
    };
    const first = updateSm2ReviewSchedule(seed, 4, beforeVnMidnight);
    expect(first.repetitions).toBe(1);
    expect(first.intervalDays).toBe(1);

    // Duplicate positive tap on the same Vietnam calendar day MUST NOT double-increment
    const dupSameDay = updateSm2ReviewSchedule(first, 5, twentySecLaterSameVnDay);
    expect(dupSameDay.repetitions).toBe(1);
    expect(dupSameDay.intervalDays).toBe(1);

    // Next Vietnam day -> rep 2, interval 6 days
    const nextVnDay = updateSm2ReviewSchedule(dupSameDay, 4, afterVnMidnight);
    expect(nextVnDay.repetitions).toBe(2);
    expect(nextVnDay.intervalDays).toBe(6);

    let cur: ReviewSchedule = nextVnDay;
    for (let d = 1; d <= 10; d++) {
      cur = updateSm2ReviewSchedule(
        cur,
        5,
        new Date(afterVnMidnight.getTime() + d * 200 * 86_400_000),
      );
    }
    expect(cur.intervalDays).toBeLessThanOrEqual(MAX_SM2_INTERVAL_DAYS);

    const lapsed = updateSm2ReviewSchedule(cur, 1, new Date('2035-01-02T03:00:00.000Z'));
    expect(lapsed.repetitions).toBe(0);
    expect(lapsed.intervalDays).toBe(1);
    expect(lapsed.lapses).toBeGreaterThanOrEqual(1);

    const backlog: ReviewSchedule[] = Array.from({ length: 50 }, (_, idx) => ({
      id: `rev-${idx}`,
      itemId: `lesson-p01-${String((idx % 16) + 1).padStart(2, '0')}`,
      itemType: 'LESSON',
      intervalDays: (idx % 10) + 1,
      easeFactor: 2.5,
      repetitions: 2,
      lapses: idx % 3,
      dueAt: new Date(Date.UTC(2026, 11, 1 + (idx % 10))).toISOString(),
      lastReviewedAt: '2026-11-25T00:00:00.000Z',
    }));
    const batch = prioritizeSm2Backlog(backlog, new Date('2026-12-17T10:00:00.000Z'), 8);
    expect(batch.totalOverdueCount).toBe(50);
    expect(batch.dueTodayBatch).toHaveLength(8);
    expect(batch.deferredBacklog).toHaveLength(42);
  });

  it('5. distinguishes correct vs negated/misconception answers in RUBRIC_SELF_REVIEW across ML, SQL Fan-out & A/B Peeking', () => {
    const assessments = loadAllAssessmentsServer();
    const p04Rubric = assessments
      .find((a) => a.id === 'assess-p04-mastery')!
      .questions.find((q) => q.type === 'RUBRIC_SELF_REVIEW')!;
    const daRubric = assessments
      .find((a) => a.id === 'assess-da-mastery')!
      .questions.find((q) => q.type === 'RUBRIC_SELF_REVIEW')!;

    expect(
      validateRubricSelfReview(
        'Chúng ta không nên fit StandardScaler trước khi chia tập vì làm lộ thống kê tập kiểm thử gây data leakage; bắt buộc chia tập trước rồi chỉ fit trên tập huấn luyện và gọi transform cho validation cùng test, kết hợp dùng PR-AUC hoặc F1 thay vì chỉ nhìn accuracy khi dữ liệu lệch lớp.',
        p04Rubric,
      ),
    ).toBe(true);
    expect(
      validateRubricSelfReview(
        'Chúng ta nên fit StandardScaler trước khi chia tập để thống kê ổn định hơn rồi chỉ cần dùng accuracy trên tập dữ liệu mất cân bằng 99:1 là đủ.',
        p04Rubric,
      ),
    ).toBe(false);

    expect(
      validateRubricSelfReview(
        'Không được JOIN trực tiếp bảng orders với order_items rồi SUM phí ship vì quan hệ 1-to-N gây fan-out nhân bản dòng đơn hàng theo số món lẻ, do đó cần gom trước từng bảng con bằng CTE về đúng grain order_id. Bên cạnh đó, dừng sớm A/B test ngay ngày đầu khi mới peeking thấy p < 0.05 lúc chưa đạt cỡ mẫu thiết kế sẽ làm phình tỷ lệ dương tính giả nên phải kiểm tra SRM, đợi đủ mẫu và theo dõi guardrail hoàn hàng.',
        daRubric,
      ),
    ).toBe(true);
    expect(
      validateRubricSelfReview(
        'Nên dừng sớm A/B test ngay khi thấy p < 0.05 ở ngày đầu để tiết kiệm thời gian dù chưa đủ cỡ mẫu thiết kế và JOIN 1-N rồi SUM trực tiếp phí vận chuyển là đúng.',
        daRubric,
      ),
    ).toBe(false);
  });

  it('6. verifies backup round-trip (completedProjects notesVi + learningPath), atomic rollback, protectNewerLocalProgress, CRLF receipts & stale worker rejection', async () => {
    await resetAllProgress();
    const { profile } = await ensureInitializedStorage();
    await db.userProfile.put({
      ...profile,
      displayName: 'Bình CNTT Năm 3',
      weeklyBudgetMinutes: 300,
      activeCareerTargetId: 'career-da-intern',
      learningPath: 'DATA_ANALYST',
      onboardingCompleted: true,
      updatedAt: '2026-12-17T09:00:00.000Z',
    });
    await db.completedProjects.put({
      id: 'proj-4-da-ecommerce',
      completedAt: '2026-12-17T09:30:00.000Z',
      notesVi: 'Đã đối soát sạch lỗi JOIN 1-N fan-out & viết Decision Memo tiếng Việt có dấu.',
    });

    const bundleObj = await exportBackupBundle();
    const jsonStr = JSON.stringify(bundleObj);
    await resetAllProgress();
    await importBackupBundle(jsonStr);

    const restoredProj = await db.completedProjects.get('proj-4-da-ecommerce');
    const restoredProf = await db.userProfile.get('learner-primary');
    expect(restoredProj?.notesVi).toContain('Decision Memo tiếng Việt có dấu');
    expect(restoredProf?.learningPath).toBe('DATA_ANALYST');

    // Atomic rollback on future schemaVersion: throws BackupExportBundle error AND keeps existing DB untouched
    await expect(importBackupBundle(JSON.stringify({ schemaVersion: 999 }))).rejects.toThrow(
      /BackupExportBundle/i,
    );
    expect((await db.completedProjects.get('proj-4-da-ecommerce'))?.notesVi).toContain(
      'Decision Memo',
    );

    // protectNewerLocalProgress refuses overwriting newer local profile when enabled
    await db.userProfile.update('learner-primary', {
      updatedAt: '2026-12-30T00:00:00.000Z',
    });
    await db.lessonProgress.put({
      lessonId: 'lesson-da-01',
      masteryState: 'LEARNING',
      viewedAt: '2026-12-30T00:00:00.000Z',
      completedReading: true,
      bookmarked: false,
      noteMarkdown: 'Newer local note',
      passedExerciseIds: [],
      independentSolveExerciseIds: [],
      lastScore: null,
      updatedAt: '2026-12-30T00:00:00.000Z',
    });
    await expect(
      importBackupBundle(jsonStr, { protectNewerLocalProgress: true }),
    ).rejects.toThrow(/mới hơn/i);
    expect((await db.lessonProgress.get('lesson-da-01'))?.noteMarkdown).toBe('Newer local note');

    // CRLF vs CR vs LF localReceipt equivalence
    const lfCode = 'def clean(x):\n    return x.strip()\n';
    const crlfCode = 'def clean(x):\r\n    return x.strip()\r\n';
    const crCode = 'def clean(x):\r    return x.strip()\r';
    const receipt = createLocalExerciseReceipt({
      exerciseId: 'ex-da-01-coldstart-order-audit',
      code: crlfCode,
      passedTests: 3,
      totalTests: 3,
      mutantsVerified: true,
    });
    expect(verifyLocalExerciseReceipt(receipt, 'ex-da-01-coldstart-order-audit', lfCode).valid).toBe(
      true,
    );
    expect(verifyLocalExerciseReceipt(receipt, 'ex-da-01-coldstart-order-audit', crCode).valid).toBe(
      true,
    );
    expect(verifyLocalExerciseReceipt(receipt, 'ex-da-02-debug-sql-fanout', lfCode).valid).toBe(
      false,
    );

    const projReceipt = createLocalProjectReceipt({
      projectId: 'proj-4-da-ecommerce',
      filesDigestSource: 'FILE:analytics_pipeline.py\r\ndef custom_impl(): return 42\r\n',
      ranTests: 6,
      skippedTests: 0,
    });
    expect(verifyLocalProjectReceipt(projReceipt, 'proj-4-da-ecommerce').valid).toBe(true);

    // Stale worker response from a terminated worker instance MUST NOT corrupt the newly spawned worker
    const createdWorkers: Array<WorkerLike & { emit: (data: unknown) => void }> = [];
    const client = new PyodideRunnerClient(() => {
      const msgListeners = new Set<(e: MessageEvent) => void>();
      const w: WorkerLike & { emit: (data: unknown) => void } = {
        addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
          if (type === 'message' && typeof listener === 'function') {
            msgListeners.add(listener as (e: MessageEvent) => void);
          }
        },
        removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
          if (type === 'message' && typeof listener === 'function') {
            msgListeners.delete(listener as (e: MessageEvent) => void);
          }
        },
        postMessage(msg: unknown) {
          const m = msg as { requestId?: string; id?: string; code?: string };
          const rid = m.requestId ?? m.id ?? '';
          if ((m.code ?? '').includes('FAST_JOB')) {
            queueMicrotask(() => {
              for (const fn of msgListeners) {
                fn({
                  data: {
                    requestId: rid,
                    id: rid,
                    type: 'RESULT',
                    ok: true,
                    stdout: 'FRESH_OK',
                    stderr: '',
                    durationMs: 2,
                    testResults: [],
                  },
                } as MessageEvent);
              }
            });
          }
        },
        terminate() {
          // Keep listeners alive intentionally to simulate late macrotask arrival after terminate()
        },
        emit(data: unknown) {
          for (const fn of msgListeners) {
            fn({ data } as MessageEvent);
          }
        },
      };
      createdWorkers.push(w);
      return w;
    });

    const timedOut = await client.run({ code: 'while True: pass', timeoutMs: 20 });
    expect(timedOut.status).toBe('timeout');
    const staleWorker = createdWorkers[0]!;

    const freshPromise = client.run({ code: 'print("FAST_JOB")', timeoutMs: 1000 });
    staleWorker.emit({
      requestId: 'py-req-2',
      id: 'py-req-2',
      type: 'RESULT',
      ok: false,
      stdout: 'STALE_CORRUPTION',
      stderr: 'Boom',
      durationMs: 999,
      testResults: [],
    });
    const freshRes = await freshPromise;
    expect(freshRes.status).toBe('completed');
    expect(freshRes.stdout).toBe('FRESH_OK');
  });

  it('7. exhaustively verifies buildAdaptiveSchedule across all 361 integer budgets (60..420 min/wk), 4 learner profiles & mid-course switches', () => {
    const diagSpec = loadAllAssessmentsServer().find((a) => a.id === 'assess-diag-00')!;

    const profile1CppHighPyWeak: DiagnosticResult = scoreDiagnosticAssessment({
      questions: diagSpec.questions,
      answers: {
        'diag-d1-1': 0,
        'diag-d1-2': 14,
        'diag-d1-3': 2,
        'diag-d5-1': 9,
        'diag-d5-2': 1,
      },
      aiHabitSelfReport: 'RARELY',
      durationMinutes: 18,
    });
    const profile2PyGoodMlWeak: DiagnosticResult = {
      completedAt: '2026-12-17T00:00:00.000Z',
      overallScore: 0.72,
      domainScores: {
        D1_CPP_LOGIC: 0.8,
        D2_PY_SYNTAX: 0.9,
        D3_CODE_REPAIR: 0.9,
        D4_GIT_CLI: 1.0,
        D5_MATH_AI: 0.75,
        D6_ML_HYGIENE: 0.33,
        D7_TECH_ENGLISH: 0.5,
      },
      placements: {
        D1_CPP_LOGIC: 'NORMAL',
        D2_PY_SYNTAX: 'QUICK_REVIEW',
        D3_CODE_REPAIR: 'QUICK_REVIEW',
        D4_GIT_CLI: 'QUICK_REVIEW',
        D5_MATH_AI: 'NORMAL',
        D6_ML_HYGIENE: 'EXTRA_PRACTICE',
        D7_TECH_ENGLISH: 'NORMAL',
      },
      recommendedStartingLessonId: 'lesson-p01-09',
      rationaleVi: ['Python đạt QUICK_REVIEW, cần bổ sung ML Hygiene.'],
    };
    const profile3DaWeakJoinStats: DiagnosticResult = {
      completedAt: '2026-12-17T00:00:00.000Z',
      overallScore: 0.55,
      domainScores: {
        D1_CPP_LOGIC: 0.8,
        D2_PY_SYNTAX: 0.75,
        D3_CODE_REPAIR: 0.67,
        D4_GIT_CLI: 0.5,
        D5_MATH_AI: 0.25,
        D6_ML_HYGIENE: 0.33,
        D7_TECH_ENGLISH: 0.5,
      },
      placements: {
        D1_CPP_LOGIC: 'NORMAL',
        D2_PY_SYNTAX: 'NORMAL',
        D3_CODE_REPAIR: 'NORMAL',
        D4_GIT_CLI: 'NORMAL',
        D5_MATH_AI: 'EXTRA_PRACTICE',
        D6_ML_HYGIENE: 'EXTRA_PRACTICE',
        D7_TECH_ENGLISH: 'NORMAL',
      },
      recommendedStartingLessonId: 'lesson-p01-01',
      rationaleVi: ['Chọn DA, cần bài bù JOIN/Grain và Thống kê A/B.'],
    };

    expect(
      buildAdaptiveSchedule({ diagnostic: null, weeklyBudgetMinutes: Number.NaN })
        .weeklyCeilingMinutes,
    ).toBe(420);
    expect(
      buildAdaptiveSchedule({ diagnostic: null, weeklyBudgetMinutes: -50 }).weeklyCeilingMinutes,
    ).toBe(60);
    expect(
      buildAdaptiveSchedule({ diagnostic: null, weeklyBudgetMinutes: 9999 }).weeklyCeilingMinutes,
    ).toBe(420);
    expect(resolveActiveLearningPath({ activeCareerTargetId: 'career-da-intern' })).toBe(
      'DATA_ANALYST',
    );

    for (let budget = 60; budget <= 420; budget += 1) {
      const aiSched = buildAdaptiveSchedule({
        diagnostic: budget % 2 === 0 ? profile1CppHighPyWeak : profile2PyGoodMlWeak,
        weeklyBudgetMinutes: budget,
      });
      const daSched = buildAdaptiveSchedule({
        diagnostic: profile3DaWeakJoinStats,
        weeklyBudgetMinutes: budget,
        learningPath: 'DATA_ANALYST',
      });

      for (const sched of [aiSched, daSched]) {
        const minExpectedRev = budget >= 120 ? 25 : 15;
        const partTracker = new Map<string, { lastPart: number; sumMinutes: number }>();

        for (const wk of sched.weeks) {
          expect(wk.totalMinutes, `budget=${budget} w=${wk.week}`).toBeLessThanOrEqual(budget);
          expect(wk.totalMinutes).toBeGreaterThan(0);
          expect(wk.reviewMinutes).toBeGreaterThanOrEqual(minExpectedRev);

          for (const act of wk.activities) {
            expect(act.minutes).toBeGreaterThan(0);
            const partMatch = act.refId.match(/^(.+)__part(\d+)$/);
            if (partMatch) {
              const baseId = partMatch[1]!;
              const pNum = Number(partMatch[2]!);
              const prev = partTracker.get(baseId) ?? { lastPart: 0, sumMinutes: 0 };
              expect(pNum, `Part continuity for ${baseId} at budget=${budget}`).toBe(
                prev.lastPart + 1,
              );
              prev.lastPart = pNum;
              prev.sumMinutes += act.minutes;
              partTracker.set(baseId, prev);
            }
          }
        }

        for (const [baseId, info] of partTracker.entries()) {
          const node =
            GRAPH_LESSONS.find((l) => l.id === baseId) ??
            GRAPH_ASSESSMENTS.find((a) => a.id === baseId) ??
            GRAPH_PROJECTS.find((p) => p.id === baseId);
          if (node) {
            expect(info.sumMinutes, `Split minutes conservation for ${baseId} at budget=${budget}`).toBe(
              node.estMinutes,
            );
          }
        }
      }
    }

    // Mid-course switch AI_ENGINEER -> DATA_ANALYST & 420 -> 60 -> 300 reuses 100% of completed Phase 0-2 foundation
    const sharedCompleted = new Set<string>([
      'lesson-p00-01',
      'assess-diag-00',
      ...Array.from({ length: 16 }, (_, i) => `lesson-p01-${String(i + 1).padStart(2, '0')}`),
      'mini-p01-cli-tracker',
      'assess-p01-mastery',
      ...Array.from({ length: 10 }, (_, i) => `lesson-p02-${String(i + 1).padStart(2, '0')}`),
      'mini-p02-data-cleaner',
      'assess-p02-mastery',
    ]);
    const switchedToDaAt60 = buildAdaptiveSchedule({
      diagnostic: profile3DaWeakJoinStats,
      weeklyBudgetMinutes: 60,
      completedRefIds: sharedCompleted,
      learningPath: 'DATA_ANALYST',
    });
    const switchedToDaAt300 = buildAdaptiveSchedule({
      diagnostic: profile3DaWeakJoinStats,
      weeklyBudgetMinutes: 300,
      completedRefIds: sharedCompleted,
      learningPath: 'DATA_ANALYST',
    });
    expect(['lesson-eng-01', 'lesson-da-01']).toContain(switchedToDaAt60.nextRecommendedRefId);
    expect(getMissingPrerequisites('lesson-da-01', sharedCompleted)).toEqual([]);
    expect(
      switchedToDaAt300.weeks.some((w) =>
        w.activities.some(
          (a) => a.refId.startsWith('lesson-p05-') || a.refId.startsWith('lesson-p09-'),
        ),
      ),
    ).toBe(false);
  });
});
