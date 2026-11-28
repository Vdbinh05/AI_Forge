import { describe, expect, it } from 'vitest';
import { getAssessmentSpec } from '@/lib/content/curriculum';
import { scoreDiagnosticAssessment } from '@/lib/diagnostic/scorer';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';
import {
  aggregateSkillEvidence,
  computeLessonMasteryState,
  gradeAssessmentSubmission,
  updateSm2ReviewSchedule,
} from '@/lib/assessments/mastery';

describe('Diagnostic Scorer Edge Cases & Anti-Bypass Invariants', () => {
  it('computes LOW / MEDIUM / HIGH aiDependencyRisk deterministically and prevents bypass when D3 is 0', () => {
    const diag = getAssessmentSpec('assess-diag-00')!;
    expect(diag.questions).toHaveLength(21);
    const allCorrectButD3Zero: Record<string, unknown> = {
      'diag-d1-1': 0,
      'diag-d1-2': 14,
      'diag-d1-3': 2,
      'diag-d2-1': 2,
      'diag-d2-2': 1,
      'diag-d2-3': 1,
      'diag-d2-4': 3,
      'diag-d3-1': 0, // wrong (correct: 1)
      'diag-d3-3': 0, // wrong (correct: 2)
      'diag-d4-1': 3,
      'diag-d4-2': 1,
      'diag-d5-1': 9,
      'diag-d5-2': 2,
      'diag-d5-3': 8,
      'diag-d5-4': 3,
      'diag-d6-1': 0,
      'diag-d6-2': 1,
      'diag-d6-3': 3,
      'diag-d7-1': 0,
      'diag-d7-2': 2,
    };

    const resHighRisk = scoreDiagnosticAssessment({
      questions: diag.questions,
      answers: allCorrectButD3Zero,
      aiHabitSelfReport: 'frequent',
      durationMinutes: 18,
    });
    // D1=1.0, D2=1.0, D3=0.0 => Phase 1 MUST NOT be SKIP or QUICK_REVIEW
    expect(resHighRisk.domainScores.D1_CPP_LOGIC).toBe(1);
    expect(resHighRisk.domainScores.D2_PY_SYNTAX).toBe(1);
    expect(resHighRisk.domainScores.D3_CODE_REPAIR).toBe(0);
    expect(resHighRisk.placements.D2_PY_SYNTAX).not.toBe('SKIP');
    expect(resHighRisk.placements.D2_PY_SYNTAX).not.toBe('QUICK_REVIEW');
    expect(resHighRisk.placements.D3_CODE_REPAIR).toBe('EXTRA_PRACTICE');
    expect(resHighRisk.aiDependencyRisk).toBe('HIGH');

    const resLowRisk = scoreDiagnosticAssessment({
      questions: diag.questions,
      answers: { ...allCorrectButD3Zero, 'diag-d3-1': 1, 'diag-d3-3': 2 },
      passedCodeQuestionIds: ['diag-d3-2'],
      aiHabitSelfReport: 'never',
      durationMinutes: 15,
    });
    expect(resLowRisk.domainScores.D3_CODE_REPAIR).toBe(1);
    expect(resLowRisk.aiDependencyRisk).toBe('LOW');
    expect(resLowRisk.placements.D2_PY_SYNTAX).toBe('QUICK_REVIEW');
    expect(resLowRisk.placements.D3_CODE_REPAIR).toBe('QUICK_REVIEW');
    expect(resLowRisk.recommendedStartingLessonId).toBe('lesson-p01-09');
  });
});

describe('Adaptive Planner Budget Edge Cases', () => {
  it('never exceeds weekly ceiling or drops below 25m review across 240m/360m/420m budgets and >=15m on 60m budget', () => {
    for (const budget of [240, 300, 360, 420]) {
      const plan = buildAdaptiveSchedule({ diagnostic: null, weeklyBudgetMinutes: budget });
      const violations = plan.weeks.filter((w) => w.totalMinutes > budget || w.reviewMinutes < 25);
      expect(violations).toEqual([]);
    }
    const minPlan = buildAdaptiveSchedule({ diagnostic: null, weeklyBudgetMinutes: 60 });
    expect(minPlan.weeklyCeilingMinutes).toBe(60);
    expect(minPlan.weeks.filter((w) => w.totalMinutes > 60 || w.reviewMinutes < 15)).toEqual([]);
  });

  it('places Phase 2/3/4 EXTRA_PRACTICE drills in their respective target phases instead of dumping them into Week 1', () => {
    const plan = buildAdaptiveSchedule({
      diagnostic: {
        assessmentId: 'assess-diag-00',
        completedAt: '2026-11-28T00:00:00Z',
        durationMinutes: 15,
        domainScores: { D2_PY_SYNTAX: 0, D3_CODE_REPAIR: 0, D4_GIT_CLI: 0, D5_MATH_AI: 0, D6_ML_HYGIENE: 0 },
        aiHabitSelfReport: 'always_generate_first',
        aiDependencyRisk: 'HIGH',
        placements: {
          D1_CPP_LOGIC: 'QUICK_REVIEW',
          D2_PY_SYNTAX: 'EXTRA_PRACTICE',
          D3_CODE_REPAIR: 'EXTRA_PRACTICE',
          D4_GIT_CLI: 'EXTRA_PRACTICE',
          D5_MATH_AI: 'EXTRA_PRACTICE',
          D6_ML_HYGIENE: 'EXTRA_PRACTICE',
          D7_TECH_ENGLISH: 'FULL_STUDY',
        },
        recommendedStartingLessonId: 'lesson-p01-01',
        estimatedCoreWeeks: 14,
      },
      weeklyBudgetMinutes: 420,
    });
    const week1Ids = (plan.weeks[0]?.activities ?? []).map((a) => a.refId);
    expect(week1Ids).not.toContain('drill-p03-vector-grad');
    expect(week1Ids).not.toContain('drill-p04-leakage-audit');
  });
});

describe('Mastery Anti-Gaming, Skill Evidence Isolation & SM-2 Lapses', () => {
  it('requires exam pass + all required independent exercises without L6 reveal to reach MASTERED', () => {
    const attempt1 = {
      id: 'att-1',
      exerciseId: 'ex-1',
      lessonId: 'lesson-p01-01',
      code: 'pass',
      passed: true,
      passedTests: 1,
      totalTests: 1,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 2,
      usedSolutionReveal: false,
      durationMs: 10,
      createdAt: '2026-11-28T00:00:00Z',
    };
    const attempt2Revealed = {
      ...attempt1,
      id: 'att-2',
      exerciseId: 'ex-2',
      maxHintLevelUsed: 6,
      usedSolutionReveal: true,
    };

    // Only 1 of 2 required exercises solved independently -> stays ASSESSMENT_PASSED
    const partial = computeLessonMasteryState({
      viewedAt: '2026-11-28T00:00:00Z',
      completedReading: true,
      attemptsForLesson: [attempt1, attempt2Revealed],
      requiredExerciseIds: ['ex-1', 'ex-2'],
      passedGateAssessment: true,
    });
    expect(partial).toBe('ASSESSMENT_PASSED');

    // Numeric tolerance and failing threshold checks
    const gate = getAssessmentSpec('assess-p01-mastery')!;
    const failOutcome = gradeAssessmentSubmission({
      assessment: gate,
      answers: { 'p01-q1': 0, 'p01-q2': [0], 'p01-q3': -3 },
      passedCodeQuestionIds: [],
    });
    expect(failOutcome.passed).toBe(false);
    expect(failOutcome.score).toBeLessThan(0.8);

    // SM-2 lapse resets interval to 1 and increments lapses
    const lapsed = updateSm2ReviewSchedule(
      {
        id: 'r2',
        itemId: 'vocab-2',
        itemType: 'VOCABULARY',
        titleVi: 'Tensor',
        dueAt: '2026-11-28T00:00:00Z',
        intervalDays: 6,
        easeFactor: 2.5,
        repetitions: 2,
        lapses: 0,
        lastReviewedAt: '2026-11-22T00:00:00Z',
      },
      1,
      new Date('2026-11-28T00:00:00Z'),
    );
    expect(lapsed.intervalDays).toBe(1);
    expect(lapsed.repetitions).toBe(0);
    expect(lapsed.lapses).toBe(1);
  });

  it('does not credit unrelated lesson exercises toward a skill when linkedExerciseIds is specified or empty', () => {
    const unrelatedAttempt = {
      id: 'att-unrelated',
      exerciseId: 'ex-p00-01-hello-budget',
      lessonId: 'lesson-p00-01',
      code: 'pass',
      passed: true,
      passedTests: 3,
      totalTests: 3,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 0,
      usedSolutionReveal: false,
      durationMs: 5,
      createdAt: '2026-11-28T00:00:00Z',
    };

    const ev = aggregateSkillEvidence({
      skillId: 'skill-py-structures',
      attempts: [unrelatedAttempt],
      assessmentResults: [
        {
          id: 'res-p01',
          assessmentId: 'assess-p01-mastery',
          score: 1,
          passed: true,
          examMode: true,
          domainBreakdown: {},
          answers: {},
          completedAt: '2026-11-28T00:00:00Z',
        },
      ],
      completedProjectIds: [],
      linkedExerciseIds: [],
      linkedAssessmentIds: ['assess-p01-mastery'],
      linkedProjectIds: [],
    });
    // Passing an unrelated Phase 0 exercise must NOT inflate skill-py-structures to MASTERED
    expect(ev.masteryState).toBe('ASSESSMENT_PASSED');
  });
});
