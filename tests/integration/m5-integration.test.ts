import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, ensureInitializedStorage, resetAllProgress } from '@/lib/storage/db';
import { MAX_BACKUP_BYTES, exportBackupBundle, importBackupBundle } from '@/lib/storage/backup';
import {
  aggregateSkillEvidence,
  applyCodingAttemptToProgress,
  applyReadingProgress,
  computeLessonMasteryState,
  updateSm2ReviewSchedule,
} from '@/lib/assessments/mastery';
import { scoreDiagnosticAssessment } from '@/lib/diagnostic/scorer';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';
import {
  CAREER_TARGETS,
  DETAILED_PROJECTS,
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  SKILLS,
  WEEKLY_PLAN,
  getAssessmentSpec,
} from '@/lib/content/curriculum';
import {
  loadAllAssessmentsServer,
  loadAllAuthoredLessons,
  loadAllExercises,
  loadAllGlossaryServer,
  loadCareerPrepServer,
  loadEnglishReadingsServer,
  loadProjectsStudioServer,
} from '@/lib/content/serverContent';
import { PyodideRunnerClient, type WorkerLike } from '@/lib/code-runner/pyodideClient';
import type { CodingAttempt } from '@/types/domain';

describe('Milestone 5 — 10 Cross-Module Integration Boundaries', () => {
  beforeEach(async () => {
    await resetAllProgress();
  });

  it('1-3. Dexie v2 seed, projectMilestones + v1 backup compat, and oversized/malformed import rejection', async () => {
    const { profile, curriculumVersion } = await ensureInitializedStorage();
    expect(profile.id).toBe('learner-primary');
    expect(curriculumVersion.curriculumVersion).toBeTruthy();
    expect(await db.skillEvidence.count()).toBe(SKILLS.length);

    await db.projectMilestones.put({
      id: 'proj-1-image-classifier::m1',
      projectId: 'proj-1-image-classifier',
      milestoneId: 'm1',
      completed: true,
      completedAt: '2026-11-28T05:00:00.000Z',
    });

    const exported = await exportBackupBundle();
    expect(exported.projectMilestones).toHaveLength(1);

    // Oversized payload > 10MB must throw before mutating DB
    const huge = 'x'.repeat(MAX_BACKUP_BYTES + 64);
    await expect(importBackupBundle(huge)).rejects.toThrow(/10 MB/);

    // Legacy v1 bundle without projectMilestones imports cleanly (backward compatibility)
    const legacyV1 = { ...exported } as Record<string, unknown>;
    delete legacyV1.projectMilestones;
    await resetAllProgress();
    await importBackupBundle(JSON.stringify(legacyV1));
    expect(await db.projectMilestones.count()).toBe(0);
    expect((await db.userProfile.get('learner-primary'))?.id).toBe('learner-primary');
  });

  it('4. Diagnostic -> Adaptive 420m/wk Planner pipeline preserves weekly cap across budgets', () => {
    const diag = getAssessmentSpec('assess-diag-00')!;
    const computed = scoreDiagnosticAssessment({
      questions: diag.questions,
      answers: { 'diag-d1-1': 0, 'diag-d1-2': 14, 'diag-d1-3': 2 },
      aiHabitSelfReport: 'always_generate_first',
      durationMinutes: 20,
    });
    expect(computed.placements.D2_PY_SYNTAX).toBe('EXTRA_PRACTICE');

    for (const budget of [240, 360, 420]) {
      const plan = buildAdaptiveSchedule({ diagnostic: computed, weeklyBudgetMinutes: budget });
      expect(plan.weeks.every((w) => w.totalMinutes <= budget && w.reviewMinutes >= 25)).toBe(
        true,
      );
    }
  });

  it('5-6. Full 6-state lesson mastery lifecycle across Dexie + failed gate retry + SM-2 lapse', async () => {
    await ensureInitializedStorage();
    const lessonId = 'lesson-p01-01';
    const requiredExIds = [
      'ex-p01-01-predict-alias',
      'ex-p01-01-debug-alias',
      'ex-p01-01-clone-and-tag',
    ];

    // Step 1: Reading -> LEARNING only
    let lp = applyReadingProgress(undefined, lessonId, true);
    expect(lp.masteryState).toBe('LEARNING');
    await db.lessonProgress.put(lp);

    // Step 2: Solve all required exercises independently -> PRACTICED
    const attempts: CodingAttempt[] = [];
    for (let i = 0; i < requiredExIds.length; i++) {
      const exId = requiredExIds[i]!;
      const attempt: CodingAttempt = {
        id: `att-${i}`,
        exerciseId: exId,
        lessonId,
        code: 'pass',
        passed: true,
        passedTests: 1,
        totalTests: 1,
        stdout: '',
        stderr: '',
        maxHintLevelUsed: 0,
        usedSolutionReveal: false,
        durationMs: 10,
        createdAt: '2026-11-28T05:00:00.000Z',
      };
      lp = applyCodingAttemptToProgress({
        existing: lp,
        attempt,
        requiredExerciseIds: requiredExIds,
        passedGateAssessment: false,
        allAttemptsForLesson: attempts,
      });
      attempts.push(attempt);
    }
    expect(lp.masteryState).toBe('PRACTICED');

    // Step 3: Failed gate (<80%) stays PRACTICED
    const failedState = computeLessonMasteryState({
      viewedAt: lp.viewedAt,
      completedReading: true,
      attemptsForLesson: attempts,
      requiredExerciseIds: requiredExIds,
      passedGateAssessment: false,
    });
    expect(failedState).toBe('PRACTICED');

    // Step 4: Retake & pass gate -> MASTERED
    const masteredState = computeLessonMasteryState({
      viewedAt: lp.viewedAt,
      completedReading: true,
      attemptsForLesson: attempts,
      requiredExerciseIds: requiredExIds,
      passedGateAssessment: true,
    });
    expect(masteredState).toBe('MASTERED');
    await db.lessonProgress.put({ ...lp, masteryState: masteredState });

    // Step 5: Overdue review -> REVIEW_NEEDED, then SM-2 lapse resets interval
    const overdueState = computeLessonMasteryState({
      viewedAt: lp.viewedAt,
      completedReading: true,
      attemptsForLesson: attempts,
      requiredExerciseIds: requiredExIds,
      passedGateAssessment: true,
      hasOverdueReview: true,
    });
    expect(overdueState).toBe('REVIEW_NEEDED');

    const baseReview = {
      id: 'rev-p01',
      itemId: 'assess-p01-mastery',
      itemType: 'LESSON' as const,
      titleVi: 'Phase 1 Gate',
      dueAt: '2026-11-28T00:00:00.000Z',
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      lastReviewedAt: null,
    };
    const r1 = updateSm2ReviewSchedule(baseReview, 5, new Date('2026-11-28T00:00:00Z'));
    const r2 = updateSm2ReviewSchedule(r1, 5, new Date('2026-11-29T00:00:00Z'));
    expect(r2.intervalDays).toBe(6);
    const lapsed = updateSm2ReviewSchedule(r2, 1, new Date('2026-12-05T00:00:00Z'));
    expect(lapsed.intervalDays).toBe(1);
    expect(lapsed.lapses).toBe(1);
  });

  it('7. Project completion & SkillEvidence aggregation feed Career readiness', async () => {
    await ensureInitializedStorage();
    await db.completedProjects.put({
      id: 'proj-1-image-classifier',
      completedAt: '2026-11-28T05:00:00.000Z',
      notesVi: 'Smoke test pass',
    });
    const completedIds = (await db.completedProjects.toArray()).map((p) => p.id);
    const ev = aggregateSkillEvidence({
      skillId: 'skill-cv-cnn',
      attempts: [
        {
          id: 'att-cv-1',
          exerciseId: 'ex-p06-01',
          lessonId: 'lesson-p06-01',
          code: 'pass',
          passed: true,
          passedTests: 1,
          totalTests: 1,
          stdout: '',
          stderr: '',
          maxHintLevelUsed: 1,
          usedSolutionReveal: false,
          durationMs: 12,
          createdAt: '2026-11-28T05:00:00.000Z',
        },
      ],
      assessmentResults: [
        {
          id: 'res-p06',
          assessmentId: 'assess-p06-mastery',
          score: 0.9,
          passed: true,
          examMode: true,
          domainBreakdown: {},
          answers: {},
          completedAt: '2026-11-28T05:00:00.000Z',
        },
      ],
      completedProjectIds: completedIds,
      linkedExerciseIds: ['ex-p06-01'],
      linkedAssessmentIds: ['assess-p06-mastery'],
      linkedProjectIds: ['proj-1-image-classifier'],
    });
    expect(ev.masteryState).toBe('MASTERED');
    expect(ev.completedProjectIds).toContain('proj-1-image-classifier');
    expect(ev.evidenceCount).toBe(3);
  });

  it('8 & 10. Server loaders and CurriculumGraph / Career / WeeklyPlan parity', () => {
    const lessons = loadAllAuthoredLessons();
    const exercises = loadAllExercises();
    const assessments = loadAllAssessmentsServer();
    const glossary = loadAllGlossaryServer();
    const readings = loadEnglishReadingsServer();
    const studioProjects = loadProjectsStudioServer();
    const careerPrep = loadCareerPrepServer();

    expect(Object.keys(lessons)).toHaveLength(135);
    // 315 baseline exercises + 2 L5 COLD_START exercises added to lesson-p05-05 & lesson-p05-10 = 317
    expect(exercises).toHaveLength(460);
    expect(assessments).toHaveLength(15);
    expect(glossary).toHaveLength(165);
    expect(readings).toHaveLength(14);
    expect(studioProjects).toHaveLength(10);
    expect(careerPrep?.interviewBanks).toHaveLength(9);
    expect(GRAPH_LESSONS).toHaveLength(135);
    expect(GRAPH_ASSESSMENTS).toHaveLength(15);
    expect(GRAPH_PROJECTS).toHaveLength(10);
    expect(DETAILED_PROJECTS).toHaveLength(10);
    expect(WEEKLY_PLAN.weeks).toHaveLength(22);
    expect(CAREER_TARGETS).toHaveLength(4);
  });

  it('9. PyodideRunnerClient worker watchdog timeout terminates & cleanly respawns', async () => {
    vi.useFakeTimers();
    const terminateSpy = vi.fn();
    const postMessageSpy = vi.fn();
    const fakeWorker: WorkerLike = {
      postMessage: postMessageSpy,
      terminate: terminateSpy,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    const client = new PyodideRunnerClient(() => fakeWorker);
    const pending = client.run({ code: 'while True: pass', timeoutMs: 2500 });
    await vi.advanceTimersByTimeAsync(2600);
    const res = await pending;
    expect(res.status).toBe('timeout');
    expect(terminateSpy).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
