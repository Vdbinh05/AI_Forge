import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeLessonMasteryState,
  validateRubricSelfReview,
} from '@/lib/assessments/mastery';
import {
  createLocalExerciseReceipt,
  verifyLocalExerciseReceipt,
  verifyLocalProjectReceipt,
} from '@/lib/code-runner/localReceipt';
import { getAssessmentSpec, GRAPH_ASSESSMENTS } from '@/lib/content/curriculum';
import { loadAllAssessmentsServer } from '@/lib/content/serverContent';
import {
  buildTaintedExerciseSet,
  getLessonCoreRequiredExerciseIds,
  getLessonVariantsMap,
  resolveCurriculumProgress,
} from '@/lib/curriculum/prerequisites';
import { scoreDiagnosticAssessment } from '@/lib/diagnostic/scorer';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';
import type { CodingAttempt, ExerciseInteractionState, LessonProgress } from '@/types/domain';
import { resolvePythonExecutable } from '../../scripts/resolve-python.mjs';

const NOW = '2026-12-05T22:00:00.000Z';

describe('Wave 3A Anti-Gaming, Rubric, Receipt, Planner & Example Parity Regressions', () => {
  it('V3-ACAD-002 & USR-B-07: completedReading alone never unlocks DAG, and partial 1/N exercise solve stays LEARNING', () => {
    const readingOnly: LessonProgress[] = [
      {
        lessonId: 'lesson-p00-01',
        masteryState: 'LEARNING',
        viewedAt: NOW,
        completedReading: true,
        bookmarked: false,
        noteMarkdown: '',
        passedExerciseIds: [],
        independentSolveExerciseIds: [],
        lastScore: null,
        updatedAt: NOW,
      },
    ];
    const r0 = resolveCurriculumProgress({
      lessonProgress: readingOnly,
      codingAttempts: [],
      assessmentResults: [],
      projectMilestones: [],
      completedProjectIds: [],
      diagnosticResult: null,
    });
    expect(r0.completedRefIds.has('lesson-p00-01')).toBe(false);

    const coreP00 = getLessonCoreRequiredExerciseIds('lesson-p00-01');
    expect(coreP00).toEqual(['ex-p00-01-hello-budget', 'ex-p00-01-predict-budget']);

    const oneAttempt: CodingAttempt = {
      id: 'att-p00-1',
      exerciseId: 'ex-p00-01-hello-budget',
      lessonId: 'lesson-p00-01',
      code: 'def remaining_budget(x): return max(0, 420 - x)',
      passed: true,
      passedTests: 3,
      totalTests: 3,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 0,
      usedSolutionReveal: false,
      durationMs: 5,
      createdAt: NOW,
    };

    expect(
      computeLessonMasteryState({
        viewedAt: NOW,
        completedReading: true,
        attemptsForLesson: [oneAttempt],
        requiredExerciseIds: coreP00,
        passedGateAssessment: false,
      }),
    ).toBe('LEARNING');

    const r1 = resolveCurriculumProgress({
      lessonProgress: readingOnly,
      codingAttempts: [oneAttempt],
      assessmentResults: [],
      projectMilestones: [],
      completedProjectIds: [],
      diagnosticResult: null,
    });
    expect(r1.completedRefIds.has('lesson-p00-01')).toBe(false);

    const secondAttempt: CodingAttempt = {
      ...oneAttempt,
      id: 'att-p00-2',
      exerciseId: 'ex-p00-01-predict-budget',
      passedTests: 1,
      totalTests: 1,
    };
    const r2 = resolveCurriculumProgress({
      lessonProgress: readingOnly,
      codingAttempts: [oneAttempt, secondAttempt],
      assessmentResults: [],
      projectMilestones: [],
      completedProjectIds: [],
      diagnosticResult: null,
    });
    expect(r2.completedRefIds.has('lesson-p00-01')).toBe(true);
  });

  it('V3-ACAD-002, 007 & 020: persisted L6 reveal and MCQ wrong-choice taints block MASTERED across reload until variant <= L4 redemption', () => {
    const lessonId = 'lesson-p01-01';
    const coreIds = getLessonCoreRequiredExerciseIds(lessonId);
    const variantsMap = getLessonVariantsMap(lessonId);
    expect(variantsMap['ex-p01-01-debug-alias']).toContain('ex-p01-01-variant-safe-replace');

    // Persisted exerciseStates records L6 reveal even if a post-reload attempt carries usedSolutionReveal=false
    const persistedStates: ExerciseInteractionState[] = [
      {
        exerciseId: 'ex-p01-01-debug-alias',
        lessonId,
        maxHintLevelRevealed: 6,
        usedSolutionReveal: true,
        wrongChoiceAttempts: 0,
        updatedAt: NOW,
      },
      {
        exerciseId: 'ex-p00-01-predict-budget',
        lessonId: 'lesson-p00-01',
        maxHintLevelRevealed: 0,
        usedSolutionReveal: false,
        wrongChoiceAttempts: 2,
        updatedAt: NOW,
      },
    ];

    const attempts: CodingAttempt[] = coreIds.map((exId, idx) => ({
      id: `att-${idx}`,
      exerciseId: exId,
      lessonId,
      code: 'pass',
      passed: true,
      passedTests: 1,
      totalTests: 1,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 0,
      usedSolutionReveal: false, // Simulates post-F5 paste without re-clicking L6
      durationMs: 5,
      createdAt: NOW,
    }));

    const tainted = buildTaintedExerciseSet(attempts, persistedStates);
    expect(tainted.has('ex-p01-01-debug-alias')).toBe(true);
    expect(tainted.has('ex-p00-01-predict-budget')).toBe(true);

    // Passing gate with tainted core exercise stays ASSESSMENT_PASSED (never MASTERED)
    expect(
      computeLessonMasteryState({
        viewedAt: NOW,
        completedReading: true,
        attemptsForLesson: attempts,
        requiredExerciseIds: coreIds,
        passedGateAssessment: true,
        taintedExerciseIds: tainted,
        variantsByOriginal: variantsMap,
      }),
    ).toBe('ASSESSMENT_PASSED');

    // Solving variant with L5 hint still does NOT redeem independent mastery
    const l5VariantAttempt: CodingAttempt = {
      id: 'att-var-l5',
      exerciseId: 'ex-p01-01-variant-safe-replace',
      lessonId,
      code: 'pass',
      passed: true,
      passedTests: 3,
      totalTests: 3,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 5,
      usedSolutionReveal: false,
      durationMs: 5,
      createdAt: NOW,
    };
    expect(
      computeLessonMasteryState({
        viewedAt: NOW,
        completedReading: true,
        attemptsForLesson: [...attempts, l5VariantAttempt],
        requiredExerciseIds: coreIds,
        passedGateAssessment: true,
        taintedExerciseIds: tainted,
        variantsByOriginal: variantsMap,
      }),
    ).toBe('ASSESSMENT_PASSED');

    // Solving variant cleanly (<= L4, no L6) redeems MASTERED!
    const cleanVariantAttempt: CodingAttempt = {
      ...l5VariantAttempt,
      id: 'att-var-l2',
      maxHintLevelUsed: 2,
    };
    expect(
      computeLessonMasteryState({
        viewedAt: NOW,
        completedReading: true,
        attemptsForLesson: [...attempts, cleanVariantAttempt],
        requiredExerciseIds: coreIds,
        passedGateAssessment: true,
        taintedExerciseIds: tainted,
        variantsByOriginal: variantsMap,
      }),
    ).toBe('MASTERED');
  });

  it('V3-ACAD-006: validateRubricSelfReview rejects prompt echoing across all 13 gates and negated misconceptions while enforcing English on eng-q5', () => {
    const allSpecs = loadAllAssessmentsServer();
    let rubricCount = 0;
    for (const spec of allSpecs) {
      for (const q of spec.questions) {
        if (q.type === 'RUBRIC_SELF_REVIEW') {
          rubricCount += 1;
          expect(
            validateRubricSelfReview(q.promptMarkdownVi, q),
            `${spec.id}#${q.id} must reject verbatim prompt echo`,
          ).toBe(false);
        }
      }
    }
    expect(rubricCount).toBe(13);

    const p06Spec = allSpecs.find((a) => a.id === 'assess-p06-mastery')!;
    const p06Rubric = p06Spec.questions.find((q) => q.type === 'RUBRIC_SELF_REVIEW')!;
    expect(
      validateRubricSelfReview(
        'Chúng ta nên bật random augmentation trên tập validation và phải gọi model.train() khi đánh giá để tăng độ chính xác.',
        p06Rubric,
      ),
    ).toBe(false);

    const engSpec = allSpecs.find((a) => a.id === 'assess-eng-mastery')!;
    const engRubric = engSpec.questions.find((q) => q.id === 'eng-q5')!;
    expect(
      validateRubricSelfReview(
        'Vì GPU chỉ có 8 GB VRAM nên chúng tôi bật fp16 AMP để giảm bộ nhớ xuống 5.2 GB và giữ 91.5% F1.',
        engRubric,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'We trained a model on images and got good results without any numbers or hardware limits.',
        engRubric,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Because our RTX 4060 had an 8 GB VRAM constraint, enabling fp16 AMP reduced memory usage to 5.4 GB while achieving 92.1% F1.',
        engRubric,
      ),
    ).toBe(true);
  });

  it('V3-ACAD-009: binds exercise receipt to editor codeSha256Prefix, blocks spoofed project logs, and verifies CLI receipt by canonical projectId', () => {
    const verifiedCode = 'def f(x):\n    return x + 1\n';
    const receipt = createLocalExerciseReceipt({
      exerciseId: 'ex-p05-01-debug-zero-grad',
      code: verifiedCode,
      passedTests: 2,
      totalTests: 2,
      mutantsVerified: true,
    });
    expect(
      verifyLocalExerciseReceipt(receipt, 'ex-p05-01-debug-zero-grad', 'def f(x):\n    return 0\n').valid,
    ).toBe(false);
    expect(
      verifyLocalExerciseReceipt(receipt, 'ex-p05-01-debug-zero-grad', verifiedCode).valid,
    ).toBe(true);

    expect(verifyLocalProjectReceipt('Ran 1 test OK', 'proj-1-image-classifier').valid).toBe(false);
    expect(verifyLocalProjectReceipt('Ran 10 tests in 0.08s\n\nOK', 'proj-1-image-classifier').valid).toBe(false);

    // --target reference is strictly CI-only (exit 3, never emits learner receipt)
    const refBlocked = spawnSync(
      'node',
      ['scripts/verify-projects/verify.mjs', '--receipt', 'mini-p01-cli-tracker', '--target', 'reference'],
      { cwd: process.cwd(), encoding: 'utf8' },
    );
    expect(refBlocked.status).toBe(3);
    expect(`${refBlocked.stdout}\n${refBlocked.stderr}`).not.toContain('AIFORGE-PROJECT-RECEIPT-V1:mini-p01-cli-tracker:');

    // External learner workspace (--workspace-dir) mints a valid canonical receipt
    const tmpWs = mkdtempSync(path.join(tmpdir(), 'aiforge-unit-proj-'));
    try {
      cpSync(path.join(process.cwd(), 'projects/mini-01-cli-tracker/reference'), tmpWs, { recursive: true });
      const cli = spawnSync(
        'node',
        ['scripts/verify-projects/verify.mjs', '--receipt', 'mini-p01-cli-tracker', '--workspace-dir', tmpWs],
        { cwd: process.cwd(), encoding: 'utf8' },
      );
      expect(cli.status, `CLI stderr: ${cli.stderr}\nstdout: ${cli.stdout}`).toBe(0);
      expect(verifyLocalProjectReceipt(cli.stdout ?? '', 'mini-p01-cli-tracker').valid).toBe(true);
    } finally {
      rmSync(tmpWs, { recursive: true, force: true });
    }
  });

  it('Phase 4: research-extension multi-seed shortcut-learning & symmetric INT8 ablation produces 4.0x compression and worst-group gain', () => {
    const tmpOutDir = mkdtempSync(path.join(tmpdir(), 'aiforge-ablation-'));
    try {
      const outJson = path.join(tmpOutDir, 'ablation_results.json');
      const venvPy = path.join(process.cwd(), '.venv', 'Scripts', 'python.exe');
      const pyExe = existsSync(venvPy) ? venvPy : resolvePythonExecutable(process.cwd());
      const res = spawnSync(
        pyExe,
        ['run_ablation.py', '--out', outJson],
        {
          cwd: path.join(process.cwd(), 'projects/research-extension/reference'),
          encoding: 'utf8',
          timeout: 30_000,
        },
      );
      expect(res.status, `ablation failed: ${res.stderr}\n${res.stdout}`).toBe(0);
      const report = JSON.parse(readFileSync(outJson, 'utf8')) as {
        seeds: number[];
        quantization_memory_compression_x: number;
        paired_delta_worst_group: { mean_delta?: number } | number;
        ablation_bootstrap_95ci: { lo: number; hi: number };
      };
      expect(report.seeds).toHaveLength(5);
      expect(report.quantization_memory_compression_x).toBe(4);
      const worstDelta =
        typeof report.paired_delta_worst_group === 'number'
          ? report.paired_delta_worst_group
          : (report.paired_delta_worst_group.mean_delta ?? 0);
      expect(worstDelta).toBeGreaterThan(0.2);
      expect(report.ablation_bootstrap_95ci.lo).toBeGreaterThan(0.7);
    } finally {
      rmSync(tmpOutDir, { recursive: true, force: true });
    }
  });

  it('V3-ACAD-005 & USR-B-03: assess-diag-00 has zero prereq deadlock and remedial drills schedule AFTER lesson-p01-01', () => {
    const diagNode = GRAPH_ASSESSMENTS.find((a) => a.id === 'assess-diag-00')!;
    expect(diagNode.prerequisites).toEqual([]);

    const diagSpec = getAssessmentSpec('assess-diag-00')!;
    const weakPy = scoreDiagnosticAssessment({
      questions: diagSpec.questions,
      answers: { 'diag-d1-1': 0, 'diag-d1-2': 14, 'diag-d1-3': 2 },
      aiHabitSelfReport: 'always_generate_first',
      durationMinutes: 15,
    });
    const schedule = buildAdaptiveSchedule({ diagnostic: weakPy, weeklyBudgetMinutes: 420 });
    const flatIds = schedule.weeks.flatMap((w) => w.activities.map((a) => a.refId.split('__part')[0]));
    const p0101Idx = flatIds.indexOf('lesson-p01-01');
    const drillIdx = flatIds.indexOf('drill-p01-refs-memory');
    expect(p0101Idx).toBeGreaterThanOrEqual(0);
    expect(drillIdx).toBeGreaterThan(p0101Idx);
  });

  it('V3-ACAD-001 / TECH-BASE-01: verify:examples exits 0 with zero failures on .venv/stabilization-projects (including lesson-p04-01/04/09/10)', () => {
    const res = spawnSync('node', ['scripts/check-examples/run-verify.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      timeout: 60_000,
    });
    expect(res.status, `verify:examples failed:\n${res.stderr}\n${res.stdout}`).toBe(0);
    expect(res.stdout).toContain('Python verification PASSED');
  }, 60_000);
});
