import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CodingAttempt, ReviewSchedule } from '@/types/domain';
import {
  MASTERY_RECOVERY_COOLDOWN_MS,
  computeLessonMasteryState,
  summarizeMasteryProgressCounts,
  updateSm2ReviewSchedule,
  validateRubricSelfReview,
} from '@/lib/assessments/mastery';
import {
  AIForgeDatabase,
  createDebouncedDraftSaver,
  db,
  ensureInitializedStorage,
  resetAllProgress,
  saveLessonNote,
  updateUserProfile,
} from '@/lib/storage/db';
import { exportBackupBundle, importBackupBundle } from '@/lib/storage/backup';
import {
  computeSegmentationOverlap,
  rankVectorSearch,
  simulateGradientDescent,
  simulateRagChunking,
} from '@/lib/labs/engines';
import {
  buildAdaptiveSchedule,
  resolveLessonScheduleNavigation,
  stripActivityPartSuffix,
} from '@/lib/scheduling/planner';
import { GRAPH_LESSONS } from '@/lib/content/curriculum';
import { PyodideRunnerClient, type WorkerLike } from '@/lib/code-runner/pyodideClient';

describe('Wave 6 Core Regressions (Mastery, Storage/Backup, Lab Math, Planner Finite Steps & Worker Idle TTL)', () => {
  beforeEach(async () => {
    await resetAllProgress();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('1. mastery.ts: enforces Pass-3 Cold-Solve Mastery Recovery, separates REVIEW_NEEDED from MASTERED, aligns SM-2 Vietnam UTC+7 midnight + 10s double-tap guard, and catches local clause negations', () => {
    const t0 = Date.parse('2026-12-19T08:00:00.000Z');
    const core1 = 'ex-p00-01-hello-budget';
    const core2 = 'ex-p00-01-predict-budget';
    const variant1 = 'ex-p00-01-variant-session-cap';
    const requiredIds = [core1, core2];
    const variantsByOriginal = { [core1]: [variant1] };

    const baseTaintedAttempts: CodingAttempt[] = [
      {
        id: 'att-c1-l6',
        exerciseId: core1,
        lessonId: 'lesson-p00-01',
        code: 'def f(): return 1',
        passed: true,
        passedTests: 3,
        totalTests: 3,
        stdout: '',
        stderr: '',
        maxHintLevelUsed: 6,
        usedSolutionReveal: true,
        durationMs: 10,
        createdAt: new Date(t0).toISOString(),
      },
      {
        id: 'att-c2-tainted',
        exerciseId: core2,
        lessonId: 'lesson-p00-01',
        code: 'choice:1',
        passed: true,
        passedTests: 1,
        totalTests: 1,
        stdout: '',
        stderr: '',
        maxHintLevelUsed: 1,
        usedSolutionReveal: false,
        durationMs: 5,
        createdAt: new Date(t0 + 10_000).toISOString(),
      },
      {
        id: 'att-v1-clean',
        exerciseId: variant1,
        lessonId: 'lesson-p00-01',
        code: 'def v(): return 2',
        passed: true,
        passedTests: 3,
        totalTests: 3,
        stdout: '',
        stderr: '',
        maxHintLevelUsed: 2,
        usedSolutionReveal: false,
        durationMs: 12,
        createdAt: new Date(t0 + 60_000).toISOString(),
      },
    ];

    const exerciseStates = [
      {
        exerciseId: core1,
        lessonId: 'lesson-p00-01',
        maxHintLevelRevealed: 6,
        usedSolutionReveal: true,
        wrongChoiceAttempts: 0,
        updatedAt: new Date(t0).toISOString(),
      },
      {
        exerciseId: core2,
        lessonId: 'lesson-p00-01',
        maxHintLevelRevealed: 0,
        usedSolutionReveal: false,
        wrongChoiceAttempts: 1,
        updatedAt: new Date(t0 + 5_000).toISOString(),
      },
    ];

    // With 2 tainted cores and only 1 variant, 1 core remains unredeemed -> stays ASSESSMENT_PASSED before Pass-3 recovery
    const beforeRecovery = computeLessonMasteryState({
      viewedAt: new Date(t0).toISOString(),
      completedReading: true,
      attemptsForLesson: baseTaintedAttempts,
      requiredExerciseIds: requiredIds,
      passedGateAssessment: true,
      variantsByOriginal,
      exerciseStates,
    });
    expect(beforeRecovery).toBe('ASSESSMENT_PASSED');

    // Immediate copy-paste retry (<15m) when gate is NOT passed must NOT recover
    const hastyRetry: CodingAttempt = {
      id: 'att-c2-hasty',
      exerciseId: core2,
      lessonId: 'lesson-p00-01',
      code: 'choice:1',
      passed: true,
      passedTests: 1,
      totalTests: 1,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 0,
      usedSolutionReveal: false,
      durationMs: 5,
      createdAt: new Date(t0 + 120_000).toISOString(),
    };
    expect(
      computeLessonMasteryState({
        viewedAt: new Date(t0).toISOString(),
        completedReading: true,
        attemptsForLesson: [...baseTaintedAttempts, hastyRetry],
        requiredExerciseIds: requiredIds,
        passedGateAssessment: false,
        variantsByOriginal,
        exerciseStates,
      }),
    ).toBe('PRACTICED');

    // Genuine cold zero-hint solve after cooldown + gate passed upgrades ASSESSMENT_PASSED -> MASTERED
    const coldRecoveryAttempt: CodingAttempt = {
      id: 'att-c2-cold-recovery',
      exerciseId: core2,
      lessonId: 'lesson-p00-01',
      code: 'choice:1',
      passed: true,
      passedTests: 1,
      totalTests: 1,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 0,
      usedSolutionReveal: false,
      durationMs: 8,
      createdAt: new Date(t0 + MASTERY_RECOVERY_COOLDOWN_MS + 30_000).toISOString(),
    };
    expect(
      computeLessonMasteryState({
        viewedAt: new Date(t0).toISOString(),
        completedReading: true,
        attemptsForLesson: [...baseTaintedAttempts, coldRecoveryAttempt],
        requiredExerciseIds: requiredIds,
        passedGateAssessment: true,
        hasOverdueReview: false,
        variantsByOriginal,
        exerciseStates,
      }),
    ).toBe('MASTERED');

    // Overdue review transitions to REVIEW_NEEDED while summarizeMasteryProgressCounts keeps MASTERED vs REVIEW_NEEDED distinct
    const overdueState = computeLessonMasteryState({
      viewedAt: new Date(t0).toISOString(),
      completedReading: true,
      attemptsForLesson: [...baseTaintedAttempts, coldRecoveryAttempt],
      requiredExerciseIds: requiredIds,
      passedGateAssessment: true,
      hasOverdueReview: true,
      variantsByOriginal,
      exerciseStates,
    });
    expect(overdueState).toBe('REVIEW_NEEDED');
    const summary = summarizeMasteryProgressCounts([
      { masteryState: 'MASTERED' },
      { masteryState: 'MASTERED' },
      { masteryState: 'REVIEW_NEEDED' },
      { masteryState: 'ASSESSMENT_PASSED' },
    ]);
    expect(summary.masteredCount).toBe(2);
    expect(summary.reviewNeededCount).toBe(1);
    expect(summary.totalAchievedMasteryCount).toBe(3);

    // SM-2 Vietnam UTC+7 midnight alignment (23:59 ICT = 16:59 UTC -> due at 00:00 ICT next day = 17:00 UTC) + 10s lapse double-tap guard
    const initialCard: ReviewSchedule = {
      id: 'rev-vn-1',
      itemId: 'lesson-p01-01',
      itemType: 'LESSON',
      titleVi: 'Tham chiếu Python',
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueAt: '2026-12-19T10:00:00.000Z',
      lastReviewedAt: null,
    };
    const lateNightVn = new Date('2026-12-19T16:59:00.000Z'); // 23:59:00 ICT on 2026-12-19
    const afterGood = updateSm2ReviewSchedule(initialCard, 4, lateNightVn);
    expect(afterGood.repetitions).toBe(1);
    expect(afterGood.intervalDays).toBe(1);
    // 00:00:00 ICT on 2026-12-20 === 2026-12-19T17:00:00.000Z (ready right after midnight VN!)
    expect(afterGood.dueAt).toBe('2026-12-19T17:00:00.000Z');

    // Lapse double-tap guard within 10s
    const lapse1Time = new Date('2026-12-20T01:00:00.000Z');
    const afterLapse1 = updateSm2ReviewSchedule(afterGood, 1, lapse1Time);
    expect(afterLapse1.lapses).toBe(1);
    expect(afterLapse1.repetitions).toBe(0);
    const afterAccidentalDoubleTap = updateSm2ReviewSchedule(
      afterLapse1,
      1,
      new Date(lapse1Time.getTime() + 1500),
    );
    expect(afterAccidentalDoubleTap.lapses).toBe(1);
    expect(afterAccidentalDoubleTap.easeFactor).toBe(afterLapse1.easeFactor);

    // Clause-local negation guard in validateRubricSelfReview
    const rubricQuestion = {
      promptMarkdownVi: 'Giải thích vì sao cần gọi `model.eval()` và `torch.no_grad()` khi đánh giá mô hình.',
      rubricChecklistVi: [
        'Tắt Dropout và khóa thống kê running mean/var của BatchNorm bằng `model.eval()`.',
        'Tắt xây dựng đồ thị tính đạo hàm autograd bằng `torch.no_grad()` để giảm tiêu thụ VRAM.',
      ],
      explanationVi: 'Dùng model.eval() và torch.no_grad() khi validation.',
    };
    expect(
      validateRubricSelfReview(
        'Khi kiểm thử mô hình ta không có lý do gì phải dùng `model.eval()` và không dùng `torch.no_grad()` vì tốn thời gian dẫn đến sai số.',
        rubricQuestion,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Khi suy luận trên tập kiểm thử, ta bắt buộc gọi `model.eval()` nhằm cố định thống kê BatchNorm cũng như tắt ngẫu nhiên của Dropout, đồng thời bọc trong `torch.no_grad()` để ngăn autograd lưu đồ thị trung gian giúp tiết kiệm đáng kể bộ nhớ VRAM.',
        rubricQuestion,
      ),
    ).toBe(true);
  });

  it('2. db.ts & backup.ts: enforces 0 idle writes + coalesced bursts + flush on dispose in createDebouncedDraftSaver, detects multi-tab note conflicts, preserves previousAiCareerTargetId, and rolls back atomically on QuotaExceededError', async () => {
    vi.useFakeTimers();
    const persistedValues: string[] = [];
    const fakeDoc = {
      visibilityState: 'visible',
      listeners: new Map<string, () => void>(),
      addEventListener(type: string, fn: () => void) {
        this.listeners.set(type, fn);
      },
      removeEventListener(type: string) {
        this.listeners.delete(type);
      },
    };

    const saver = createDebouncedDraftSaver({
      initialSavedValue: 'x = 1',
      debounceMs: 800,
      persist: async (val) => {
        persistedValues.push(val);
      },
      eventTarget: fakeDoc,
    });

    // Standing idle for 10 seconds -> strictly 0 writes
    await vi.advanceTimersByTimeAsync(10_000);
    expect(persistedValues).toHaveLength(0);

    // Rapid 15-keystroke burst within debounce window -> coalesced into exactly 1 write
    for (let i = 1; i <= 15; i++) {
      saver.schedule(`x = ${i}`);
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(persistedValues).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(800);
    expect(persistedValues).toEqual(['x = 15']);

    // Flush once on dispose/unmount when dirty, then 0 further writes
    saver.schedule('x = 99');
    await saver.dispose();
    expect(persistedValues).toEqual(['x = 15', 'x = 99']);
    expect(fakeDoc.listeners.size).toBe(0);
    vi.useRealTimers();

    // Multi-tab note conflict detection + career target preservation across AI -> DA -> AI
    await ensureInitializedStorage();
    await updateUserProfile({
      learningPath: 'AI_ENGINEER',
      activeCareerTargetId: 'career-nvidia-tao-research',
    });
    const daSwitched = await updateUserProfile({ learningPath: 'DATA_ANALYST' });
    expect(daSwitched.activeCareerTargetId).toBe('career-da-intern');
    expect(daSwitched.previousAiCareerTargetId).toBe('career-nvidia-tao-research');

    // Tab 2 saving themePreference alone must NOT clobber DATA_ANALYST
    const afterThemeOnly = await updateUserProfile({ themePreference: 'dark' });
    expect(afterThemeOnly.learningPath).toBe('DATA_ANALYST');
    expect(afterThemeOnly.activeCareerTargetId).toBe('career-da-intern');

    // Switching back to AI_ENGINEER restores career-nvidia-tao-research
    const restoredAi = await updateUserProfile({ learningPath: 'AI_ENGINEER' });
    expect(restoredAi.activeCareerTargetId).toBe('career-nvidia-tao-research');

    // Multi-tab saveLessonNote conflict check
    const tab1Save = await saveLessonNote('lesson-p01-01', 'Ghi chú mới từ Tab 1');
    expect(tab1Save.status).toBe('saved');
    const staleTimestamp = '2020-01-01T00:00:00.000Z';
    const tab2Conflict = await saveLessonNote('lesson-p01-01', 'Ghi chú cũ từ Tab 2', {
      expectedBaseUpdatedAt: staleTimestamp,
    });
    expect(tab2Conflict.status).toBe('conflict');
    if (tab2Conflict.status === 'conflict') {
      expect(tab2Conflict.remoteNoteMarkdown).toBe('Ghi chú mới từ Tab 1');
    }

    // Atomic rollback when QuotaExceededError occurs mid-import
    const isolatedDb = new AIForgeDatabase(`QuotaRollbackTest_${Date.now()}`);
    try {
      await ensureInitializedStorage(isolatedDb);
      await updateUserProfile({ displayName: 'Dữ liệu gốc an toàn' }, isolatedDb);
      await saveLessonNote('lesson-p01-01', 'Ghi chú gốc không được mất', undefined, isolatedDb);
      const snapshotBefore = await exportBackupBundle(isolatedDb);

      const incomingBundle = {
        ...snapshotBefore,
        exportedAt: new Date(Date.now() + 60_000).toISOString(),
        userProfile: {
          ...snapshotBefore.userProfile,
          displayName: 'Bản nhập bị lỗi giữa chừng',
        },
        exerciseStates: [
          {
            exerciseId: 'ex-p00-01-hello-budget',
            lessonId: 'lesson-p00-01',
            maxHintLevelRevealed: 1,
            usedSolutionReveal: false,
            wrongChoiceAttempts: 0,
            draftCode: 'def f(): pass',
            updatedAt: new Date().toISOString(),
          },
        ],
      };

      const quotaErr = new Error('Simulated disk full');
      quotaErr.name = 'QuotaExceededError';
      const spy = vi.spyOn(isolatedDb.exerciseStates, 'bulkPut').mockRejectedValueOnce(quotaErr);

      await expect(
        importBackupBundle(JSON.stringify(incomingBundle), { protectNewerLocalProgress: false }, isolatedDb),
      ).rejects.toThrow(/Bộ nhớ trình duyệt \(IndexedDB\) đã đầy/i);
      spy.mockRestore();

      const profileAfterRollback = await isolatedDb.userProfile.get('learner-primary');
      const lessonAfterRollback = await isolatedDb.lessonProgress.get('lesson-p01-01');
      expect(profileAfterRollback?.displayName).toBe('Dữ liệu gốc an toàn');
      expect(lessonAfterRollback?.noteMarkdown).toBe('Ghi chú gốc không được mất');
    } finally {
      await isolatedDb.delete();
    }
  });

  it('3. labs/engines.ts: verifies Lab 04 oscillating at lr=1.00, Lab 12 rawCosine + id tie-break, Lab 14 full spans + effectiveOverlap, and Lab 15 non-empty pred vs empty gt IoU=0.0', () => {
    // Lab 04 at lr = 1.00 on f(x) = (x - 3)^2 oscillates 8 <-> -2 with constant loss = 25 (not converging!)
    const gd = simulateGradientDescent({ startX: 8, targetX: 3, learningRate: 1.0, steps: 6 });
    expect(gd.diverged).toBe(false);
    expect(gd.oscillating).toBe(true);
    expect(gd.trace[0]?.x).toBeCloseTo(8, 6);
    expect(gd.trace[1]?.x).toBeCloseTo(-2, 6);
    expect(gd.trace[2]?.x).toBeCloseTo(8, 6);
    expect(gd.trace[6]?.loss).toBeCloseTo(25, 6);

    // Lab 12 sorts by unrounded rawCosine before rounding to 4 decimals, and tie-breaks deterministically by id
    const ranked = rankVectorSearch(
      [1, 0],
      [
        { id: 'doc-b', labelVi: 'Tài liệu B', vector: [1, 0] },
        { id: 'doc-a', labelVi: 'Tài liệu A', vector: [1, 0] },
        { id: 'doc-lower-raw', labelVi: 'Thấp hơn ở chữ số thứ 5', vector: [0.80001, Math.sqrt(1 - 0.80001 ** 2)] },
        { id: 'doc-higher-raw', labelVi: 'Cao hơn ở chữ số thứ 5', vector: [0.80004, Math.sqrt(1 - 0.80004 ** 2)] },
      ],
      4,
    );
    expect(ranked.map((r) => r.id)).toEqual([
      'doc-a',
      'doc-b',
      'doc-higher-raw',
      'doc-lower-raw',
    ]);

    // Lab 14 preserves all spans (>5 chunks) and clamps overlap >= chunkSize to chunkSize - 1
    const sampleWords = Array.from({ length: 32 }, (_, i) => `tu_${i + 1}`).join(' ');
    const rag = simulateRagChunking(sampleWords, 5, 7);
    expect(rag.overlapClamped).toBe(true);
    expect(rag.effectiveOverlap).toBe(4);
    expect(rag.spans.length).toBeGreaterThan(5);
    expect(rag.spans.length).toBe(rag.chunks.length);
    expect(rag.spans[rag.spans.length - 1]?.end).toBe(32);

    // Lab 15: non-empty maskPred vs empty maskGt MUST yield IoU = 0.0 and union > 0 (never 1.0!)
    const segNonEmptyPred = computeSegmentationOverlap([[1, 1], [0, 1]], []);
    expect(segNonEmptyPred.sumPred).toBe(3);
    expect(segNonEmptyPred.sumGt).toBe(0);
    expect(segNonEmptyPred.union).toBe(3);
    expect(segNonEmptyPred.iou).toBe(0);
    expect(segNonEmptyPred.dice).toBe(0);

    // Both empty masks remain 1.0 by convention
    const segBothEmpty = computeSegmentationOverlap(
      [[0, 0], [0, 0]],
      [[0, 0], [0, 0]],
    );
    expect(segBothEmpty.union).toBe(0);
    expect(segBothEmpty.iou).toBe(1);
  });

  it('4. planner.ts & pyodideClient.ts: guarantees finite schedule & non-looping CTA across boundary budgets (60, 210, 420) and triggers Pyodide Idle TTL terminate exactly once after consumer release', async () => {
    for (const learningPath of ['AI_ENGINEER', 'DATA_ANALYST'] as const) {
      for (const budget of [60, 210, 420]) {
        const schedule = buildAdaptiveSchedule({
          diagnostic: null,
          weeklyBudgetMinutes: budget,
          learningPath,
        });
        expect(schedule.weeks.length).toBeGreaterThan(0);
        expect(schedule.weeks.length).toBeLessThan(300);
        expect(schedule.terminationReason).toBe('ACTIONABLE');
        for (const week of schedule.weeks) {
          expect(week.totalMinutes).toBeLessThanOrEqual(budget);
          for (const act of week.activities) {
            expect(Number.isFinite(act.minutes)).toBe(true);
            expect(act.minutes).toBeGreaterThan(0);
          }
        }

        // Verify CTA navigation from an uncompleted lesson never loops 2-step back to itself
        const firstLessonAct = schedule.weeks
          .flatMap((w) => w.activities)
          .find((a) => a.kind === 'lesson');
        expect(firstLessonAct).toBeDefined();
        const firstLessonId = stripActivityPartSuffix(firstLessonAct!.refId);
        const nav = resolveLessonScheduleNavigation({
          schedule,
          lessonId: firstLessonId,
          completedRefIds: new Set(),
        });
        expect(nav.nextStep.refId).not.toBe(firstLessonId);
        if (nav.nextStep.isTargetLocked) {
          expect(nav.nextStep.requiresCurrentLessonCompletion).toBe(true);
        }
      }
    }

    // PyodideRunnerClient finite consumer ref-counting & single Idle TTL termination
    vi.useFakeTimers();
    let workerCreatedCount = 0;
    let workerTerminateCount = 0;

    const createFakeWorker = (): WorkerLike => {
      workerCreatedCount += 1;
      const listeners = new Set<(ev: { data?: unknown }) => void>();
      return {
        postMessage(msg: unknown) {
          const payload = msg as { id?: string; type?: string };
          if (payload.type === 'RUN' && payload.id) {
            setTimeout(() => {
              for (const fn of listeners) {
                fn({
                  data: {
                    id: payload.id,
                    type: 'RESULT',
                    stdout: '42\n',
                    stderr: '',
                    testResults: [],
                    durationMs: 5,
                  },
                });
              }
            }, 5);
          }
        },
        terminate() {
          workerTerminateCount += 1;
        },
        addEventListener(type, fn) {
          if (type === 'message') listeners.add(fn);
        },
        removeEventListener(type, fn) {
          if (type === 'message') listeners.delete(fn);
        },
      };
    };

    const client = new PyodideRunnerClient(createFakeWorker, {
      idleTtlMs: 60_000,
      hiddenIdleTtlMs: 90_000,
    });

    const releaseA = client.acquireConsumer('ide-panel-a');
    const releaseB = client.acquireConsumer('ide-panel-b');

    const runPromise = client.run({ code: 'print(42)', ownerId: 'ide-panel-a' });
    await vi.advanceTimersByTimeAsync(10);
    const runRes = await runPromise;
    expect(runRes.status).toBe('completed');
    expect(runRes.stdout).toContain('42');
    expect(workerCreatedCount).toBe(1);
    expect(workerTerminateCount).toBe(0);

    // Releasing only consumer A while B is still mounted must NOT trigger zero-consumer TTL
    releaseA();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(workerTerminateCount).toBe(0);

    // Releasing final consumer B arms the 60s Idle TTL -> terminates worker ONCE and stays silent afterward
    releaseB();
    releaseB(); // idempotent double release check
    await vi.advanceTimersByTimeAsync(59_999);
    expect(workerTerminateCount).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(workerTerminateCount).toBe(1);

    await vi.advanceTimersByTimeAsync(300_000);
    expect(workerTerminateCount).toBe(1);
    expect(GRAPH_LESSONS.length).toBe(135);
  });
});
