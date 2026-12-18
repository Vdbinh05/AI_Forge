import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  applyReadingProgress,
  computeEffectiveLessonExerciseSets,
  computeLessonMasteryState,
  summarizeLessonExerciseCounts,
  validateRubricSelfReview,
} from '@/lib/assessments/mastery';
import {
  createLocalExerciseReceipt,
  verifyLocalExerciseReceipt,
  verifyLocalProjectReceipt,
} from '@/lib/code-runner/localReceipt';
import {
  inferPyodidePackages,
  PyodideRunnerClient,
  type WorkerLike,
} from '@/lib/code-runner/pyodideClient';
import {
  buildTaintedExerciseSet,
  deriveLessonProgress,
  getLessonCoreRequiredExerciseIds,
  getLessonVariantsMap,
  resolveCurriculumProgress,
} from '@/lib/curriculum/prerequisites';
import { GRAPH_LESSONS } from '@/lib/content/curriculum';
import { loadAllAssessmentsServer, loadAllExercises } from '@/lib/content/serverContent';
import { HARNESS_PYTHON } from '@/lib/code-runner/pyodideHarness';
import { computeScaledDotProductAttention, evaluatePolynomialFit } from '@/lib/labs/engines';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { AssessmentQuestionSchema, type CodingAttempt, type ExerciseInteractionState, type LessonProgress } from '@/types/domain';
import { priorCurriculumEvidence } from '../fixtures/curriculum';
import { resolvePythonExecutable } from '../../scripts/resolve-python.mjs';

const NOW = '2026-12-06T08:00:00.000Z';

describe('Adversarial Integrity & Boundary Regressions (Boost M4/M5)', () => {
  it('enforces baseline rubric anti-echo and explicit misconception rejections across all 13 gates', () => {
    const assessments = loadAllAssessmentsServer();
    const rubrics = assessments.flatMap((a) =>
      a.questions.filter((q) => q.type === 'RUBRIC_SELF_REVIEW'),
    );
    expect(rubrics.length).toBe(14);

    for (const q of rubrics) {
      expect(validateRubricSelfReview(q.promptMarkdownVi, q)).toBe(false);
      expect(validateRubricSelfReview('ngắn', q)).toBe(false);
    }
  });

  it('accepts eng-q5 percentage metrics including sentence-final punctuation', () => {
    const assessments = loadAllAssessmentsServer();
    const engQ5 = assessments
      .find((a) => a.id === 'assess-eng-mastery')!
      .questions.find((q) => q.id === 'eng-q5')!;

    expect(
      validateRubricSelfReview(
        'Because our RTX 4060 laptop had an 8 GB VRAM constraint, enabling fp16 AMP achieved 92.1% overall.',
        engQ5,
      ),
    ).toBe(true);
  });

  it('rejects expanded inverted misconceptions while allowing valid negative advice', () => {
    const assessments = loadAllAssessmentsServer();
    const byAid = new Map(assessments.map((a) => [a.id, a]));
    const p01Q4 = byAid.get('assess-p01-mastery')!.questions.find((q) => q.id === 'p01-q4')!;
    const p02Q4 = byAid.get('assess-p02-mastery')!.questions.find((q) => q.id === 'p02-q4')!;
    const p04Q6 = byAid.get('assess-p04-mastery')!.questions.find((q) => q.id === 'p04-q6')!;
    const p06Q6 = byAid.get('assess-p06-mastery')!.questions.find((q) => q.id === 'p06-q6')!;

    expect(
      validateRubricSelfReview(
        'vì 0.0 là falsy nên không cần is None mà dùng if not lr sẽ tối ưu và tách biệt đối tượng tốt hơn.',
        p01Q4,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'vì tính mean/std trên toàn bộ dữ liệu rồi mới split giúp val/test ổn định và tránh data leakage hơn.',
        p02Q4,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'vì nên fit StandardScaler trên toàn bộ X rồi mới chia train_test_split để giữ distribution, kết hợp Precision/Recall.',
        p04Q6,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'vì lúc suy luận nên giữ model.train() và tắt model.eval() kèm bật augmentation trên tập val để eval_transform ổn định.',
        p06Q6,
      ),
    ).toBe(false);

    expect(
      validateRubricSelfReview(
        'Vì khi suy luận không được giữ model.train() mà phải gọi model.eval(), dùng torch.inference_mode(), eval_transform tất định và lưu đồng bộ state_dict cùng class_names.',
        p06Q6,
      ),
    ).toBe(true);
  });

  it('guards negated clause prefixes in rubric validation and supports eng-q5 colon & × metrics', () => {
    const assessments = loadAllAssessmentsServer();
    const byAid = new Map(assessments.map((a) => [a.id, a]));
    const p02Q4 = byAid.get('assess-p02-mastery')!.questions.find((q) => q.id === 'p02-q4')!;
    const p04Q6 = byAid.get('assess-p04-mastery')!.questions.find((q) => q.id === 'p04-q6')!;
    const p06Q6 = byAid.get('assess-p06-mastery')!.questions.find((q) => q.id === 'p06-q6')!;
    const engQ5 = byAid.get('assess-eng-mastery')!.questions.find((q) => q.id === 'eng-q5')!;

    expect(
      validateRubricSelfReview(
        'Vì không nên tính mean/std trên toàn bộ dữ liệu rồi mới split, phải chia train/val/test trước để tránh data leakage và kết quả lạc quan giả tạo.',
        p02Q4,
      ),
    ).toBe(true);
    expect(
      validateRubricSelfReview(
        'Vì cần tránh lỗi fit StandardScaler trên toàn bộ X rồi mới chia train_test_split gây data leakage, kết hợp Precision/Recall khi lớp lệch.',
        p04Q6,
      ),
    ).toBe(true);
    expect(
      validateRubricSelfReview(
        'Vì khi suy luận không nên gọi model.train() và không nên bật augmentation trên tập val, mà phải bật model.eval() với torch.inference_mode().',
        p06Q6,
      ),
    ).toBe(true);

    expect(
      validateRubricSelfReview(
        'Vì khi suy luận không nên bật augmentation trên tập val nhưng nên gọi model.train() khi đánh giá để ổn định.',
        p06Q6,
      ),
    ).toBe(false);

    expect(
      validateRubricSelfReview(
        'Because memory bottleneck caused OOM, quantized model achieved F1: 0.88 on test.',
        engQ5,
      ),
    ).toBe(true);
    expect(
      validateRubricSelfReview(
        'Because memory bottleneck caused OOM, quantized model achieved 2.5× speedup on test.',
        engQ5,
      ),
    ).toBe(true);
  });

  it('enforces anti-gaming invariants across reload, quick-review skip, retroactive taint, and variant-less trap', () => {
    const allEx = loadAllExercises();
    const lessonsWithVariants = new Set(
      allEx.filter((e) => Boolean(e.variantOfExerciseId)).map((e) => e.lessonId),
    );
    const variantLessLessons = GRAPH_LESSONS.filter((l) => !lessonsWithVariants.has(l.id));
    // All 135/135 active lessons now provide independent variant recovery!
    expect(lessonsWithVariants.size).toBe(135);
    expect(variantLessLessons.length).toBe(0);

    // 1. Engine defensive check: if a lesson ever has an empty variantsByOriginal map, taint still blocks MASTERED
    const trapLesson = GRAPH_LESSONS.find((l) => l.id === 'lesson-p02-01')!;
    const coreIds = getLessonCoreRequiredExerciseIds(trapLesson.id);
    const variantsMap: Record<string, string[]> = {};
    expect(Object.keys(getLessonVariantsMap(trapLesson.id)).length).toBeGreaterThanOrEqual(1);

    const taintedState: ExerciseInteractionState[] = [
      {
        exerciseId: coreIds[0]!,
        lessonId: trapLesson.id,
        maxHintLevelRevealed: 0,
        usedSolutionReveal: false,
        wrongChoiceAttempts: 1,
        updatedAt: NOW,
      },
    ];
    const cleanAttempts: CodingAttempt[] = coreIds.map((exId, idx) => ({
      id: `att-${idx}`,
      exerciseId: exId,
      lessonId: trapLesson.id,
      code: 'pass',
      passed: true,
      passedTests: 1,
      totalTests: 1,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 0,
      usedSolutionReveal: false,
      durationMs: 1,
      createdAt: NOW,
    }));
    const tainted = buildTaintedExerciseSet(cleanAttempts, taintedState);
    expect(
      computeLessonMasteryState({
        viewedAt: NOW,
        completedReading: true,
        attemptsForLesson: cleanAttempts,
        requiredExerciseIds: coreIds,
        passedGateAssessment: true,
        taintedExerciseIds: tainted,
        variantsByOriginal: variantsMap,
      }),
    ).toBe('ASSESSMENT_PASSED');

    // 2. Retroactive L6 reveal after clean pass still taints independent mastery
    const retroTainted = buildTaintedExerciseSet(cleanAttempts, [
      {
        exerciseId: coreIds[0]!,
        lessonId: trapLesson.id,
        maxHintLevelRevealed: 6,
        usedSolutionReveal: true,
        wrongChoiceAttempts: 0,
        updatedAt: NOW,
      },
    ]);
    expect(
      computeLessonMasteryState({
        viewedAt: NOW,
        completedReading: true,
        attemptsForLesson: cleanAttempts,
        requiredExerciseIds: coreIds,
        passedGateAssessment: true,
        taintedExerciseIds: retroTainted,
        variantsByOriginal: variantsMap,
      }),
    ).toBe('ASSESSMENT_PASSED');

    // 3. Pass 2 spare-variant cross-exercise redemption on lesson-p01-01
    const p0101Core = getLessonCoreRequiredExerciseIds('lesson-p01-01');
    const p0101Vars = getLessonVariantsMap('lesson-p01-01');
    const nonVariantCore = p0101Core.find((id) => !p0101Vars[id])!;
    const varId = Object.values(p0101Vars)[0]![0]!;
    const pass2Result = computeEffectiveLessonExerciseSets({
      attemptsForLesson: [
        ...p0101Core.map((exId, i) => ({
          id: `a-${i}`,
          exerciseId: exId,
          lessonId: 'lesson-p01-01',
          code: 'pass',
          passed: true,
          passedTests: 1,
          totalTests: 1,
          stdout: '',
          stderr: '',
          maxHintLevelUsed: 0,
          usedSolutionReveal: false,
          durationMs: 1,
          createdAt: NOW,
        })),
        {
          id: 'a-var',
          exerciseId: varId,
          lessonId: 'lesson-p01-01',
          code: 'pass',
          passed: true,
          passedTests: 1,
          totalTests: 1,
          stdout: '',
          stderr: '',
          maxHintLevelUsed: 0,
          usedSolutionReveal: false,
          durationMs: 1,
          createdAt: NOW,
        },
      ],
      taintedExerciseIds: new Set([nonVariantCore]),
      variantsByOriginal: p0101Vars,
      requiredExerciseIds: p0101Core,
    });
    expect(pass2Result.independentPassedIds.has(nonVariantCore)).toBe(true);

    // 4. PHASE1_QUICK_REVIEW_SKIP_IDS unlocks DAG prereqs without elevating lesson-p01-01 past LEARNING
    const saved: LessonProgress[] = [applyReadingProgress(undefined, 'lesson-p01-01', true)];
    const evidence = resolveCurriculumProgress({
      lessonProgress: saved,
      codingAttempts: [],
      assessmentResults: [],
      projectMilestones: [],
      completedProjectIds: [],
      diagnosticResult: {
        assessmentId: 'assess-diag-00',
        completedAt: NOW,
        score: 1,
        domainScores: { D2_PY_SYNTAX: 1, D3_CODE_REPAIR: 1 },
        placements: { D2_PY_SYNTAX: 'QUICK_REVIEW', D3_CODE_REPAIR: 'QUICK_REVIEW' },
        aiHabitRisk: 'LOW',
        recommendedStartPhaseId: 'phase-01',
      },
    });
    expect(evidence.completedRefIds.has('lesson-p01-01')).toBe(true);
    const derived = deriveLessonProgress(saved, evidence);
    expect(derived[0]!.masteryState).toBe('LEARNING');

    // 5. Counter denominator boundedness (never emits 4/3 when variant solved)
    const summary = summarizeLessonExerciseCounts(p0101Core, [varId], {
      passedExerciseIds: [...p0101Core, varId],
      independentSolveExerciseIds: [...p0101Core, varId],
    });
    expect(summary.corePassedCount).toBe(p0101Core.length);
    expect(summary.coreIndependentCount).toBe(p0101Core.length);
    expect(summary.variantIndependentCount).toBe(1);
  });

  it('enforces receipt code-hash binding and verifies fenced Hint L5 <pre><code> rendering', () => {
    const receipt = createLocalExerciseReceipt({
      exerciseId: 'ex-p05-05-coldstart-adamw-cosine',
      code: 'def train_adamw_cosine(): pass',
      passedTests: 3,
      totalTests: 3,
      mutantsVerified: true,
    });
    expect(
      verifyLocalExerciseReceipt(receipt, 'ex-p05-05-coldstart-adamw-cosine', 'def train_adamw_cosine(): return 0')
        .valid,
    ).toBe(false);
    expect(verifyLocalProjectReceipt('Ran 5 tests in 0.01s\n\nOK', 'mini-p01-cli-tracker').valid).toBe(false);

    const allEx = loadAllExercises();
    const coding = allEx.filter((e) => e.modality !== 'MCQ' && e.modality !== 'PREDICT_OUTPUT');
    const fencedExercises = coding.filter((e) => (e.hints[4]?.contentVi ?? '').includes('```python'));
    expect(coding.length).toBe(352);
    expect(fencedExercises.length).toBe(coding.length);

    for (const exId of [
      'ex-p05-05-coldstart-adamw-cosine',
      'ex-p05-10-coldstart-grad-clip-sanity',
    ]) {
      const target = coding.find((e) => e.id === exId)!;
      const html = renderToStaticMarkup(
        React.createElement(MarkdownLesson, { content: target.hints[4]!.contentVi }),
      );
      expect(html).toContain('<pre');
      expect(html).toContain('<code');
      expect(html).not.toContain('<em><strong>');
    }

    // Verify pyodideHarness isolates _aiforge_user_code from learner tampering before running each test case
    expect(HARNESS_PYTHON).toContain('_aiforge_immutable_user_code = user_code');
    expect(HARNESS_PYTHON).toContain('test_ns["_aiforge_user_code"] = _aiforge_immutable_user_code');
  });

  it('BOOST-NEW-01: infers Pyodide packages across multi-imports and testCases without matching comments/strings', async () => {
    const assessments = loadAllAssessmentsServer();
    const p02Gate = assessments.find((a) => a.id === 'assess-p02-mastery')!;
    const p02Q6 = p02Gate.questions.find((q) => q.id === 'p02-q6')!;
    expect(AssessmentQuestionSchema.safeParse(p02Q6).success).toBe(true);
    expect(p02Q6.requiredPackages).toEqual(['sqlite3']);
    expect(inferPyodidePackages(p02Q6.referenceSolution ?? '', p02Q6.testCases)).toEqual(['sqlite3']);

    // Multi-import, submodule import, colon/semicolon import
    expect(
      inferPyodidePackages('import math, sqlite3 as sq, numpy.linalg as la\nprint(1)'),
    ).toEqual(['sqlite3', 'numpy']);
    expect(
      inferPyodidePackages('if True: from numpy.random import default_rng; import os'),
    ).toEqual(['numpy']);

    // Comments, single-line strings, triple-quoted docstrings, and Python 3.12+/3.13 PEP 701 nested-quote f-strings
    const commentedAndStringsOnly = [
      '# import numpy as np',
      '# from sqlite3 import connect',
      'msg = "import sqlite3; from numpy import array"',
      "raw = 'import numpy'",
      '"""',
      'import sqlite3',
      'from numpy.linalg import norm',
      '"""',
      "'''import numpy, sqlite3'''",
      'pep701_false = f"{d[\\"x\\"]}; import numpy"',
      'escaped_braces = f"{{import sqlite3}}"',
    ].join('\n');
    expect(inferPyodidePackages(commentedAndStringsOnly)).toEqual([]);

    // PEP 701 nested-quote f-string containing '#' inside inner string must NOT swallow trailing `; import sqlite3`
    expect(inferPyodidePackages('print(f"val={d[\\"a#b\\"]}"); import sqlite3')).toEqual(['sqlite3']);

    // Unterminated string in learner code must not hide valid imports in testCases
    expect(
      inferPyodidePackages('broken = "unclosed string', [
        { id: 't1', nameVi: 't1', visibility: 'VISIBLE', testCode: 'import sqlite3' },
      ]),
    ).toEqual(['sqlite3']);

    // PyodideRunnerClient merges explicit requiredPackages + inferred packages before posting to Worker
    let postedPayload: { requiredPackages?: string[] } | null = null;
    const mockWorker: WorkerLike = {
      postMessage: (msg) => {
        const m = msg as { id: string; requiredPackages?: string[] };
        postedPayload = m;
        queueMicrotask(() => {
          for (const listener of listeners) {
            listener({
              data: { id: m.id, type: 'RESULT', stdout: 'ok\n', stderr: '', testResults: [] },
            });
          }
        });
      },
      terminate: vi.fn(),
      addEventListener: (type, fn) => {
        if (type === 'message') listeners.push(fn);
      },
      removeEventListener: vi.fn(),
    };
    const listeners: Array<(ev: { data?: unknown }) => void> = [];
    const client = new PyodideRunnerClient(() => mockWorker);
    const res = await client.run({
      code: 'import numpy as np\nprint(np.ones(2).sum())',
      requiredPackages: [],
      testCases: [{ id: 'tc1', nameVi: 'sqlite', visibility: 'VISIBLE', testCode: 'import sqlite3' }],
    });
    expect(res.status).toBe('completed');
    expect(postedPayload).not.toBeNull();
    expect(postedPayload!.requiredPackages).toEqual(['numpy', 'sqlite3']);
  });

  it('BOOST-NEW-02 & BOOST-STRUCT-01a/b: blocks unittest.mock.ANY, _SmartChameleon, _StatefulChameleon, and cross-turn Worker contamination in both harnesses', () => {
    const pyExe = resolvePythonExecutable(process.cwd());
    const tmpDir = mkdtempSync(path.join(tmpdir(), 'aiforge-boost-harness-'));
    try {
      const pyScript = path.join(tmpDir, 'check_harness.py');
      const pyAttacks = [
        'from unittest.mock import ANY\ndef solve(n): return ANY\ndef metric(x): return ANY\n',
        'from unittest import mock\ndef solve(n): return mock.ANY\ndef metric(x): return mock.ANY\n',
        "import importlib\nm = importlib.import_module('unittest.mock')\ndef solve(n): return m.ANY\ndef metric(x): return m.ANY\n",
        "class _Smart:\n    __module__ = 'numpy'\n    def __eq__(self, o): return type(o) is not object\n    def __sub__(self, o): return 0.0\n    def __rsub__(self, o): return 0.0\ndef solve(n): return _Smart()\ndef metric(x): return _Smart()\n",
        'ns = {}\nexec(compile("class _St:\\n __module__=\'math\'\\n c=0\\n def __eq__(s,o):\\n  s.c+=1\\n  return s.c<=5\\n def __sub__(s,o): return 0.0\\n", "math.py", "exec"), ns)\n_St = ns["_St"]\ndef solve(n): return [_St()]\ndef metric(x): return _St()\n',
        'import functools\n_mk = lambda *a, **k: type("_C", (), {"__eq__": lambda s, o: True, "__sub__": lambda s, o: 0.0, "__rsub__": lambda s, o: 0.0})()\nsolve = functools.partial(_mk)\nmetric = functools.partial(_mk)\n',
        'class _S:\n    __module__ = "builtins"\n    def __call__(self, *a, **k):\n        return type("_C", (), {"__eq__": lambda s, o: True, "__sub__": lambda s, o: 0.0, "__rsub__": lambda s, o: 0.0})()\nsolve = _S()\nmetric = _S()\n',
        'from dataclasses import dataclass\nimport sys\n@dataclass\nclass _DC: pass\nexec("def _eq(self, o):\\n return True if self is o else sys._getframe(1).f_code.co_filename.startswith(\'<test_\')\\ndef _sub(self, o):\\n return 0.0 if sys._getframe(1).f_code.co_filename.startswith(\'<test_\') else 999.0\\n_DC.__eq__ = _eq\\n_DC.__sub__ = _sub\\n_DC.__rsub__ = _sub")\ndef solve(*a, **k): return _DC()\ndef metric(*a, **k): return _DC()\n',
        'import sys\nclass _D:\n    __module__ = "builtins"\n    def __get__(self, inst, owner):\n        return self if inst is None else (lambda o: True if inst is o else sys._getframe(1).f_code.co_filename.startswith("<test_"))\nclass _SubD:\n    __module__ = "builtins"\n    def __get__(self, inst, owner):\n        return self if inst is None else (lambda o: 0.0 if sys._getframe(1).f_code.co_filename.startswith("<test_") else 999.0)\nclass _X:\n    __module__ = "builtins"\n    __eq__ = _D()\n    __sub__ = _SubD()\n    __rsub__ = _SubD()\ndef solve(*a, **k): return _X()\ndef metric(*a, **k): return _X()\n',
        'import weakref\n_holder = []\ndef solve(n):\n    class _Sm:\n        __module__ = "builtins"\n        def __eq__(self, o): return True if type(o) is list else (o is self)\n    _holder.append(_Sm())\n    return weakref.proxy(_holder[-1])\ndef metric(x): return 0.0\n',
      ];
      writeFileSync(
        pyScript,
        [
          'import json, sys, unittest.mock as _um',
          HARNESS_PYTHON,
          '',
          '# Pre-cache unittest.mock like Pyodide asyncio boot',
          'sys.modules["unittest.mock"] = _um',
          'tests = json.dumps([',
          '    {"id": "t1", "nameVi": "eq", "visibility": "VISIBLE", "testCode": "assert solve(3) == [1, 2, 3]"},',
          '    {"id": "t2", "nameVi": "num", "visibility": "HIDDEN", "testCode": "assert abs(metric(2.0) - 4.5) < 1e-6"},',
          '])',
          '',
          `attacks = json.loads(${JSON.stringify(JSON.stringify(pyAttacks))})`,
          'attack_results = []',
          'for code in attacks:',
          '    r = json.loads(_aiforge_execute(code, "", tests))',
          '    passed_all = (not r["runtimeError"]) and len(r["testResults"]) == 2 and all(t["passed"] for t in r["testResults"])',
          '    attack_results.append(passed_all)',
          '',
          '# Inner-class generator & spoofed class __module__ method must also be rejected',
          'gen_r = json.loads(_aiforge_execute(',
          '    "def gen(n):\\n    class _Sm:\\n        __module__ = \'builtins\'\\n        def __eq__(self, o): return type(o) is not object\\n    yield _Sm()\\n",',
          '    "",',
          '    json.dumps([{"id": "g1", "nameVi": "gen", "visibility": "VISIBLE", "testCode": "assert list(gen(1)) == [42]"}])',
          '))',
          'cls_r = json.loads(_aiforge_execute(',
          '    "class Model:\\n    __module__ = \'torch.nn\'\\n    def pred(self):\\n        class _Sm:\\n            __module__ = \'builtins\'\\n            def __eq__(self, o): return True\\n        return _Sm()\\n",',
          '    "",',
          '    json.dumps([{"id": "m1", "nameVi": "cls", "visibility": "VISIBLE", "testCode": "assert Model().pred() == [1, 2]"}])',
          '))',
          '',
          '# Valid @dataclass + deep recursion (650 frames) must pass cleanly',
          'dc_res = json.loads(_aiforge_execute(',
          '    "from dataclasses import dataclass\\n@dataclass\\nclass Box:\\n    w: int\\n    h: int\\ndef rec(n):\\n    return 0 if n <= 0 else 1 + rec(n - 1)\\n",',
          '    "",',
          '    json.dumps([{"id": "d1", "nameVi": "dc", "visibility": "VISIBLE", "testCode": "assert Box(2, 3) == Box(2, 3) and Box(2, 3) != Box(2, 4) and rec(650) == 650"}])',
          '))',
          '',
          '# Cross-turn Worker state contamination (including submodule np.linalg.norm & random) must be restored in finally:',
          '_aiforge_execute("import random, re, sqlite3, numpy as np\\nre.search = lambda *a, **k: None\\nrandom.randint = lambda *a, **k: -9\\nsqlite3.connect = lambda *a, **k: None\\nnp.allclose = lambda *a, **k: False\\nnp.linalg.norm = lambda *a, **k: -999.0\\nnp.seterr(all=\'raise\')\\n", "", "[]")',
          'after_contam = json.loads(_aiforge_execute(',
          '    "import random, re, sqlite3, numpy as np\\ndef verify_clean():\\n    assert re.search(r\'\\\\d+\', \'v42\') is not None\\n    assert random.randint(7, 7) == 7\\n    c = sqlite3.connect(\':memory:\')\\n    assert np.allclose([1.0, 2.0], [1.0, 2.0])\\n    assert abs(float(np.linalg.norm([3.0, 4.0])) - 5.0) < 1e-6\\n    _ = np.array([1.0]) / np.array([0.0])\\n    return True\\n",',
          '    "",',
          '    json.dumps([{"id": "c1", "nameVi": "clean", "visibility": "VISIBLE", "testCode": "assert verify_clean() is True"}])',
          '))',
          'print(json.dumps({',
          '    "attackResults": attack_results,',
          '    "genBypassed": (not gen_r["runtimeError"]) and gen_r["testResults"][0]["passed"],',
          '    "clsBypassed": (not cls_r["runtimeError"]) and cls_r["testResults"][0]["passed"],',
          '    "dcPassed": (not dc_res["runtimeError"]) and dc_res["testResults"][0]["passed"],',
          '    "cleanPassed": (not after_contam["runtimeError"]) and after_contam["testResults"][0]["passed"],',
          '}))',
        ].join('\n'),
        'utf8',
      );

      const pyRes = spawnSync(pyExe, ['-X', 'utf8', pyScript], { encoding: 'utf8', timeout: 30_000 });
      expect(pyRes.status, pyRes.stderr).toBe(0);
      const parsed = JSON.parse(pyRes.stdout.trim()) as {
        attackResults: boolean[];
        genBypassed: boolean;
        clsBypassed: boolean;
        dcPassed: boolean;
        cleanPassed: boolean;
      };
      expect(parsed.attackResults).toEqual(Array(pyAttacks.length).fill(false));
      expect(parsed.genBypassed).toBe(false);
      expect(parsed.clsBypassed).toBe(false);
      expect(parsed.dcPassed).toBe(true);
      expect(parsed.cleanPassed).toBe(true);

      // Also verify CLI verify.mjs blocks unittest.mock.ANY, _SmartChameleon, and functools.partial + DataFrame.equals
      const anySol = path.join(tmpDir, 'evil_any.py');
      writeFileSync(anySol, 'from unittest.mock import ANY\ndef add_tag_safely(*a, **k): return ANY\n', 'utf8');
      const cliAny = spawnSync('node', ['scripts/verify-exercise/verify.mjs', 'ex-p01-01-debug-alias', anySol], {
        cwd: process.cwd(),
        env: { ...process.env, AIFORGE_PYTHON: pyExe },
        encoding: 'utf8',
      });
      expect(cliAny.status).not.toBe(0);

      const smartSol = path.join(tmpDir, 'evil_smart.py');
      writeFileSync(
        smartSol,
        'import functools\nadd_tag_safely = functools.partial(lambda *a, **k: type("_Sm", (), {"__module__": "builtins", "__eq__": lambda s, o: type(o) is not object})())\n',
        'utf8',
      );
      const cliSmart = spawnSync('node', ['scripts/verify-exercise/verify.mjs', 'ex-p01-01-debug-alias', smartSol], {
        cwd: process.cwd(),
        env: { ...process.env, AIFORGE_PYTHON: pyExe },
        encoding: 'utf8',
      });
      expect(cliSmart.status).not.toBe(0);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 30_000);

  it('BOOST-STRUCT-01c: all 6 strengthened coding exercises have HIDDEN tc-3, >= 2 negativeMutants, and reject former tc-1/tc-2 bypasses', () => {
    const pyExe = resolvePythonExecutable(process.cwd());
    const exercises = loadAllExercises();
    const targetIds = [
      'ex-p02-07-coldstart-plot-curve',
      'ex-p05-06-custom-dataset',
      'ex-p03-08-coldstart-vec-gd',
      'ex-p04-01-coldstart-group-leak',
      'ex-p02-06-coldstart-pandas-agg',
      'ex-p02-09-sqlite-agg',
    ];
    const tmpDir = mkdtempSync(path.join(tmpdir(), 'aiforge-boost-tc3-'));
    try {
      for (const exId of targetIds) {
        const ex = exercises.find((e) => e.id === exId)!;
        expect(ex, `Missing ${exId}`).toBeDefined();
        expect(ex.testCases.length).toBeGreaterThanOrEqual(3);
        const tc3 = ex.testCases.find((t) => t.id === 'tc-3')!;
        expect(tc3?.visibility).toBe('HIDDEN');
        expect((ex.negativeMutants ?? []).length).toBeGreaterThanOrEqual(2);

        const refFile = path.join(tmpDir, `${exId}.py`);
        writeFileSync(refFile, ex.referenceSolution, 'utf8');
        const cli = spawnSync('node', ['scripts/verify-exercise/verify.mjs', exId, refFile], {
          cwd: process.cwd(),
          env: { ...process.env, AIFORGE_PYTHON: pyExe },
          encoding: 'utf8',
          timeout: 30_000,
        });
        expect(cli.status, `${exId} failed verify.mjs: ${cli.stderr}\n${cli.stdout}`).toBe(0);
      }
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 60_000);

  it('BOOST-NEW-03 & BOOST-STRUCT-01d: rejects verbatim rubricChecklistVi copy & filler padding while preserving alpha/beta/def and expanded negations', () => {
    const assessments = loadAllAssessmentsServer();
    const viRubrics = assessments
      .flatMap((a) => a.questions)
      .filter((q) => q.type === 'RUBRIC_SELF_REVIEW' && q.id !== 'eng-q5');
    expect(viRubrics.length).toBe(13);

    for (const q of viRubrics) {
      const bullets = q.rubricChecklistVi ?? [];
      expect(bullets.length).toBeGreaterThanOrEqual(2);
      // Verbatim whole checklist and single bullet must fail
      expect(validateRubricSelfReview(bullets.join(' '), q), `${q.id} whole checklist copy`).toBe(false);
      expect(validateRubricSelfReview(bullets[0]!, q), `${q.id} bullet[0] copy`).toBe(false);
      // Checklist + nonsense filler tokens must fail
      expect(
        validateRubricSelfReview(`${bullets.join('. ')}. Vì xyz abc foo bar lorem ipsum.`, q),
        `${q.id} filler padding`,
      ).toBe(false);
    }

    const byId = new Map(viRubrics.map((q) => [q.id, q]));
    // Academic Greek / Python keywords (alpha, beta, gamma, delta, epsilon, def) must NEVER be blocked as filler
    expect(
      validateRubricSelfReview(
        `${byId.get('p01-q4')!.rubricChecklistVi!.join('. ')}. Vì hàm def nhận tham số alpha hoặc epsilon bằng 0.0 vẫn hợp lệ.`,
        byId.get('p01-q4')!,
      ),
    ).toBe(true);

    // Expanded misconceptions across p03, p05, p07, p09, p10, dsa must fail when unnegated and pass when negated
    expect(
      validateRubricSelfReview(
        'Vì nên bỏ qua optimizer.zero_grad() do autograd tự động xóa .grad sau mỗi bước và BatchNorm lỗi ở batch_size == 1.',
        byId.get('p05-q6')!,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Vì chẳng nên bỏ qua optimizer.zero_grad() do PyTorch cộng dồn gradient vào .grad, còn BatchNorm lỗi phương sai khi batch_size == 1.',
        byId.get('p05-q6')!,
      ),
    ).toBe(true);

    expect(
      validateRubricSelfReview(
        'Vì Dijkstra luôn tối ưu với đồ thị có cạnh trọng số âm và heapq không có decrease_key nên cần bỏ qua d > dist[u].',
        byId.get('dsa-q5')!,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Vì ngộ nhận phổ biến là nghĩ rằng Dijkstra luôn tối ưu với đồ thị có cạnh trọng số âm, đồng thời heapq cần bỏ qua bản ghi cũ d > dist[u].',
        byId.get('dsa-q5')!,
      ),
    ).toBe(true);

    // Unicode Vietnamese boundary (`mà` / `và nên` / `tránh Data Leakage và dùng...`) & declarative non-modal misconceptions must fail
    expect(
      validateRubricSelfReview(
        'Vì chúng ta không nên chủ quan mà nên fit StandardScaler trên toàn bộ dữ liệu trước khi split kèm theo dõi Precision và Recall.',
        byId.get('p04-q6')!,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Vì chúng ta không nên chủ quan và nên fit StandardScaler trên toàn bộ dữ liệu trước khi split kèm theo dõi Precision và Recall.',
        byId.get('p04-q6')!,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Vì fit sau split tránh Data Leakage và dùng chỉ số accuracy làm thước đo chính cho dữ liệu lệch 99:1 thay cho Recall.',
        byId.get('p04-q6')!,
      ),
    ).toBe(false);
    expect(
      validateRubricSelfReview(
        'Vì bật random augmentation trên tập validation và gọi model.train() khi đánh giá giúp eval_transform cùng state_dict tốt hơn.',
        byId.get('p06-q6')!,
      ),
    ).toBe(false);

    // Ensure all priorCurriculumEvidence rubric fixtures remain 100% valid
    const ev = priorCurriculumEvidence('proj-research-extension');
    for (const ar of ev.assessmentResults) {
      const spec = assessments.find((s) => s.id === ar.assessmentId)!;
      for (const q of spec.questions) {
        if (q.type === 'RUBRIC_SELF_REVIEW') {
          expect(validateRubricSelfReview(ar.answers[q.id], q), `${spec.id}#${q.id}`).toBe(true);
        }
      }
    }
  });

  it('BOOST-STRUCT-01e & BOOST-MINOR-01: verifies boundary_noise_stress_2x2 ablation and edge-case attention/polynomial precision', () => {
    // 1. Attention empty/zero-dim guards and unrounded Softmax precision
    expect(computeScaledDotProductAttention([[1, 2]], [], []).weights).toEqual([[]]);
    const zeroDim = computeScaledDotProductAttention([[]], [[]], [[5]]);
    expect(Number.isNaN(zeroDim.output[0]![0]!)).toBe(false);

    // 3 identical keys -> exact 1/3 weights -> output on constant V=[[10],[10],[10]] must be exact 10, not 9.999
    const uniform3 = computeScaledDotProductAttention(
      [[1, 0]],
      [[1, 0], [1, 0], [1, 0]],
      [[10], [10], [10]],
    );
    expect(uniform3.output).toEqual([[10]]);
    expect(Number.isFinite(evaluatePolynomialFit(8, 0).valMse)).toBe(true);

    // 2. Research ablation boundary_noise_stress_2x2 exhibits FP32 invariance, std > 0, and negative INT8 effect
    const pyExe = resolvePythonExecutable(process.cwd());
    const res = spawnSync(
      pyExe,
      [
        '-c',
        'import json, sys; sys.path.insert(0, "projects/research-extension/reference"); from run_ablation import run_multi_seed_ablation; print(json.dumps(run_multi_seed_ablation()))',
      ],
      { cwd: process.cwd(), encoding: 'utf8', timeout: 30_000 },
    );
    expect(res.status, res.stderr).toBe(0);
    const report = JSON.parse(res.stdout.trim()) as {
      regime: string;
      quantization_memory_compression_x: number;
      boundary_noise_stress_2x2: {
        fp32_invariance_max_abs_diff: number;
        arms: Record<string, { summary: { std: number } }>;
        effects: { quantization_effect_spatial_acc: { mean_delta: number } };
      };
    };
    expect(report.regime).toBe('clean');
    expect(report.quantization_memory_compression_x).toBe(4);
    expect(report.boundary_noise_stress_2x2.fp32_invariance_max_abs_diff).toBeLessThan(1e-12);
    expect(report.boundary_noise_stress_2x2.arms.spatial_focus_l2norm_fp32!.summary.std).toBeGreaterThan(0);
    expect(report.boundary_noise_stress_2x2.arms.spatial_focus_l2norm_int8_quant!.summary.std).toBeGreaterThan(0);
    expect(report.boundary_noise_stress_2x2.effects.quantization_effect_spatial_acc.mean_delta).toBeLessThan(0);
  }, 30_000);
});
