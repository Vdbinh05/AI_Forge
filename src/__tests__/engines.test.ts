import { execFileSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BackupExportBundleSchema,
  SCHEMA_VERSION,
} from '@/types/domain';
import { db, ensureInitializedStorage, resetAllProgress } from '@/lib/storage/db';
import { exportBackupBundle, importBackupBundle, MAX_BACKUP_BYTES } from '@/lib/storage/backup';
import { getAssessmentSpec } from '@/lib/content/curriculum';
import { scoreDiagnosticAssessment } from '@/lib/diagnostic/scorer';
import {
  buildAdaptiveSchedule,
  MAX_WEEKLY_BUDGET_MINUTES,
  MIN_WEEKLY_BUDGET_MINUTES,
} from '@/lib/scheduling/planner';
import {
  aggregateSkillEvidence,
  applyReadingProgress,
  computeLessonMasteryState,
  gradeAssessmentSubmission,
  updateSm2ReviewSchedule,
  validateRubricSelfReview,
} from '@/lib/assessments/mastery';
import {
  createLocalExerciseReceipt,
  hmacSha256Hex,
  sha256Hex,
  verifyLocalExerciseReceipt,
} from '@/lib/code-runner/localReceipt';
import {
  PyodideRunnerClient,
  type WorkerLike,
} from '@/lib/code-runner/pyodideClient';
import { capOutputText, translatePythonErrorToVi } from '@/lib/code-runner/errorHints';
import { HARNESS_PYTHON } from '@/lib/code-runner/pyodideHarness';
import { safeExternalUrl, safeMarkdownHref } from '@/lib/security/urls';
import {
  buildBoxMask,
  computeClassificationMetrics,
  computeScaledDotProductAttention,
  computeSegmentationOverlap,
  computeTwoLayerForward,
  computeVectorMetrics,
  convolve2DValid,
  evaluateDecisionBoundary,
  evaluateLinearRegression,
  evaluatePolynomialFit,
  multiplyMatrices,
  normalizeRgbPixel,
  pool2D,
  rankVectorSearch,
  simulateGradientDescent,
  simulateRagChunking,
} from '@/lib/labs/engines';

describe('1. Storage, Zod Schema v1 & JSON Backup', () => {
  beforeEach(async () => {
    await resetAllProgress();
  });

  it('exports valid BackupExportBundle with SCHEMA_VERSION = 1 and imports cleanly', async () => {
    await ensureInitializedStorage();
    await db.lessonProgress.put(
      applyReadingProgress(undefined, 'lesson-p01-01', true),
    );
    await db.projectMilestones.put({
      id: 'proj-1-image-classifier::m1',
      projectId: 'proj-1-image-classifier',
      milestoneId: 'm1',
      completed: true,
      completedAt: '2026-11-28T00:00:00Z',
    });

    const exported = await exportBackupBundle();
    expect(exported.schemaVersion).toBe(SCHEMA_VERSION);
    expect(BackupExportBundleSchema.safeParse(exported).success).toBe(true);
    expect(exported.lessonProgress.some((l) => l.lessonId === 'lesson-p01-01')).toBe(true);
    expect(exported.projectMilestones.some((m) => m.id === 'proj-1-image-classifier::m1')).toBe(true);

    // Verify backwards compatibility when importing an older v1 bundle without projectMilestones
    const legacyBundle = { ...exported } as Record<string, unknown>;
    delete legacyBundle.projectMilestones;
    expect(BackupExportBundleSchema.safeParse(legacyBundle).success).toBe(true);

    await resetAllProgress();
    expect(await db.lessonProgress.get('lesson-p01-01')).toBeUndefined();
    expect(await db.projectMilestones.get('proj-1-image-classifier::m1')).toBeUndefined();

    const imported = await importBackupBundle(JSON.stringify(exported));
    expect(imported.lessonProgress.some((l) => l.lessonId === 'lesson-p01-01')).toBe(true);
    const restored = await db.lessonProgress.get('lesson-p01-01');
    expect(restored?.masteryState).toBe('LEARNING');
    expect((await db.projectMilestones.get('proj-1-image-classifier::m1'))?.completed).toBe(true);
  });

  it('rejects malformed JSON and files exceeding 10 MB without partial corruption', async () => {
    await expect(importBackupBundle('{ bad json')).rejects.toThrow(/cú pháp/i);
    await expect(importBackupBundle('{"schemaVersion": 999}')).rejects.toThrow(
      /BackupExportBundle/i,
    );
    const oversized = ' '.repeat(MAX_BACKUP_BYTES + 16);
    await expect(importBackupBundle(oversized)).rejects.toThrow(/10 MB/i);
  });
});

describe('2. Diagnostic Scorer & C++ Non-Bypass Rule', () => {
  it('blocks bypassing Phase 1 Python even when D1 C++ Logic is 100% if D2/D3 < 0.85', () => {
    const diag = getAssessmentSpec('assess-diag-00');
    expect(diag).toBeDefined();
    if (!diag) return;

    const answers: Record<string, unknown> = {
      'diag-d1-1': 0, // correct
      'diag-d1-2': 14, // correct
      'diag-d1-3': 2, // correct -> D1 = 1.0 (5/5 pts)
      'diag-d2-1': 0, // wrong
      'diag-d2-2': 0, // wrong
      'diag-d2-3': 0, // wrong
      'diag-d2-4': 0, // wrong -> D2 = 0.0
      'diag-d3-1': 0, // wrong
      'diag-d3-2': 0, // wrong
      'diag-d3-3': 0, // wrong -> D3 = 0.0
    };

    const result = scoreDiagnosticAssessment({
      questions: diag.questions,
      answers,
      aiHabitSelfReport: 'always_generate_first',
      durationMinutes: 12,
    });

    expect(result.domainScores.D1_CPP_LOGIC).toBe(1);
    expect(result.domainScores.D2_PY_SYNTAX).toBe(0);
    expect(result.placements.D2_PY_SYNTAX).toBe('EXTRA_PRACTICE');
    expect(result.placements.D3_CODE_REPAIR).toBe('EXTRA_PRACTICE');
    expect(result.aiDependencyRisk).toBe('HIGH');
    expect(result.recommendedStartingLessonId).toBe('lesson-p01-01');
  });
});

describe('3. Adaptive Weekly Planner <= 420 min/week', () => {
  it('enforces <= 420 min/wk and >= 25m reviewMinutes in baseline and EXTRA_PRACTICE extension', () => {
    const baseline = buildAdaptiveSchedule({ diagnostic: null });
    expect(baseline.coreWeeksCount).toBe(12);
    for (const w of baseline.weeks) {
      expect(w.totalMinutes).toBeLessThanOrEqual(420);
      expect(w.reviewMinutes).toBeGreaterThanOrEqual(25);
    }

    const adaptiveExtra = buildAdaptiveSchedule({
      diagnostic: {
        assessmentId: 'assess-diag-00',
        completedAt: '2026-11-28T00:00:00Z',
        durationMinutes: 20,
        domainScores: { D2_PY_SYNTAX: 0.3, D3_CODE_REPAIR: 0.3, D5_MATH_AI: 0.2 },
        aiHabitSelfReport: 'always_generate_first',
        aiDependencyRisk: 'HIGH',
        placements: {
          D1_CPP_LOGIC: 'QUICK_REVIEW',
          D2_PY_SYNTAX: 'EXTRA_PRACTICE',
          D3_CODE_REPAIR: 'EXTRA_PRACTICE',
          D4_GIT_CLI: 'EXTRA_PRACTICE',
          D5_MATH_AI: 'EXTRA_PRACTICE',
          D6_ML_HYGIENE: 'FULL_STUDY',
          D7_TECH_ENGLISH: 'FULL_STUDY',
        },
        recommendedStartingLessonId: 'lesson-p01-01',
        estimatedCoreWeeks: 14,
      },
      weeklyBudgetMinutes: 420,
    });

    expect(adaptiveExtra.coreWeeksCount).toBeGreaterThanOrEqual(13);
    for (const w of adaptiveExtra.weeks) {
      expect(w.totalMinutes).toBeLessThanOrEqual(420);
      expect(w.reviewMinutes).toBeGreaterThanOrEqual(25);
    }
  });
});

describe('4. Mastery Engine Anti-Gaming & SM-2', () => {
  it('reading alone stays LEARNING; solution reveal prevents MASTERED; independent + exam yields MASTERED', () => {
    const readOnly = applyReadingProgress(undefined, 'lesson-p01-01', true);
    expect(readOnly.masteryState).toBe('LEARNING');

    const revealedAttempt = {
      id: 'a1',
      exerciseId: 'ex-1',
      lessonId: 'lesson-p01-01',
      code: 'pass',
      passed: true,
      passedTests: 1,
      totalTests: 1,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 6,
      usedSolutionReveal: true,
      durationMs: 10,
      createdAt: '2026-11-28T00:00:00Z',
    };

    const withRevealAndGate = computeLessonMasteryState({
      viewedAt: '2026-11-28T00:00:00Z',
      completedReading: true,
      attemptsForLesson: [revealedAttempt],
      requiredExerciseIds: ['ex-1'],
      passedGateAssessment: true,
    });
    expect(withRevealAndGate).toBe('ASSESSMENT_PASSED');

    const cleanAttempt = { ...revealedAttempt, id: 'a2', usedSolutionReveal: false, maxHintLevelUsed: 2 };
    const mastered = computeLessonMasteryState({
      viewedAt: '2026-11-28T00:00:00Z',
      completedReading: true,
      attemptsForLesson: [cleanAttempt],
      requiredExerciseIds: ['ex-1'],
      passedGateAssessment: true,
    });
    expect(mastered).toBe('MASTERED');

    const dueReview = computeLessonMasteryState({
      viewedAt: '2026-11-28T00:00:00Z',
      completedReading: true,
      attemptsForLesson: [cleanAttempt],
      requiredExerciseIds: ['ex-1'],
      passedGateAssessment: true,
      hasOverdueReview: true,
    });
    expect(dueReview).toBe('REVIEW_NEEDED');
  });

  it('grades assess-p01-mastery across all 5 question types and updates SM-2 schedule', () => {
    const gate = getAssessmentSpec('assess-p01-mastery');
    expect(gate).toBeDefined();
    if (!gate) return;

    const outcome = gradeAssessmentSubmission({
      assessment: gate,
      answers: {
        'p01-q1': 0,
        'p01-q2': [0, 2, 3],
        'p01-q3': -4,
        'p01-q4': '0.0 là falsy nên if not lr bỏ sót 0.0, còn is None kiểm tra đúng None.',
      },
      passedCodeQuestionIds: ['p01-q5'],
    });
    expect(outcome.score).toBe(1);
    expect(outcome.passed).toBe(true);

    const rev1 = updateSm2ReviewSchedule(
      {
        id: 'r1',
        itemId: 'vocab-1',
        itemType: 'VOCABULARY',
        titleVi: 'Aliasing',
        dueAt: '2026-11-28T00:00:00Z',
        intervalDays: 1,
        easeFactor: 2.5,
        repetitions: 1,
        lapses: 0,
        lastReviewedAt: null,
      },
      5,
      new Date('2026-11-28T00:00:00Z'),
    );
    expect(rev1.intervalDays).toBe(6);

    const skillEv = aggregateSkillEvidence({
      skillId: 'skill-py-syntax',
      attempts: [],
      assessmentResults: [
        {
          id: 'res1',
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
    expect(skillEv.masteryState).toBe('ASSESSMENT_PASSED');
  });
});

describe('5. Pyodide Client Watchdog, Stop & Vietnamese Hints', () => {
  it('terminates worker on timeout and translates common Python tracebacks cleanly', async () => {
    const terminateSpy = vi.fn();
    const fakeWorker: WorkerLike = {
      postMessage: vi.fn(),
      terminate: terminateSpy,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    const client = new PyodideRunnerClient(() => fakeWorker);
    const res = await client.run({
      code: 'while True: pass',
      timeoutMs: 30,
    });

    expect(res.status).toBe('timeout');
    expect(terminateSpy).toHaveBeenCalledTimes(1);

    const hint = translatePythonErrorToVi('TypeError: can only concatenate str (not "int") to str');
    expect(hint?.errorType).toBe('TypeError');

    const capped = capOutputText(Array.from({ length: 520 }, (_, i) => `line ${i}`).join('\n'));
    expect(capped.truncated).toBe(true);
  });
});

describe('6. Pure-TS Engines for All 15 Interactive AI Labs', () => {
  it('computes accurate mathematical outputs across all 15 lab engines', () => {
    expect(computeVectorMetrics([3, 0], [0, 4]).cosine).toBeCloseTo(0);
    expect(multiplyMatrices([[1, 2]], [[1], [3]])).toEqual({
      valid: true,
      shape: [1, 1],
      result: [[7]],
    });
    expect(multiplyMatrices([[1, 2]], [[1, 2, 3]]).valid).toBe(false);
    expect(evaluateLinearRegression([{ x: 1, y: 3 }, { x: 2, y: 5 }], 2, 1).mse).toBeCloseTo(0);
    expect(simulateGradientDescent({ startX: 8, targetX: 3, learningRate: 1.2, steps: 4 }).diverged).toBe(true);
    expect(evaluateDecisionBoundary([{ x1: 5, x2: 5, label: 1 }], 1, 1, 0).accuracy).toBe(1);
    expect(evaluatePolynomialFit(6).valMse).toBeGreaterThan(evaluatePolynomialFit(2).valMse);
    expect(evaluatePolynomialFit(8, 0).trainMse).toBeLessThan(evaluatePolynomialFit(1, 0).trainMse);
    expect(evaluatePolynomialFit(8, 0.2).valMse).toBeLessThan(evaluatePolynomialFit(8, 0).valMse);
    expect(computeTwoLayerForward([1, 1], [[1, 0], [0, 1]], [1, 1], 1).prob).toBeGreaterThan(0.8);
    expect(normalizeRgbPixel(255, 0, 0).scaled[0]).toBe(1);
    expect(convolve2DValid([[1, 1, 1], [1, 1, 1], [1, 1, 1]], [[1, 1, 1], [1, 1, 1], [1, 1, 1]])).toEqual([[9]]);
    const padSame = convolve2DValid(
      Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 1)),
      Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => 1)),
      1,
      1,
    );
    expect(padSame.length).toBe(5);
    expect(padSame[0]?.length).toBe(5);
    const strided = convolve2DValid(
      Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 1)),
      Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => 1)),
      1,
      2,
    );
    expect(strided.length).toBe(3);
    expect(pool2D([[1, 5], [3, 9]], 'max')).toEqual([[9]]);
    expect(computeClassificationMetrics([{ prob: 0.9, label: 1 }, { prob: 0.1, label: 0 }], 0.5).f1).toBe(1);
    expect(rankVectorSearch([1, 0], [{ id: 'a', labelVi: 'A', vector: [0, 1] }, { id: 'b', labelVi: 'B', vector: [1, 0] }], 1)[0]?.id).toBe('b');

    const attn = computeScaledDotProductAttention([[1, 0]], [[1, 0], [0, 1]], [[2, 0], [0, 4]]);
    expect((attn.weights[0] ?? []).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);

    expect(simulateRagChunking('a b c d e f g h', 4, 1).chunks.length).toBeGreaterThanOrEqual(2);

    const gtBox = buildBoxMask(6, 6, 1, 1, 3, 3);
    const predBox = buildBoxMask(6, 6, 2, 1, 3, 3);
    const boxOverlap = computeSegmentationOverlap(predBox, gtBox);
    expect(boxOverlap.iou).toBeCloseTo(0.5);
    expect(boxOverlap.dice).toBeCloseTo(2 / 3);
    const overlap = computeSegmentationOverlap([[1, 1], [0, 0]], [[1, 0], [0, 0]]);
    expect(overlap.iou).toBeCloseTo(0.5);
    expect(overlap.dice).toBeCloseTo(2 / 3);
  });
});

describe('7. M5 Security Hardening: Safe URL Allowlist & Pyodide Import Sandbox', () => {
  it('enforces http/https allowlists on external links and blocks // protocol-relative markdown links', () => {
    expect(safeExternalUrl('https://docs.python.org/3/')).toBe('https://docs.python.org/3/');
    expect(safeExternalUrl(' http://localhost:3000/test ')).toBe('http://localhost:3000/test');
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(safeExternalUrl('vbscript:msgbox(1)')).toBeNull();
    expect(safeExternalUrl('file:///C:/Windows/win.ini')).toBeNull();
    expect(safeExternalUrl('//evil.example.com/phish')).toBeNull();
    expect(safeExternalUrl('/learn/lesson-p00-01')).toBeNull();

    expect(safeMarkdownHref('/learn/lesson-p00-01')).toBe('/learn/lesson-p00-01');
    expect(safeMarkdownHref('https://pytorch.org/docs/stable/')).toBe('https://pytorch.org/docs/stable/');
    expect(safeMarkdownHref('//evil.example.com/phish')).toBeNull();
    expect(safeMarkdownHref('javascript:alert(1)')).toBeNull();
  });

  it('blocks js/pyodide/network modules in HARNESS_PYTHON while preserving stdlib and restoring sys.modules', () => {
    const winVenv = path.resolve(process.cwd(), '.venv', 'Scripts', 'python.exe');
    const posixVenv = path.resolve(process.cwd(), '.venv', 'bin', 'python');
    const pythonExe = existsSync(winVenv)
      ? winVenv
      : existsSync(posixVenv)
        ? posixVenv
        : process.platform === 'win32'
          ? 'python'
          : 'python3';

    const driver = `
import json, sys, types
${HARNESS_PYTHON}

fake_js = types.ModuleType("js")
fake_pyodide = types.ModuleType("pyodide")
sys.modules["js"] = fake_js
sys.modules["pyodide"] = fake_pyodide

blocked_snippets = [
    "import js",
    "from js import fetch",
    "import pyodide_js",
    "import pyodide.http",
    "import urllib.request",
    "import http.client",
    "import socket",
    "import importlib; importlib.import_module('js')",
]
results = [json.loads(_aiforge_execute(code, "", "[]")) for code in blocked_snippets]
safe_run = json.loads(_aiforge_execute(
    "import json, math, sqlite3\\nprint(json.dumps({'sqrt': math.sqrt(9), 'sqlite': sqlite3.sqlite_version != ''}))",
    "",
    json.dumps([
        {"id": "t1", "nameVi": "Safe stdlib", "visibility": "VISIBLE", "testCode": "assert math.sqrt(16) == 4"},
        {"id": "t2", "nameVi": "Dynamic stdin source access", "visibility": "HIDDEN", "testCode": "assert '_aiforge_user_code' in globals() and 'sqlite3' in globals()['_aiforge_user_code']"},
    ])
))
print(json.dumps({
    "blockedErrors": [r["runtimeError"] for r in results],
    "restoredJs": sys.modules.get("js") is fake_js,
    "restoredPyodide": sys.modules.get("pyodide") is fake_pyodide,
    "safeStdout": safe_run["stdout"].strip(),
    "safeRuntimeError": safe_run["runtimeError"],
    "safeTestsPassed": all(t["passed"] for t in safe_run["testResults"]) and len(safe_run["testResults"]) == 2
}))
`;

    const raw = execFileSync(pythonExe, ['-c', driver], { encoding: 'utf8' });
    const parsed = JSON.parse(raw) as {
      blockedErrors: string[];
      restoredJs: boolean;
      restoredPyodide: boolean;
      safeStdout: string;
      safeRuntimeError: string;
      safeTestsPassed: boolean;
    };

    expect(parsed.blockedErrors).toHaveLength(8);
    for (const err of parsed.blockedErrors) {
      expect(err).toContain('ImportError');
      expect(translatePythonErrorToVi(err)?.errorType).toBe('SandboxImportError');
    }
    expect(parsed.restoredJs).toBe(true);
    expect(parsed.restoredPyodide).toBe(true);
    expect(parsed.safeRuntimeError).toBe('');
    expect(parsed.safeTestsPassed).toBe(true);
    expect(JSON.parse(parsed.safeStdout)).toEqual({ sqrt: 3, sqlite: true });
  });
});

describe('8. M6 Local Receipt, Mastery Gate & Adaptive Planner Guards', () => {
  it('computes RFC 6234 SHA-256 / RFC 2104 HMAC-SHA256 matching Node crypto and verifies local receipts', () => {
    expect(sha256Hex('ai-forge-v2')).toBe(
      createHash('sha256').update('ai-forge-v2', 'utf8').digest('hex'),
    );
    expect(hmacSha256Hex('secret-key', 'payload-1')).toBe(
      createHmac('sha256', 'secret-key').update('payload-1', 'utf8').digest('hex'),
    );

    const validReceipt = createLocalExerciseReceipt({
      exerciseId: 'ex-p11-04-fill-seed',
      code: 'def set_seed(seed=42):\n    return seed\n',
      passedTests: 3,
      totalTests: 3,
      mutantsVerified: true,
    });
    expect(validReceipt.startsWith('AIFORGE-RECEIPT-V1:ex-p11-04-fill-seed:')).toBe(true);

    const ok = verifyLocalExerciseReceipt(validReceipt, 'ex-p11-04-fill-seed');
    expect(ok.valid).toBe(true);
    expect(ok.passedTests).toBe(3);
    expect(ok.totalTests).toBe(3);

    // Reject wrong exercise ID
    expect(verifyLocalExerciseReceipt(validReceipt, 'ex-p01-01-hello').valid).toBe(false);

    // Reject tampered signature
    const tamperedSig = `${validReceipt.slice(0, -4)}0000`;
    expect(verifyLocalExerciseReceipt(tamperedSig, 'ex-p11-04-fill-seed').valid).toBe(false);

    // Reject partial pass or unverified negativeMutants even if freshly signed
    const partialReceipt = createLocalExerciseReceipt({
      exerciseId: 'ex-p11-04-fill-seed',
      code: 'pass',
      passedTests: 2,
      totalTests: 3,
      mutantsVerified: true,
    });
    expect(verifyLocalExerciseReceipt(partialReceipt, 'ex-p11-04-fill-seed').valid).toBe(false);

    const noMutantReceipt = createLocalExerciseReceipt({
      exerciseId: 'ex-p11-04-fill-seed',
      code: 'pass',
      passedTests: 3,
      totalTests: 3,
      mutantsVerified: false,
    });
    expect(verifyLocalExerciseReceipt(noMutantReceipt, 'ex-p11-04-fill-seed').valid).toBe(false);
  });

  it('enforces MASTERY_GATE CODE_DEBUG hard gate and rejects trivial/spam RUBRIC_SELF_REVIEW', () => {
    const gate = getAssessmentSpec('assess-p01-mastery');
    expect(gate).toBeDefined();
    if (!gate) return;

    const rubricQ = gate.questions.find((q) => q.type === 'RUBRIC_SELF_REVIEW');
    expect(rubricQ).toBeDefined();
    if (!rubricQ) return;

    // Reject <40 chars, word-spam, and off-topic filler
    expect(validateRubricSelfReview('0.0 là falsy ok', rubricQ)).toBe(false);
    expect(
      validateRubricSelfReview(
        'falsy falsy falsy falsy falsy falsy falsy falsy falsy falsy falsy',
        rubricQ,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Hôm nay trời đẹp quá nhưng đoạn văn này không hề nhắc tới Python hay điều kiện gì cả.',
        rubricQ,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Giá trị 0.0 là falsy trong Python nên câu lệnh if not lr bỏ sót 0.0, cần dùng is None để phân biệt.',
        rubricQ,
      ),
    ).toBe(true);

    // Passing `p01-q5: true` without running CODE_DEBUG tests must fail both CODE_DEBUG and the gate
    const failNoCodeDebug = gradeAssessmentSubmission({
      assessment: gate,
      answers: {
        'p01-q1': 0,
        'p01-q2': [0, 2, 3],
        'p01-q3': -4,
        'p01-q4':
          'Giá trị 0.0 là falsy trong Python nên if not lr bỏ sót 0.0, còn is None kiểm tra đúng None.',
        'p01-q5': true,
      },
      passedCodeQuestionIds: [],
    });
    expect(failNoCodeDebug.details.find((d) => d.questionId === 'p01-q5')?.correct).toBe(false);
    expect(failNoCodeDebug.codeDebugTotal).toBe(1);
    expect(failNoCodeDebug.codeDebugPassedCount).toBe(0);
    expect(failNoCodeDebug.codeDebugGateFailed).toBe(true);
    expect(failNoCodeDebug.passed).toBe(false);

    const passWithCodeDebug = gradeAssessmentSubmission({
      assessment: gate,
      answers: {
        'p01-q1': 0,
        'p01-q2': [0, 2, 3],
        'p01-q3': -4,
        'p01-q4':
          'Giá trị 0.0 là falsy trong Python nên if not lr bỏ sót 0.0, còn is None kiểm tra đúng None.',
      },
      passedCodeQuestionIds: ['p01-q5'],
    });
    expect(passWithCodeDebug.codeDebugGateFailed).toBe(false);
    expect(passWithCodeDebug.codeDebugPassedCount).toBe(1);
    expect(passWithCodeDebug.passed).toBe(true);
  });

  it('activates QUICK_REVIEW starting at lesson-p01-09 and enforces 60..420 min/week budgets', () => {
    const diag = getAssessmentSpec('assess-diag-00');
    expect(diag).toBeDefined();
    if (!diag) return;

    const answers: Record<string, unknown> = {};
    const passedCodeIds: string[] = [];
    for (const q of diag.questions) {
      if (q.type === 'SINGLE_CHOICE') answers[q.id] = q.correctIndex;
      else if (q.type === 'MULTI_SELECT') answers[q.id] = q.correctIndices;
      else if (q.type === 'NUMERIC') answers[q.id] = q.numericAnswer;
      else if (q.type === 'RUBRIC_SELF_REVIEW') {
        answers[q.id] =
          'Kiểm tra lại cú pháp Python, tham chiếu mutable, đọc traceback từ dưới lên và chuẩn hóa dữ liệu không làm rò rỉ tập test.';
      } else if (q.type === 'CODE_DEBUG') {
        passedCodeIds.push(q.id);
      }
    }

    const strongResult = scoreDiagnosticAssessment({
      questions: diag.questions,
      answers,
      aiHabitSelfReport: 'never',
      durationMinutes: 14,
      passedCodeQuestionIds: passedCodeIds,
    });
    expect(strongResult.placements.D1_CPP_LOGIC).toBe('QUICK_REVIEW');
    expect(strongResult.placements.D2_PY_SYNTAX).toBe('QUICK_REVIEW');
    expect(strongResult.placements.D3_CODE_REPAIR).toBe('QUICK_REVIEW');
    expect(strongResult.recommendedStartingLessonId).toBe('lesson-p01-09');

    const fastPlan = buildAdaptiveSchedule({
      diagnostic: strongResult,
      weeklyBudgetMinutes: MIN_WEEKLY_BUDGET_MINUTES,
    });
    expect(MIN_WEEKLY_BUDGET_MINUTES).toBe(60);
    expect(MAX_WEEKLY_BUDGET_MINUTES).toBe(420);
    const allFastRefs = fastPlan.weeks.flatMap((w) => w.activities.map((item) => item.refId));
    expect(allFastRefs).not.toContain('lesson-p01-01');
    expect(allFastRefs).not.toContain('lesson-p01-08');
    expect(allFastRefs).toContain('lesson-p01-09');
    for (const w of fastPlan.weeks) {
      expect(w.totalMinutes).toBeLessThanOrEqual(60);
      expect(w.reviewMinutes).toBeGreaterThanOrEqual(15);
    }

    const cappedPlan = buildAdaptiveSchedule({
      diagnostic: strongResult,
      weeklyBudgetMinutes: 999,
    });
    for (const w of cappedPlan.weeks) {
      expect(w.totalMinutes).toBeLessThanOrEqual(MAX_WEEKLY_BUDGET_MINUTES);
      expect(w.reviewMinutes).toBeGreaterThanOrEqual(25);
    }
  });
});
