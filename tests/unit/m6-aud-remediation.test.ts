import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createLocalExerciseReceipt, verifyLocalExerciseReceipt } from '@/lib/code-runner/localReceipt';
import { gradeAssessmentSubmission, validateRubricSelfReview } from '@/lib/assessments/mastery';
import { LAB_CATALOG } from '@/lib/labs/engines';
import {
  loadAllAssessmentsServer,
  loadAllAuthoredLessons,
  loadAllExercises,
} from '@/lib/content/serverContent';
import { GRAPH_LESSONS, WEEKLY_PLAN } from '@/lib/content/curriculum';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';
import { resolvePythonExecutable } from '../../scripts/resolve-python.mjs';

const ROOT = process.cwd();

function detectPythonWithTorch(pyExe = resolvePythonExecutable(ROOT)): boolean {
  const res = spawnSync(pyExe, ['-c', 'import torch'], { cwd: ROOT, encoding: 'utf8' });
  return res.status === 0;
}

describe('Milestone 6 Cycle 1 Audit Remediation (AUD-01..AUD-10 + Section 6.5)', () => {
  it('AUD-01: reclassifies ex-p11-04-fill-seed to Pyodide, validates torch requirement on GPU coding tasks, and runs real verify:exercise receipts', () => {
    const exercises = loadAllExercises();
    const fillSeed = exercises.find((e) => e.id === 'ex-p11-04-fill-seed');
    expect(fillSeed).toBeDefined();
    expect(fillSeed?.executionRuntime).toBe('PYODIDE_BROWSER');
    expect(fillSeed?.requiredPackages).toContain('numpy');

    const codingModalities = new Set(['FILL_BLANK', 'DEBUG_REPAIR', 'COLD_START']);
    const gpuCoding = exercises.filter(
      (e) => e.executionRuntime === 'LOCAL_RTX4060_GPU' && codingModalities.has(e.modality),
    );
    expect(gpuCoding.length).toBeGreaterThanOrEqual(20);
    for (const ex of gpuCoding) {
      expect(
        ex.requiredPackages.some((p) => p === 'torch' || p === 'torchvision'),
        `${ex.id} uses LOCAL_RTX4060_GPU without requiring torch/torchvision`,
      ).toBe(true);
    }

    const tmpDir = mkdtempSync(path.join(tmpdir(), 'aiforge-aud01-'));
    try {
      const pyExe = resolvePythonExecutable(ROOT);
      const stdlibEx = exercises.find((e) => e.id === 'ex-p01-01-debug-alias')!;
      const starterPath = path.join(tmpDir, 'starter.py');
      const refPath = path.join(tmpDir, 'ref.py');
      writeFileSync(starterPath, stdlibEx.starterCode ?? '', 'utf8');
      writeFileSync(refPath, stdlibEx.referenceSolution, 'utf8');

      const failRes = spawnSync(
        'node',
        ['scripts/verify-exercise/verify.mjs', stdlibEx.id, starterPath],
        { cwd: ROOT, env: { ...process.env, AIFORGE_PYTHON: pyExe }, encoding: 'utf8' },
      );
      expect(failRes.status).not.toBe(0);
      expect(`${failRes.stdout}\n${failRes.stderr}`).not.toContain('AIFORGE-RECEIPT-V1:');

      const passRes = spawnSync(
        'node',
        ['scripts/verify-exercise/verify.mjs', stdlibEx.id, refPath],
        { cwd: ROOT, env: { ...process.env, AIFORGE_PYTHON: pyExe }, encoding: 'utf8' },
      );
      expect(passRes.status).toBe(0);
      const receiptLine = (passRes.stdout ?? '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l.startsWith('AIFORGE-RECEIPT-V1:'));
      expect(receiptLine).toBeDefined();
      expect(verifyLocalExerciseReceipt(receiptLine!, stdlibEx.id).valid).toBe(true);
      expect(verifyLocalExerciseReceipt(receiptLine!, 'ex-p05-01-debug-zero-grad').valid).toBe(false);

      const tampered = `${receiptLine!.slice(0, -4)}ffff`;
      expect(verifyLocalExerciseReceipt(tampered, stdlibEx.id).valid).toBe(false);

      const unverifiedMutants = createLocalExerciseReceipt({
        exerciseId: stdlibEx.id,
        code: stdlibEx.referenceSolution,
        passedTests: stdlibEx.testCases?.length ?? 1,
        totalTests: stdlibEx.testCases?.length ?? 1,
        mutantsVerified: false,
      });
      expect(verifyLocalExerciseReceipt(unverifiedMutants, stdlibEx.id).valid).toBe(false);

      const hasVenv = existsSync(path.join(ROOT, '.venv', 'Scripts', 'python.exe')) ||
        existsSync(path.join(ROOT, '.venv', 'bin', 'python'));
      const torchAvailable = detectPythonWithTorch(pyExe);
      if (hasVenv) {
        expect(torchAvailable, `Expected torch in project virtualenv (${pyExe})`).toBe(true);
      }
      if (torchAvailable) {
        const gpuEx = exercises.find((e) => e.id === 'ex-p05-01-debug-zero-grad')!;
        const gpuStarter = path.join(tmpDir, 'gpu_starter.py');
        const gpuRef = path.join(tmpDir, 'gpu_ref.py');
        writeFileSync(gpuStarter, gpuEx.starterCode ?? '', 'utf8');
        writeFileSync(gpuRef, gpuEx.referenceSolution, 'utf8');

        const gpuFail = spawnSync(
          'node',
          ['scripts/verify-exercise/verify.mjs', gpuEx.id, gpuStarter],
          { cwd: ROOT, env: { ...process.env, AIFORGE_PYTHON: pyExe }, encoding: 'utf8' },
        );
        expect(gpuFail.status).not.toBe(0);

        const gpuPass = spawnSync(
          'node',
          ['scripts/verify-exercise/verify.mjs', gpuEx.id, gpuRef],
          { cwd: ROOT, env: { ...process.env, AIFORGE_PYTHON: pyExe }, encoding: 'utf8' },
        );
        expect(gpuPass.status).toBe(0);
        const gpuReceipt = (gpuPass.stdout ?? '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .find((l) => l.startsWith('AIFORGE-RECEIPT-V1:'));
        expect(gpuReceipt).toBeDefined();
        expect(verifyLocalExerciseReceipt(gpuReceipt!, gpuEx.id).valid).toBe(true);
      }
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 30_000);

  it('AUD-02: fails ANY MASTERY_GATE when CODE_DEBUG fails (even with 100% other items & ans=true spoof) and blocks 15-char rubric filler', () => {
    const assessments = loadAllAssessmentsServer();
    const gatesWithCode = assessments.filter(
      (a) => a.kind === 'MASTERY_GATE' && a.questions.some((q) => q.type === 'CODE_DEBUG'),
    );
    expect(gatesWithCode.length).toBeGreaterThanOrEqual(5);

    for (const gate of gatesWithCode) {
      const answers: Record<string, unknown> = {};
      const codeIds: string[] = [];

      for (const q of gate.questions) {
        if (q.type === 'SINGLE_CHOICE') {
          answers[q.id] = q.correctIndex;
        } else if (q.type === 'MULTI_SELECT') {
          answers[q.id] = q.correctIndices;
        } else if (q.type === 'NUMERIC') {
          answers[q.id] = q.numericAnswer;
        } else if (q.type === 'RUBRIC_SELF_REVIEW') {
          expect(validateRubricSelfReview('ok 1234567890123', q)).toBe(false);
          const validText = `${q.explanationVi} ${(q.rubricChecklistVi ?? []).join(' ')} vì nên cần đảm bảo đúng nguyên lý kỹ thuật.`;
          expect(validateRubricSelfReview(validText, q), `${gate.id}#${q.id}`).toBe(true);
          answers[q.id] = validText;
        } else if (q.type === 'CODE_DEBUG') {
          codeIds.push(q.id);
          answers[q.id] = true; // Attempt legacy boolean bypass spoof
        }
      }

      const failRes = gradeAssessmentSubmission({
        assessment: gate,
        answers,
        passedCodeQuestionIds: [],
      });
      expect(failRes.codeDebugGateFailed, `${gate.id} must flag codeDebugGateFailed`).toBe(true);
      expect(failRes.passed, `${gate.id} must NOT pass without CODE_DEBUG`).toBe(false);

      const passRes = gradeAssessmentSubmission({
        assessment: gate,
        answers,
        passedCodeQuestionIds: codeIds,
      });
      expect(passRes.codeDebugGateFailed).toBe(false);
      expect(passRes.passed, `${gate.id} passes when all non-code and CODE_DEBUG pass`).toBe(true);
    }
  });

  it('AUD-03: verifies new non-trivial components exist in Portfolio Projects 1-3 & Research Extension', () => {
    const p1Dataset = readFileSync(
      path.join(ROOT, 'projects/project-1-image-classifier/reference/src/dataset.py'),
      'utf8',
    );
    const p1Train = readFileSync(
      path.join(ROOT, 'projects/project-1-image-classifier/reference/src/train.py'),
      'utf8',
    );
    expect(p1Dataset).toMatch(/color_jitter/i);
    expect(p1Train).toContain('explanation_output_path');

    const p2Encoders = readFileSync(
      path.join(ROOT, 'projects/project-2-visual-search/reference/src/encoders.py'),
      'utf8',
    );
    expect(p2Encoders).toContain('class OpenCLIPEncoder');

    const p3Retriever = readFileSync(
      path.join(ROOT, 'projects/project-3-rag-system/reference/src/retriever.py'),
      'utf8',
    );
    const p3Grounding = readFileSync(
      path.join(ROOT, 'projects/project-3-rag-system/reference/src/grounding.py'),
      'utf8',
    );
    expect(p3Retriever).toContain('class DenseVectorRetriever');
    expect(p3Retriever).toContain('class HybridRRFRetriever');
    expect(p3Grounding).toContain('class ExtractiveGroundedGenerator');
    expect(p3Grounding).toContain('class OptionalLocalLLMAdapter');

    expect(existsSync(path.join(ROOT, 'projects/research-extension/reference/run_ablation.py'))).toBe(true);
    expect(existsSync(path.join(ROOT, 'projects/research-extension/starter/run_ablation.py'))).toBe(true);
  });

  it('AUD-05, AUD-06, AUD-08, AUD-10: validates /labs links, 15 lab linkedLessonIds, ReLU wording, no duplicate lesson paragraphs, and smooth W12/W13 + dynamic CTA', () => {
    const lessons = loadAllAuthoredLessons();
    const validLabIds = new Set(LAB_CATALOG.map((l) => l.id));
    const validLessonIds = new Set(GRAPH_LESSONS.map((l) => l.id));

    for (const [lid, lesson] of Object.entries(lessons)) {
      const serialized = JSON.stringify(lesson);
      for (const match of serialized.matchAll(/\/labs\/([a-z0-9-]+)/g)) {
        expect(validLabIds.has(match[1]!), `${lid} links to unknown lab /labs/${match[1]}`).toBe(true);
      }

      // Guard against accidental copy-paste paragraph duplication
      const stepBlocks = lesson.stepByStepExplanationMarkdownVi
        .split(/\r?\n\r?\n/)
        .map((b) => b.trim())
        .filter((b) => b.length > 60);
      expect(
        new Set(stepBlocks).size,
        `${lid} contains duplicate long paragraphs in stepByStepExplanationMarkdownVi`,
      ).toBe(stepBlocks.length);
    }

    const labMap = new Map(LAB_CATALOG.map((l) => [l.id, l.linkedLessonId]));
    for (const lab of LAB_CATALOG) {
      expect(validLessonIds.has(lab.linkedLessonId), `${lab.id} invalid linkedLessonId`).toBe(true);
    }
    expect(labMap.get('lab-02-matrix-mult')).toBe('lesson-p03-02');
    expect(labMap.get('lab-04-gradient-descent')).toBe('lesson-p03-08');
    expect(labMap.get('lab-09-conv2d')).toBe('lesson-p06-03');
    expect(labMap.get('lab-10-pooling')).toBe('lesson-p06-04');
    expect(labMap.get('lab-15-iou-dice')).toBe('lesson-p10-03');

    const p0605Raw = readFileSync(path.join(ROOT, 'content/lessons/phase-06/lesson-p06-05.json'), 'utf8');
    expect(p0605Raw).toContain('hàm kích hoạt phi tuyến tính');
    expect(p0605Raw).not.toContain('hàm kích hoạt tuyến tính');

    const p0707 = lessons['lesson-p07-07'];
    expect(p0707?.stepByStepExplanationMarkdownVi).toContain('InfoNCE');

    const w12 = WEEKLY_PLAN.weeks.find((w) => w.week === 12);
    const w13 = WEEKLY_PLAN.weeks.find((w) => w.week === 13);
    expect(w12).toBeDefined();
    expect(w13).toBeDefined();
    expect(w12!.totalMinutes).toBeLessThanOrEqual(420);
    expect(w13!.totalMinutes).toBeLessThanOrEqual(420);
    const w12Proj = w12!.activities.find((a) => a.refId === 'proj-1-image-classifier');
    const w13Proj = w13!.activities.find((a) => a.refId === 'proj-1-image-classifier');
    expect(w12Proj?.minutes).toBeLessThanOrEqual(180);
    expect(w13Proj?.minutes).toBeGreaterThanOrEqual(60);

    const sched0 = buildAdaptiveSchedule({ diagnostic: null, completedRefIds: new Set() });
    const sched1 = buildAdaptiveSchedule({
      diagnostic: null,
      completedRefIds: new Set([sched0.nextRecommendedRefId!]),
    });
    expect(sched0.nextRecommendedRefId).toBeTruthy();
    expect(sched1.nextRecommendedRefId).toBeTruthy();
    expect(sched1.nextRecommendedRefId).not.toBe(sched0.nextRecommendedRefId);
  });

  it('AUD-07 & Section 6.5: all 10 root release docs & Windows launcher exist with honest commands and disabled default AI mentor', () => {
    const requiredRootFiles = [
      'LICENSE',
      'THIRD_PARTY_NOTICES.md',
      'README.md',
      'WINDOWS_SETUP.md',
      'LEARNER_GUIDE.md',
      'ARCHITECTURE.md',
      'CURRICULUM_GUIDE.md',
      'CONTRIBUTING.md',
      '.env.example',
      'start-ai-forge.bat',
    ];
    for (const file of requiredRootFiles) {
      const full = path.join(ROOT, file);
      expect(existsSync(full), `Missing root deliverable: ${file}`).toBe(true);
      expect(readFileSync(full, 'utf8').trim().length, `Empty root deliverable: ${file}`).toBeGreaterThan(20);
    }

    const envEx = readFileSync(path.join(ROOT, '.env.example'), 'utf8');
    expect(envEx).toContain('AI_FORGE_AI_MENTOR_ENABLED=false');
    expect(envEx).toContain('http://127.0.0.1:3000');

    const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('0 HUMAN_REVIEWED');
    expect(readme).toContain('http://127.0.0.1:3000');
    expect(readme).toContain('npm.cmd run verify:all');
    expect(readme).toContain('npm.cmd run verify:exercise');

    const notices = readFileSync(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8');
    expect(notices).toContain('f5c9b4ac005ef93cc2200b565387f658660859e9');

    const license = readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');
    expect(license).toContain('MIT License');

    // Keep readdirSync referenced cleanly
    expect(readdirSync(path.join(ROOT, 'content/lessons')).length).toBe(14);
  });
});
